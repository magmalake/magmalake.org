---
title: 'DuckDB and Mojo: a sound example'
description: Five audio features as ordinary SQL expressions, computed in Mojo on the bytes of the DuckDB vector. What it guarantees, what it costs to carry, and where the speed actually comes from.
eyebrow: Interop
date: 2026-09-11
sourceUrl: https://github.com/magmalake/duckdb.extension
sourceLabel: duckdb.extension
related:
  - parquet-mojo-against-pyarrow
  - how-far-parquet-mojo-is-validated
unlisted: false
draft: false
---

The problem to solve: we have acoustic sensors at four construction sites, two
seconds of sound an hour. A relational table says where each sensor is and when
each clip was taken. Noise permits run 07:00 to 19:00.

This is a showcase of the Mojo [`mlake` DuckDB
extension](https://github.com/magmalake/duckdb.extension#readme). It can use
any Mojo library — reading Iceberg tables through the
[magmalake](https://magmalake.dev) stack, for one. The interesting addition is
that it now also computes: five audio features over a `BLOB` column, and a
table function over a directory of recordings. The kernel is Mojo, compiled
into the extension, running on the bytes of the DuckDB vector where they
already are.

## The query

```sql
WITH measured AS (
    SELECT s.site, r.recorded_at, mlake_rms_db(r.clip) AS loudness_db
    FROM recordings r JOIN sensors s USING (sensor_id)
),
baseline AS (
    SELECT *, median(loudness_db) OVER (PARTITION BY site) AS site_median
    FROM measured
)
SELECT site, recorded_at, round(loudness_db, 1)
FROM baseline
WHERE hour(recorded_at) NOT BETWEEN 7 AND 18
  AND loudness_db - site_median > 12;
```

The site and the hour are relational. The loudness is a pass over 32,000
samples in Mojo. Comparing against the site's own baseline is a window function
over the column that pass produced — available only because the feature is an
_expression_ rather than a number computed elsewhere and loaded back in. It
works in a `WHERE`, in a `GROUP BY`, inside a window, anywhere a column does.

## The functions

`mlake_rms_db`, `mlake_peak_db`, `mlake_centroid_hz`, `mlake_zcr` and
`mlake_duration_s` each take a WAV `BLOB` and return a `DOUBLE`. For samples
still in files rather than in a column:

```sql
SELECT * FROM mlake_audio_features('recordings/*.wav');
-- path, sample_rate, channels, frames, duration_s,
-- rms_db, peak_db, centroid_hz, zcr, error
```

A clip that will not decode is a NULL from the scalar functions and a row with
an `error` from the table function. Neither fails the query: one bad file in
two thousand costs a row, and the table function names which row and why.

## Correctness

Every feature is defined tightly enough to be reimplemented against, and is.
The repository carries an independent numpy implementation — `np.fft.rfft` over
Python's `wave` module, sharing no code with the Mojo — and diffs the two over
every clip in the dataset:

```plain
  ok  duration_s   max |mojo - numpy| = 0.000e+00
  ok  rms_db       max |mojo - numpy| = 0.000e+00
  ok  peak_db      max |mojo - numpy| = 0.000e+00
  ok  centroid_hz  max |mojo - numpy| = 2.274e-12
  ok  zcr          max |mojo - numpy| = 0.000e+00
```

Exact on four of the five on this machine. The centroid is a ratio of two sums
over 513 bins, and two correct implementations may add them in either order. On
some Linux machines the two dB figures also differ, by about 10^-14, because
the two sides' `log10` can round the last bit differently.

## Throughput

1152 clips, 74 MB of 16-bit PCM, M4, DuckDB 2.0.1. The same query and the same
answer, four ways of getting the column — the extension, a DuckDB Python UDF
handed whole pyarrow arrays, one handed a blob at a time, and fetching every
blob into Python to loop there.

`rms_db`, one pass over the samples:

|  | 1 thread | 10 threads |
| --- | --- | --- |
| mojo | 74.1 ms | **14.6 ms** |
| py-arrow | 97.4 ms | 43.8 ms |
| py-native | 94.7 ms | 42.7 ms |
| fetch+numpy | 99.1 ms | 52.5 ms |

`centroid_hz`, sixty-odd Fourier transforms per clip:

|  | 1 thread | 10 threads |
| --- | --- | --- |
| mojo | 281.0 ms | **54.3 ms** |
| py-arrow | 266.8 ms | 95.3 ms |
| py-native | 264.3 ms | 92.8 ms |
| fetch+numpy | 269.9 ms | 222.7 ms |

Each figure is the median of three runs of the benchmark.

Two different results, and the difference between them is the useful part.

**On one thread, numpy's Fourier transform is slightly faster.** It is pocketfft
and it is excellent; the hand-written transform comes within about 6% of the
best Python version. The single-threaded gain is on `rms_db`, at 1.3×, and that
gain is not arithmetic — it is 1152 blobs not becoming Python objects.

**With threads it is not close.** DuckDB evaluates a scalar function from every
worker, and there is no interpreter state to serialise on: about 5× across ten
cores on both features, against 2.2× and 2.8× for the best Python UDF. That ratio is the GIL, and
vectorising harder inside the UDF does not move it.

So the claim is not that Mojo beats numpy at FFTs. It is that a kernel compiled
into the database parallelises with the query, does not cross a language
boundary once per row, and is written in something other than C++.

## What it costs to carry

|  | Mojo | Python |
| --- | --- | --- |
| decode + four features | 331 lines | 64 lines |
| leaning on | nothing | numpy, 24 MB |
| shipped as | a 5.1 MB shared library, with the Iceberg reader | an interpreter and its site-packages |

Five times the source but far fewer dependencies. Mojo does the work instead of
delegating it: chunk-walking the RIFF container that Python's `wave` module
handles, and a radix-2 transform where numpy calls `rfft`. That is the trade —
more code you own, and nothing to install beside the database.

## Limits

The extension loads only in DuckDB 2.0.1. It uses DuckDB's V2 C API, through
[duckdb.mojo](https://github.com/sbrunk/duckdb.mojo), and that API is not stable
yet, so each build is tied to one DuckDB version.

16-bit PCM WAVE only. Anything else is refused by name rather than guessed at,
so a file this cannot read says what it is.

Globs match one path component: `clips/*.wav`, not `clips/**/*.wav`. A union of
two calls says the same thing out loud.

The audio table function computes only the columns a query uses, but it has no
filter pushdown, so it decodes every clip the pattern matches and lets DuckDB
discard the rest. The
scalar functions have no such problem — a `WHERE` that eliminates a row before
the expression runs eliminates the decode with it.

## Running it

[`examples/soundlake`](https://github.com/magmalake/duckdb.extension/tree/main/examples/soundlake)
is the whole thing: a generated dataset, eight queries in order, the numpy
cross-check, and the benchmark above.

```sh
git clone https://github.com/magmalake/duckdb.extension
cd duckdb.extension
bash scripts/siblings.sh   # clones the Mojo libraries it compiles from beside it
pixi run example bench
```

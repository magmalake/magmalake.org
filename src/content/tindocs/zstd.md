---
checked: 0.4.5
---

## What it's for

zstd is Zstandard (RFC 8878) in pure Mojo: no C library, and a binary that uses it needs nothing at run time. Zstandard is Iceberg's default Parquet codec and also an Avro and Puffin codec, so [parquet-full](/s/parquet-full), [avro](/s/avro) and [iceberg](/s/iceberg) use it. The codec is vendored from [mojo-zstd](https://github.com/amarbaro/mojo-libs), a port of libzstd's algorithms; the API is this tin's own. Before 0.3.0 it was a binding to libzstd, with the same API.

## Install

A new project needs Modular's channel, pixi's build preview and the compiler before the tin:

```sh
pixi init app -c https://conda.modular.com/max -c conda-forge && cd app
sed -i.bak 's/^\[workspace\]/[workspace]\npreview = ["pixi-build"]/' pixi.toml
pixi add "mojo-compiler==1.3.0"
pixi shelf add zstd-mojo       # no other tins, no C library
```

## Quick start

Compress a page, decompress it into a buffer of the size the frame records, and compress the same bytes as a stream:

```mojo
from zstd import Compressor, compress, decompress_into, frame_content_size


def main() raises:
    var page = List[UInt8]()
    for i in range(100_000):
        page.append(UInt8(i % 7))

    var z = compress(page, level=3)
    var size = frame_content_size(z).value()     # compress() records it
    var out = List[UInt8](length=size, fill=0)
    var n = decompress_into(z, out)              # no allocation, no growth
    print(len(page), "->", len(z), "->", n, out == page)

    var c = Compressor(level=9)                  # streaming, chunk by chunk
    var streamed = c.update(Span(page)[:50_000])
    streamed.extend(c.update(Span(page)[50_000:]))
    streamed.extend(c.finish())
    print("streamed:", len(streamed), "bytes")
```

## API

Everything is exported from `zstd`.

- `compress(data: Span[UInt8, _], level: Int = 3) raises -> List[UInt8]`: one frame, with the content size and a checksum. Levels are libzstd's: 1 to 22, 0 for the default 3, negative for faster; others are clamped.
- `decompress(data: Span[UInt8, _]) raises -> List[UInt8]`: every frame of the input, joined, skipping skippable frames.
- `decompress_into(data: Span[UInt8, _], dst: Span[mut=True, UInt8, _]) raises -> Int`: into a buffer you own, such as one sized from a Parquet page header; returns the bytes written.
- `is_zstd_frame(data: Span[UInt8, _]) -> Bool`: checks the magic number.
- `frame_content_size(data: Span[UInt8, _]) raises -> Optional[Int]`: the decompressed size from the frame header, or None.

**`Compressor(level: Int = 3)`** and **`Decompressor()`** stream, in memory that stays flat whatever the total size:

- `update(mut self, chunk: Span[UInt8, _]) raises -> List[UInt8]`: whatever output is ready, which may be empty.
- `finish(mut self) raises -> List[UInt8]`: on a `Compressor`, the last block and the checksum; the next call starts a new frame. On a `Decompressor` it returns no bytes, and raises if the input stopped inside a frame.

## Errors and limits

- Errors start with `zstd: `: `zstd: corrupt input`, `zstd: truncated input`, `zstd: checksum mismatch`, `zstd: destination buffer too small`, and `zstd: unknown frame prefix` for trailing bytes that aren't a frame.
- The compressed bytes are valid zstd that any decoder reads, but not the same bytes libzstd writes.
- It is slower than libzstd. On one M4 core and synthetic data at level 3, it compresses at 6.4 to 8.3 GB/s against 9.4 to 12.5, and decompresses at 8.6 to 16.5 GB/s against 11.1 to 32.
- `decompress_into` never writes past `dst`, but when `dst` is larger than the output, up to 31 bytes after the returned count may be overwritten.
- A `Compressor` frame records no content size, so `frame_content_size` returns None for it.
- There are no dictionaries (a frame that names one raises), no multithreaded compression and no long-distance matching when compressing. Decoding takes windows up to 128 MiB.

## Tests

`pixi run test` round-trips sizes from 0 B to 1 MiB at several levels, checks streaming against one-shot output, and decodes a frame produced by Python `zstandard`. It then checks against the `zstd` command-line tool both ways: our frames at levels -5 to 22 through the tool, and the tool's through every API here, including concatenated frames and a 128 MiB window. Truncated frames must raise and corrupted ones must never crash. CI runs it on Linux for each pull request, and on macOS too on a schedule.

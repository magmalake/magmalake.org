export type Tier =
  | "execution"
  | "table"
  | "format"
  | "storage"
  | "primitive"
  | "utility"
  | "oracle"
  | "republished";

/** forge: on Mojo Forge. source: pixi builds it from its repository. planned:
 * designed, not built yet. */
export type Status = "forge" | "source" | "planned";

export interface Tin {
  /** Short display name, as it appears in the stack diagram. */
  name: string;
  /** The name its repository gives the package, which a git dependency on it
   * uses; `forge.pkg` is its name on Mojo Forge. */
  pkg: string;
  repo: string;
  /** Its own section of this site, with pages of its own, when it has one.
   * Every other package gets a generated page at /s/<name>. */
  site?: string;
  version: string;
  /** The Mojo release `version` was built with, for its install commands.
   * Unset means DEFAULT_MOJO in install.ts. */
  mojo?: string;
  /** Its prebuilt conda package on Mojo Forge (forge.mojolang.org), once
   * published there: the package's name, its version and the Mojo release that
   * version needs. `with` names the Forge packages it depends on that
   * conda-forge has under the same name: they must be tied to Forge too.
   * `source`: it ships as Mojo source, so any Mojo from `mojo` up will do. */
  forge?: { pkg: string; version: string; mojo: string; with?: string[]; source?: boolean };
  tier: Tier;
  /** Packages (by `pkg`) to add first when pixi builds it from its repository. */
  gitNeeds?: string[];
  /** Unset means "forge" when it has `forge`, "source" when not. */
  status?: Status;
  /** A few words for its box in the stack diagram. */
  short: string;
  /** One sentence: what it is. */
  what: string;
  /** The correctness oracle — what gates it in CI. */
  oracle: string;
  /** Short capability bullets. */
  bullets: string[];
  /** Published benchmark history, for the packages that run one in CI. */
  benchmarks?: string;
  /** The Mojo package its API reference documents, as a path in `repo`, when
   * the repository holds more than one (scripts/api-docs.mjs finds it
   * otherwise). */
  api?: string;
  /** The README, when it isn't at the root of `repo`. */
  readme?: string;
  /** More on the correctness evidence, beyond the one-line oracle. */
  evidence?: string[];
  /** What it doesn't do yet. */
  notYet?: string[];
  /** A note under the not-yet list. May hold links (HTML). */
  notYetNote?: string;
  /** Short write-ups beside its performance numbers. The body may hold links (HTML). */
  perfNotes?: { title: string; body: string[] }[];
}

export const TIER_LABEL: Record<Tier, string> = {
  execution: "Execution",
  table: "Tables & catalogs",
  format: "File formats",
  storage: "Storage & databases",
  primitive: "Primitives",
  utility: "Utilities",
  oracle: "Cross-implementation oracle",
  republished: "Republished from upstream",
};

/** Top to bottom, as the stack is drawn. */
export const TIERS: Tier[] = [
  "execution",
  "table",
  "format",
  "storage",
  "primitive",
  "utility",
];

/** Beside the stack: not a layer of it. */
export const BESIDE: Tier[] = ["oracle", "republished"];

export const STATUS_LABEL: Record<Status, string> = {
  forge: "on Mojo Forge",
  source: "from source",
  planned: "planned",
};

export const statusOf = (t: Tin): Status => t.status ?? (t.forge ? "forge" : "source");

/** Its newest published version: Mojo Forge's, when it is there. */
export const latestOf = (t: Tin): string => t.forge?.version ?? t.version;

/** The URL segment of a tin's page: /s/<slug>. */
export const slugOf = (t: Tin): string => t.name.toLowerCase();

/** Where a tin's name links on this site. */
export const pageOf = (t: Tin): string => t.site ?? `/s/${slugOf(t)}`;

export const readmeOf = (t: Tin): string => t.readme ?? `${t.repo}#readme`;

export const tins: Tin[] = [
  {
    name: "iceberg",
    short: "metadata · scan planning · read · write · REST, SQL and filesystem catalogs",
    pkg: "iceberg-mojo",
    repo: "https://github.com/magmalake/iceberg.mojo",
    version: "0.17.2",
    mojo: "1.3.0",
    forge: { pkg: "iceberg", version: "0.18.3", mojo: "1.3.0", with: ["avro", "brotli", "lz4", "snappy", "sqlite", "thrift"] },
    tier: "table",
    what:
      "Native Apache Iceberg. Read a table's metadata.json, pick a snapshot, decode its manifests, plan a scan and read the rows — then create, append, delete, overwrite and expire. No JVM, no Python, no Rust in the path.",
    oracle: "PyIceberg 0.11.1 and DuckDB 1.5.5 — cell-exact, both directions",
    bullets: [
      "Format v1–v3 reads: position and equality deletes, v3 deletion vectors, schema evolution, nested types",
      "Writes: create, fast-append, delete (copy-on-write and merge-on-read), overwrite, dynamic partition overwrite, expire_snapshots",
      "Schema evolution as a write: add optional columns, rename, make optional, widen types and union_by_name, committed through every catalog",
      "Bloom filters: = and in skip row groups that min/max can't rule out, and writes add filters to the columns you name",
      "REST, filesystem and SQL catalogs — the SQL one on SQLite or PostgreSQL, PyIceberg's schema; local, HTTP, S3, GCS and Azure IO",
    ],
    evidence: [
      "Row-sets cell-exact against PyIceberg 0.11.1 and DuckDB 1.5.5 across 48 of 48 filter cases, in both directions, including deletes, deletion vectors and schema evolution.",
      "Tables magmalake writes are read back cell-exact by both — and PyIceberg can append to a table magmalake created.",
    ],
    notYet: [
      "Compaction — rewrite_manifests and rewrite_data_files",
      "Views in a catalog",
      "Encryption",
      "Predicates inside list and map elements",
    ],
    notYetNote:
      'The spec\'s v4 drafts — relative paths and <code>content_stats</code> — are tracked but not implemented. What is proposed but unbuilt lives in <a href="https://github.com/magmalake/.github/issues" rel="noopener">the issue tracker</a>. The last spec there, <a href="https://github.com/magmalake/.github/issues/1" rel="noopener">a PostgreSQL package</a>, shipped as postgres.mojo and put the SQL catalog on a server.',
    perfNotes: [
      {
        title: "A whole query, end to end",
        body: [
          'The rows above measure one package at a time. <a href="https://github.com/magmalake/taxibench.example" rel="noopener">taxibench.example</a> measures the stack the way a caller uses it: eight analytical queries over <strong>79,478,796 NYC taxi trips</strong> as an Iceberg table, answered by iceberg.mojo and by PyIceberg, with every answer diffed between the two before any timing is quoted.',
          "It is also where the last few releases came from. Profiling it found four gaps — no intra-file parallelism, no metadata-only <code>count()</code>, a residual evaluated per row, and a scan that read whole files to decode four columns of nineteen — and closing them took the suite from <strong>0.70x to 1.34x</strong> the speed of PyIceberg single-threaded, and to <strong>1.68x</strong> across ten threads.",
          "The same repository also asks what a table format is worth by answering the same eight questions from PostgreSQL, and packages both stacks as container images — 521 MB for the Python one against 126 MB, or 57 MB without object storage.",
        ],
      },
    ],
  },
  {
    name: "parquet",
    short: "read · write · every encoding · Arrow out",
    pkg: "parquet-mojo",
    repo: "https://github.com/magmalake/parquet.mojo",
    benchmarks: "https://magmalake.github.io/parquet.mojo/benchmarks/",
    api: "src/parquet",
    version: "0.17.3",
    mojo: "1.3.0",
    forge: { pkg: "parquet", version: "0.18.2", mojo: "1.3.0", with: ["brotli", "lz4", "snappy", "thrift"] },
    tier: "format",
    what:
      "The first native Apache Parquet reader and writer in Mojo. It decodes the footer, the page headers, the levels and the values itself, and hands the result back in Arrow memory layout, exportable over the Arrow C Data Interface. That interface is the boundary, not a full Arrow library: there are no compute kernels, no IPC and no Flight.",
    oracle: "pyarrow, value-exact on 33 fixtures; pyarrow reads back every file it writes",
    bullets: [
      "Every physical and logical type, every encoding, v1 and v2 pages",
      "Every codec in the spec, all decompressed in Mojo",
      "Nested lists, maps and structs reconstructed from definition and repetition levels",
      "Row-group, page-index and bloom-filter pruning; field-id projection for Iceberg",
      "Writes bloom filters for the columns you name, sized to each chunk's distinct values",
      "Arrow C Data Interface export, verified by pyarrow importing the arrays",
    ],
    evidence: [
      "Value-exact against pyarrow on 33 fixtures — every value of every column — and pyarrow reads back every file magmalake writes.",
      "The Arrow export imports through pyarrow.Array._import_from_c.",
    ],
    notYet: ["More than 2 GiB of string data in one Parquet column chunk"],
  },
  {
    name: "avro",
    short: "object container files, both ways",
    pkg: "avro-mojo",
    repo: "https://github.com/magmalake/avro.mojo",
    api: "src/avro",
    benchmarks: "https://magmalake.github.io/avro.mojo/benchmarks/",
    version: "0.5.6",
    mojo: "1.3.0",
    forge: { pkg: "avro", version: "0.5.6", mojo: "1.3.0" },
    tier: "format",
    what:
      "Pure-Mojo Apache Avro: schema parsing, the binary encoding, Object Container Files both ways, and schema resolution. No FFI: its one dependency is deflate-mojo, for the deflate codec.",
    oracle: "fastavro, both directions, across all four codecs",
    bullets: [
      "Object Container Files, read and write, null / deflate / snappy / zstandard",
      "A schema-compiled RecordCursor with no per-record allocation",
      "Iceberg field-ids and OCF metadata survive parsing intact",
    ],
  },
  {
    name: "objectstore",
    short: "local · HTTP · S3 · GCS · Azure · concurrent reads",
    pkg: "objectstore-mojo",
    repo: "https://github.com/magmalake/objectstore.mojo",
    version: "0.7.3",
    mojo: "1.3.0",
    forge: { pkg: "objectstore", version: "0.8.2", mojo: "1.3.0" },
    tier: "storage",
    what:
      "Storage and HTTP for Iceberg tables: a FileIO abstraction over local files, HTTP(S) range reads and S3, with the pooled HTTP transport the rest of the stack was missing.",
    oracle: "AWS SigV4 suite 37/37, and S3 verified end-to-end against MinIO in CI",
    bullets: [
      "S3 with SigV4, vended credentials, presigned URLs and multipart upload",
      "An HTTP/1.1 client in Mojo over evloop and OpenSSL, with pooled connections",
      "Pure-Mojo SHA-256 and HMAC on hardware crypto paths",
      "GCS, Azure and plain HTTP range reads alongside local files",
    ],
    evidence: [
      "37 of 37 cases of the official AWS SigV4 test suite, every stage.",
      "S3 is verified end-to-end against MinIO in CI, not only on a developer's machine.",
    ],
  },
  {
    name: "sqlite",
    short: "deprecated: use ehsanmok/sqlite",
    pkg: "sqlite-mojo",
    repo: "https://github.com/magmalake/sqlite.mojo",
    version: "0.4.6",
    mojo: "1.3.0",
    tier: "storage",
    what:
      "Deprecated: use ehsanmok/sqlite, on Mojo Forge as sqlite. This is a fork of it, made when the original still needed other git repositories: connections, prepared statements, typed columns and RAII transactions over libsqlite3.",
    oracle: "round-tripped against the sqlite3 shell in both directions",
    bullets: [
      "INTEGER, REAL and TEXT columns, with NULL distinct from empty; BLOB columns aren't exposed",
      "Prepared statements with positional parameters, explicit transactions",
      "libsqlite3 opened once per process, not per connection",
      "Backed the SQL catalog of iceberg up to 0.17",
    ],
  },
  {
    name: "postgres",
    short: "libpq · params · COPY",
    pkg: "postgres-mojo",
    repo: "https://github.com/magmalake/postgres.mojo",
    version: "0.4.6",
    mojo: "1.3.0",
    forge: { pkg: "postgres", version: "0.4.7", mojo: "1.3.0" },
    tier: "storage",
    what:
      "A PostgreSQL client over libpq: parameterized statements, typed text-format results, transactions with savepoints and COPY, every error carrying its SQLSTATE — and, in a module of its own, a connection pool for a threaded service. A fork of dvirarad/mojo-postgres, rewritten for the 1.x toolchain.",
    oracle: "psycopg 3 and psql — cell-exact, both directions",
    bullets: [
      "Every §5 type, with NULL distinct from empty and numeric kept as text",
      "PQexecParams and prepared statements — no values escaped into SQL",
      "COPY in and out at 5 M rows/s; handles co-own the connection",
      "A bounded ConnectionPool behind with pool.lease(): acquire timeouts, is_alive-checked checkout, lifetime and idle recycling, ROLLBACK on return",
      "A connection whose statement or transaction outlives its lease is closed, never handed to a second thread",
      "Tested against a throwaway cluster on every CI leg — no Docker",
    ],
  },
  {
    name: "arrow-mlake",
    short: "Arrow layout · C Data Interface · IPC",
    pkg: "arrow-mlake-mojo",
    repo: "https://github.com/magmalake/arrow-mlake.mojo",
    version: "0.5.3",
    mojo: "1.3.0",
    forge: { pkg: "arrow-mlake", version: "0.5.4", mojo: "1.3.0" },
    tier: "format",
    what:
      "The Apache Arrow memory layout, the C Data Interface and IPC streams in pure Mojo, with no FFI: its one dependency is memory-region-mojo. A stopgap until marrow, the community Arrow for Mojo, builds on Mojo 1.x.",
    oracle: "pyarrow imports what it exports over C, and reads and writes its IPC streams both ways",
    bullets: [
      "ArrayData and ArrayArena: flat, nested and extension types",
      "Export and import over the C Data Interface, release callbacks and all",
      "IPC stream writer and reader, with a bounds-checked FlatBuffers reader",
      "What parquet hands its batches back in",
    ],
  },
  {
    name: "roaring",
    short: "32/64-bit · deletion vectors",
    pkg: "roaring-mojo",
    repo: "https://github.com/magmalake/roaring.mojo",
    benchmarks: "https://magmalake.github.io/roaring.mojo/benchmarks/",
    version: "0.2.5",
    mojo: "1.3.0",
    forge: { pkg: "roaring", version: "0.2.5", mojo: "1.3.0" },
    tier: "format",
    what:
      "Pure-Mojo Roaring bitmaps, 32- and 64-bit, implementing the portable RoaringFormatSpec serialization plus Iceberg's deletion-vector v1 blob framing.",
    oracle: "pyroaring, byte-exact in both directions",
    bullets: [
      "Bitmap32 and Bitmap64 with array, bitset and run containers",
      "Portable serialization including the 64-bit extension",
      "Iceberg deletion-vector blob framing with its own CRC-32",
      "No dependencies",
    ],
    evidence: [
      "Byte-exact against pyroaring in both directions, with pyroaring-produced payloads baked into the tests as constants so the oracle cannot drift.",
    ],
  },
  {
    name: "thrift",
    short: "compact + binary protocol",
    pkg: "thrift-mojo",
    repo: "https://github.com/magmalake/thrift.mojo",
    benchmarks: "https://magmalake.github.io/thrift.mojo/benchmarks/",
    version: "0.1.3",
    forge: { pkg: "thrift", version: "0.2.5", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "Apache Thrift serialization in pure Mojo — compact and binary protocols — plus every struct, union and enum of the Parquet metadata schema, generated ahead of time.",
    oracle: "Apache Thrift itself — 13 generated wire vectors, byte-identical",
    bullets: [
      "TCompactProtocol and TBinaryProtocol behind one trait",
      "All of parquet.thrift, pre-generated",
      "Footer, page-header and page-index decode helpers",
      "No RPC, no runtime IDL, no dependencies",
    ],
    evidence: [
      "Byte-identical to Apache Thrift on generated wire vectors, in both the compact and the binary protocol.",
    ],
  },
  {
    name: "zstd",
    short: "Zstandard · pure Mojo",
    pkg: "zstd-mojo",
    repo: "https://github.com/magmalake/zstd.mojo",
    benchmarks: "https://magmalake.github.io/zstd.mojo/benchmarks/",
    version: "0.4.5",
    mojo: "1.3.0",
    forge: { pkg: "zstd-mlake", version: "0.4.5", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "Zstandard (RFC 8878) in pure Mojo, one-shot and streaming, both directions. No C library: a binary that uses it needs nothing at run time.",
    oracle: "the zstd command-line tool, both directions, at levels -5 to 22",
    bullets: [
      "One-shot and streaming compress and decompress",
      "Frame introspection: is_zstd_frame, frame_content_size",
      "Vendored from mojo-zstd, a port of libzstd's algorithms",
    ],
  },
  {
    name: "lz4",
    short: "pure Mojo",
    pkg: "lz4-mojo",
    repo: "https://github.com/magmalake/lz4.mojo",
    benchmarks: "https://magmalake.github.io/lz4.mojo/benchmarks/",
    version: "0.2.6",
    mojo: "1.3.0",
    forge: { pkg: "lz4", version: "0.3.0", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "LZ4 in pure Mojo, covering the block format, the frame format and the legacy Hadoop framing that older Parquet files still use.",
    oracle: "The lz4 command-line tool, both ways, and CPython's lz4 package on known vectors",
    bullets: [
      "LZ4_RAW blocks for Parquet pages",
      "LZ4F frames for Iceberg Puffin blobs",
      "Hadoop framing for legacy Parquet LZ4",
    ],
  },
  {
    name: "brotli",
    short: "Mojo decoder · libbrotlienc",
    pkg: "brotli-mojo",
    repo: "https://github.com/magmalake/brotli.mojo",
    benchmarks: "https://magmalake.github.io/brotli.mojo/benchmarks/",
    version: "0.2.6",
    mojo: "1.3.0",
    forge: { pkg: "brotli", version: "0.3.1", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "Brotli (RFC 7932), the last of the seven Parquet page codecs: decompression in pure Mojo, with the format's 122 KB static dictionary and its 121 word transforms, and compression through libbrotlienc.",
    oracle: "The brotli command-line tool and CPython's brotli package, on streams they produced",
    bullets: [
      "One-shot compress and decompress, quality 0–11",
      "A Brotli stream records no uncompressed size, so sized and unsized decoding are separate calls",
      "Decompression loads no C library; libbrotlienc loads on the first compress",
    ],
  },
  {
    name: "snappy",
    short: "pure Mojo",
    pkg: "snappy-mojo",
    repo: "https://github.com/magmalake/snappy.mojo",
    benchmarks: "https://magmalake.github.io/snappy.mojo/benchmarks/",
    version: "0.1.4",
    forge: { pkg: "snappy", version: "0.2.5", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "Snappy in pure Mojo — the raw block format and the CRC-32C-checksummed framing format. No FFI, no C dependency.",
    oracle: "Spec edge cases and round trips, and a block python-snappy produced, decoded",
    bullets: [
      "Raw block format and sNaPpY framing",
      "CRC-32C verified per chunk",
      "Pure Mojo — nothing to build, nothing to link",
    ],
  },
  {
    name: "deflate",
    short: "DEFLATE · gzip · pure Mojo",
    pkg: "deflate-mojo",
    repo: "https://github.com/magmalake/deflate.mojo",
    version: "0.3.6",
    mojo: "1.3.0",
    forge: { pkg: "deflate", version: "0.3.6", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "DEFLATE (RFC 1951) and gzip (RFC 1952) in pure Mojo, the compression inside Avro's deflate codec and Parquet's GZIP codec. No FFI, no libz.",
    oracle: "zlib: inflates what zlib wrote, one fixture per block type",
    bullets: [
      "inflate for stored, fixed- and dynamic-Huffman blocks",
      "deflate with a hash-chain LZ77 matcher, fixed-Huffman blocks",
      "inflate_at for back-to-back streams, as gzip members are",
      "GzipReader and Inflater decode through a window, from input that may still be arriving",
      "gunzip for a whole .gz file: every member, header flags, each member's CRC-32 and size checked; gzip to write one",
    ],
  },
  {
    name: "hashes",
    short: "CRC-32 · murmur3 · XXH64",
    pkg: "hashes-mojo",
    repo: "https://github.com/magmalake/hashes.mojo",
    benchmarks: "https://magmalake.github.io/hashes.mojo/benchmarks/",
    version: "0.1.3",
    forge: { pkg: "hashes", version: "0.2.5", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "The three hashes Iceberg and Parquet actually need — CRC-32, MurmurHash3 x86-32 and XXH64 — in pure Mojo, with no dependencies and no FFI.",
    oracle: "zlib, mmh3 and xxhash, plus the Iceberg spec's Appendix B vectors",
    bullets: [
      "CRC-32 for page CRCs and deletion-vector checksums",
      "MurmurHash3 for the Iceberg bucket[N] transform",
      "XXH64 for Parquet bloom filters",
      "Identical results on every platform",
    ],
  },
  {
    name: "memory-region",
    short: "bytes addressed by offset · shared mappings",
    pkg: "memory-region-mojo",
    repo: "https://github.com/magmalake/memory-region.mojo",
    version: "0.2.6",
    mojo: "1.3.0",
    forge: { pkg: "memory-region", version: "0.2.7", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "A region of bytes, on the heap or in a shared mapping, carved by a bump allocator that returns offsets rather than pointers, so whatever is built in it reads the same in any process that maps it.",
    oracle: "A write-here, read-there round trip between two mappings in one process",
    bullets: [
      "Heap and file-backed shared regions behind one bump allocator",
      "The consumer's mapping is read-only, with checked, origin-tracked views",
      "How Arrow batches cross processes without a copy",
    ],
  },
  {
    name: "restate",
    short: "durable execution",
    pkg: "restate-mojo",
    repo: "https://github.com/magmalake/restate.mojo",
    version: "0.6.0",
    mojo: "1.3.0",
    forge: { pkg: "restate", version: "0.6.0", mojo: "1.3.0" },
    tier: "execution",
    what:
      "Durable execution in Mojo, via Restate. A Rust shim embeds the official Restate SDK — Rust owns the HTTP/2 endpoint, the event loop and the journal — while your handlers are Mojo, driven by a synchronous loop where every durable operation crosses one C-ABI call.",
    oracle:
      "Two end-to-end suites against a real restate-server booted per run, on macOS and Linux",
    bullets: [
      "State, sleep, run and awakeables from handle_* functions App.run finds by name",
      "app.serve(num_workers) runs that loop on N threads, on the threads package's TypedPool",
      "Self-calls need two or more workers: one worker has no second thread to run the callee",
      "Payloads are raw bytes — parse and serialize in your handler",
    ],
  },
  {
    name: "threads",
    short: "pthreads · atomics · parallel_for",
    pkg: "threads-mojo",
    repo: "https://github.com/magmalake/threads.mojo",
    version: "0.7.6",
    mojo: "1.3.0",
    forge: { pkg: "threads", version: "0.8.0", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "Minimal OS threads for Mojo: spawn and join pthreads, share state through atomics and a mutex, and fan a loop out over cores with parallel_for. A stopgap, distilled from flare, until the language ships its own.",
    oracle: "Contended-count and memory-visibility proofs designed to give a wrong number, not a flake",
    bullets: [
      "parallel_for over cores — Mojo currently ships no other way to use a second one",
      "Atomics that bridge the stable/nightly std.atomic split",
      "Mutex, spawn, join and thread pinning",
      "Typed parallel_for and TypedPool: shared state held alive by origin, the void* erasure inside the library",
    ],
    perfNotes: [
      {
        title: "Threads, for now, come from a package",
        body: [
          "Mojo's standard library currently has no threading. <code>parallelize</code> was removed and there is no thread pool reachable from user code, so every number on this site that mentions more than one core goes through threads.mojo, which wraps pthreads directly via <code>external_call</code>.",
          'It is inspired by and distilled from <a href="https://github.com/ehsanmok/flare" rel="noopener">flare</a> — Ehsan M. Kermani\'s project, MIT-licensed — which worked out how to get real OS threads out of Mojo in the first place. threads.mojo keeps the parts a data stack needs and drops the rest.',
          "It is explicitly a stopgap. When the language ships its own threading, this package should stop existing.",
        ],
      },
    ],
  },
  {
    name: "libc",
    short: "C functions, each declared once",
    pkg: "libc",
    repo: "https://github.com/magmalake/libc.mojo",
    version: "0.1.4",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "libc", version: "0.1.4", mojo: "1.3.0", source: true },
    tier: "primitive",
    what:
      "C library functions for Mojo, each declared once, so that packages which call the same C functions can be used in one program. Mojo accepts one signature per C symbol in a program, so two libraries that declare send differently don't build together.",
    oracle: "Mojo's standard library: a program that uses both declarations has to build, on Linux and macOS",
    bullets: [
      "Files and directories, streams, sockets, name lookup, epoll and kqueue, memory, clocks, processes, signals, threads, semaphores and terminals",
      "The standard library's declaration where it has one, the C header's otherwise",
      "A released declaration never changes; new ones are only added",
      "Shipped as Mojo source, so it works with any Mojo from 1.3.0 up",
    ],
    notYet: [
      "All of libc: it covers what the Mojo libraries on Mojo Forge call",
      "Error handling or struct definitions: you pass pointers and check the result yourself",
    ],
  },
  {
    name: "evloop",
    short: "futures · TCP · TLS · HTTP/1.1",
    pkg: "evloop",
    repo: "https://github.com/magmalake/evloop.mojo",
    version: "0.2.1",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "evloop", version: "0.2.1", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "Poll-based futures and a single-threaded executor over epoll and kqueue, for waiting on many sockets at once from ordinary Mojo code. Most of it is flare's reactor, by Ehsan M. Kermani, taken out of its HTTP server.",
    oracle: "Its own test suite, against local TCP, TLS and HTTP servers",
    bullets: [
      "block_on and join_all run futures from synchronous code, with timers and timeouts",
      "TCP, DNS, and TLS over OpenSSL 3, with the certificate and host name checked by default",
      "An HTTP/1.1 client with keep-alive pooling",
      "Blocking calls moved to a thread and awaited like the rest",
    ],
    notYet: [
      "HTTP/2, redirects and decompression in the HTTP client",
      "An HTTP server: that is flare",
    ],
  },
  {
    name: "tls",
    short: "TLS 1.2 and 1.3 · OpenSSL",
    pkg: "tls",
    repo: "https://github.com/magmalake/tls.mojo",
    version: "0.2.0",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "tls", version: "0.2.0", mojo: "1.3.0" },
    tier: "primitive",
    what:
      "TLS 1.2 and 1.3 for Mojo, client and server, over the OpenSSL library, on a socket you already have or on bytes in memory. No C to build and no async runtime.",
    oracle: "Its own test suite: clients and servers against each other, in memory and over sockets",
    bullets: [
      "The certificate and host name are checked by default",
      "Never waits by itself, so it fits an event loop, a thread or a blocking program",
      "ALPN, server names (SNI) and client certificates",
      "A connection that is cut off is an error, not an end of file or a fatal signal",
    ],
    notYet: [
      "An independent security review",
      "Revocation checks (CRL, OCSP)",
      "Client session resumption, early data, QUIC and DTLS",
      "Choosing a certificate by server name",
    ],
  },
  {
    name: "xml",
    pkg: "xml",
    repo: "https://github.com/magmalake/xml.mojo",
    version: "0.2.0",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "xml", version: "0.2.0", mojo: "1.3.0" },
    tier: "utility",
    short: "XML 1.0 · pull parser · path queries",
    what:
      "An XML 1.0 parser in pure Mojo: a pull parser, and a flat read-only tree that answers path queries. No dependencies, no FFI.",
    oracle: "The W3C conformance suite, compared with expat event by event: all 1,866 cases that apply",
    bullets: [
      "Checks that a document is well-formed; an error gives the line and column",
      "Expands the entities and attribute defaults a document declares; never fetches anything, and refuses entity bombs",
      "UTF-8, UTF-16, ISO-8859-1 and US-ASCII",
      "Paths match local names, with * and fan-out over every match",
    ],
    notYet: [
      "Namespaces: names are left as written, and paths match them without the prefix",
      "Validation against a DTD or a schema",
    ],
  },
  {
    name: "sigv4",
    pkg: "sigv4",
    repo: "https://github.com/magmalake/sigv4.mojo",
    version: "0.1.6",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "sigv4", version: "0.1.6", mojo: "1.3.0" },
    tier: "utility",
    short: "AWS request signing · SHA-256",
    what:
      "AWS Signature Version 4 in pure Mojo: the Authorization header and presigned query strings, with its own SHA-256 and HMAC.",
    oracle: "Every usable case of AWS's published aws-sig-v4-test-suite, and the FIPS 180-4 and RFC 4231 vectors",
    bullets: [
      "Signs for S3, which takes the path as written, and for the services that normalize it",
      "SHA-256 with the ARMv8 and Intel/AMD SHA instructions, or plain Mojo without them",
    ],
    notYet: [
      "Finding credentials, sending the request and retrying: those are the caller's",
    ],
  },
  {
    name: "process",
    pkg: "process",
    repo: "https://github.com/magmalake/process.mojo",
    version: "0.1.0",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "process", version: "0.1.0", mojo: "1.3.0" },
    tier: "utility",
    short: "run programs · timeouts · limits",
    what:
      "Runs programs from Mojo with arguments, an environment and a working directory, captures stdout and stderr, times them out and limits their resources.",
    oracle: "Its own test suite, on macOS and Linux",
    bullets: [
      "No shell: arguments go straight to execve",
      "The exit status, a signal and a timeout are told apart, and a program that can't be started raises an error",
      "A timeout stops the whole process group, so background jobs go too",
      "Output capture is bounded: 64 MiB a stream unless you change it",
    ],
    notYet: [
      "Sandboxing (Seatbelt on macOS, Landlock and seccomp on Linux)",
    ],
  },
  {
    name: "csv",
    pkg: "csv",
    repo: "https://github.com/magmalake/csv.mojo",
    version: "0.2.0",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "csv", version: "0.2.0", mojo: "1.3.0" },
    tier: "utility",
    short: "CSV text to rows",
    what:
      "A small CSV parser (RFC 4180) in pure Mojo: text or a file in, rows of strings out. No dependencies, no FFI.",
    oracle: "Its own RFC 4180 cases",
    bullets: [
      "Quoted fields with commas, newlines and doubled quotes in them",
      "LF and CRLF line ends; blank lines are dropped",
      "Unquoted fields are trimmed, quoted ones kept as they are",
    ],
    notYet: [
      "Writing CSV",
      "Delimiters other than the comma",
      "Reading a file in pieces: it is all held in memory",
    ],
  },
  {
    name: "jinja2",
    pkg: "jinja2",
    repo: "https://github.com/magmalake/jinja2.mojo",
    version: "0.2.0",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "jinja2", version: "0.2.0", mojo: "1.3.0" },
    tier: "utility",
    short: "chat templates · no Python",
    what:
      "The part of Jinja2 that LLM chat templates use, in pure Mojo: compile a template once, render it with a JSON context. No Python, no dependencies.",
    oracle: "Python's Jinja2: the same bytes in 95 comparisons, with the chat templates of Llama 3.2, Qwen 2.5, Gemma 2, Phi-3 and Mistral among them",
    bullets: [
      "if, for and set, namespaces, slices, tests and whitespace control",
      "The filters those templates use, tojson among them",
      "raise_exception and strftime_now, which chat templates expect; you pass the time in",
      "A JSON parser and writer for the context",
    ],
    notYet: [
      "Macros, includes and template inheritance",
      "Most of Jinja2's other filters: an unknown one raises an error",
    ],
  },
  {
    name: "pdftotext",
    pkg: "pdftotext",
    repo: "https://github.com/magmalake/pdftotext.mojo",
    version: "0.2.0",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "pdftotext", version: "0.2.0", mojo: "1.3.0" },
    tier: "utility",
    short: "text out of PDF files",
    what:
      "Extracts the text of a PDF in pure Mojo, with no C library and no Python. It reads text only, and can miss some in files from PDF 1.5 on.",
    oracle: "Its own test suite, on made and printed PDFs",
    bullets: [
      "Follows the page tree, and scans for objects when the file's index is broken",
      "Applies each font's /ToUnicode map",
      "extract_text_layout keeps the columns of a table on one line",
    ],
    notYet: [
      "Objects kept in compressed object streams (PDF 1.5 on), only partly worked around: text can be missing",
      "Encrypted PDFs, and scanned pages, which need OCR",
      "LZW, ASCII85 and ASCIIHex streams",
    ],
  },
  {
    name: "docxtotext",
    pkg: "docxtotext",
    repo: "https://github.com/magmalake/docxtotext.mojo",
    version: "0.2.0",
    mojo: "1.3.0",
    status: "forge",
    forge: { pkg: "docxtotext", version: "0.2.0", mojo: "1.3.0" },
    tier: "utility",
    short: "text out of Word files",
    what:
      "Extracts the text of a Word .docx document in pure Mojo, with no C library and no Python. It reads text only.",
    oracle: "Its own test suite, on .docx files zipped by Python, stored and compressed",
    bullets: [
      "Paragraphs, tabs and line breaks, then the headers and footers",
      "Reads the ZIP container itself, with deflate for the compressed parts",
    ],
    notYet: [
      "Footnotes, comments and text boxes",
      "List numbers and bullets, and the columns of a table",
      "The older binary .doc format",
    ],
  },
  {
    name: "lint",
    short: "mojolint · origin and threading mistakes",
    pkg: "lint-mojo",
    repo: "https://github.com/magmalake/lint.mojo",
    version: "0.1.4",
    tier: "utility",
    what:
      "mojolint, a linter for the origin and threading mistakes the Mojo compiler accepts, asking mojo-lsp-server, the compiler's own frontend, for resolved types and uses. A proof of concept.",
    oracle: "threads.example's uncaught programs flagged, and the correct ones beside them silent",
    bullets: [
      "Text mode needs nothing; --lsp uses the project's own mojo-lsp-server",
      "Run in CI by the magmalake packages",
    ],
  },
  {
    name: "k8s",
    pkg: "k8s-mojo",
    repo: "https://github.com/magmalake/k8s.mojo",
    version: "0.2.8",
    mojo: "1.3.0",
    tier: "utility",
    short: "the Kubernetes API from Mojo",
    what:
      "A small Kubernetes client for Mojo: pods, jobs and services created, listed, watched and deleted, and pods' logs, in a pod with its service account or from a kubeconfig. It is what Morca uses to start a Dista cluster per run.",
    oracle: "Every call against a live kind cluster in CI",
    bullets: [
      "Manifests go in as JSON text; objects come back as json values, read with JSON pointers",
      "A kubeconfig's server, CA, client certificate and key, or a token",
      "An answer that isn't 2xx raises with the API's own message",
      "exec and auth-provider users (cloud CLIs) aren't supported: pass a token",
    ],
  },
  {
    name: "iceberg-rs",
    short: "iceberg-rust behind a C ABI",
    pkg: "iceberg-rs-mojo",
    repo: "https://github.com/magmalake/iceberg-rs.mojo",
    version: "0.1.3",
    tier: "oracle",
    what:
      "Apache Iceberg over a thin Rust cdylib wrapping iceberg-rust behind a C ABI. Superseded — no longer required for any operation — and kept only as a third independent implementation to check the native one against.",
    oracle: "PyIceberg reading through the same sqlite catalog file the binding wrote",
    bullets: [
      "56 extern \"C\" functions over one shared tokio runtime",
      "SQL/JDBC catalog against real object storage",
      "Kept as a cross-implementation oracle, not a dependency",
    ],
  },
  {
    name: "json_mlake",
    short: "simdjson-backed JSON · ehsanmok/json",
    pkg: "json_mlake",
    repo: "https://github.com/magmalake/json_mlake",
    version: "0.6.5",
    mojo: "1.3.0",
    tier: "republished",
    what:
      "A packaged build of json by Ehsan M. Kermani — simdjson-backed JSON parsing for Mojo, CPU and GPU — republished before json was on Mojo Forge. It is there now, as json: use that in a new project. The code is upstream's; it is imported as json. Stars and issues belong upstream, at github.com/ehsanmok/json.",
    oracle: "CI builds the package and consumes it from a clean project, on Linux and macOS",
    bullets: [
      "Tracks upstream v0.4.2, ported to Mojo 1.3.0, with a zero-copy span scan added and the simdjson wrapper found without CONDA_PREFIX",
      "CPU only as packaged: the GPU parser needs a build from source",
      "What k8s reads Kubernetes objects with, and what flare depends on",
      "To be archived once nothing depends on it",
    ],
  },
  {
    name: "flare_mlake",
    short: "TCP · TLS · HTTP/1–3 · gRPC · ehsanmok/flare",
    pkg: "flare_mlake",
    repo: "https://github.com/magmalake/flare_mlake",
    version: "0.16.4",
    mojo: "1.3.0",
    gitNeeds: ["json_mlake", "threads-mojo"],
    tier: "republished",
    what:
      "A packaged build of flare by Ehsan M. Kermani — TCP, UDP, TLS, HTTP/1.1, HTTP/2, HTTP/3, QUIC, WebSocket and gRPC for Mojo — republished before flare was on Mojo Forge. It is there now, as flare: use that in a new project. Essentially all of the code is upstream's; it is imported as flare. Stars and issues belong upstream, at github.com/ehsanmok/flare.",
    oracle: "Upstream's gRPC, HTTP, TLS, net and crypto tests, run on the packaged build",
    bullets: [
      "Seven small source deltas, each worth sending upstream and each listed in its README",
      "HTTPS and client certificates for k8s",
      "To be archived once nothing depends on it",
    ],
  },
  {
    name: "mozz_mlake",
    short: "fuzzing and property tests · ehsanmok/mozz",
    pkg: "mozz_mlake",
    repo: "https://github.com/magmalake/mozz_mlake",
    version: "0.2.2",
    tier: "republished",
    what:
      "A packaged build of mozz by Ehsan M. Kermani — pure-Mojo fuzzing and property-based testing, with shrinking — republished before mozz was on Mojo Forge. It is there now, as mozz: use that in a new project. The code is upstream's; it is imported as mozz. Stars and issues belong upstream, at github.com/ehsanmok/mozz.",
    oracle: "CI builds the package and consumes it from a clean project, on Linux and macOS",
    bullets: [
      "No source changes: only the build-backend pin and the package name",
      "What flare_mlake's fuzz environment needs",
      "To be archived once nothing depends on it",
    ],
  },
];

export const tinsByTier = (tier: Tier) => tins.filter((t) => t.tier === tier);

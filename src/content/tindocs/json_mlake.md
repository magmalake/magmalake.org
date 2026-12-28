---
checked: 0.6.5
---

## What it is

json_mlake is a packaged build of [json](https://github.com/ehsanmok/json) by Ehsan M. Kermani: simdjson-backed JSON parsing for Mojo, with value types, reflection, JSONPath, schema validation and a GPU backend. magmalake republished it before json was on Mojo Forge. It is there now, as `json`, so use upstream's package in a new project; [flare_mlake](/s/flare_mlake) and the released [k8s](/s/k8s) still need this one. The code is upstream's and the module is still imported as `json`. Star it and file issues upstream.

## Install

```install
json_mlake
```

Then `from json import ...` as upstream documents. The package build compiles the simdjson wrapper into the environment's `lib/`, so you need no compiler of your own. The GPU parser (`json.gpu`) isn't in the package: it imports `max`, so build json from source to use it.

## What magmalake changed

It tracks upstream v0.4.2. The source deltas:

- **A span scan** (`json/ondemand.mojo`): `scan(span)` and `scan_lines(span)` return `RawValue`s, each a value's byte range in the caller's buffer plus its kind. Key and path lookups such as `v["payload"]` and `v.path("payload.repo.language")`, or `v.fields([...])` for several keys in one walk, step over the values you didn't ask for and allocate nothing. It validates lazily; `validate()` checks a value with the parser's rules.
- **Parse-error context is always valid UTF-8** (`json/errors.mojo`): a "Near:" window that isn't valid UTF-8 shows its non-ASCII bytes as `\xHH`.
- **Ported to Mojo 1.3.0**: iterators raise `StopIteration`, file handles are moved, and the deprecated spellings are gone.
- **The simdjson wrapper is found without `CONDA_PREFIX`** (`json/cpu/_dlopen.mojo`): it looks in `$CONDA_PREFIX/lib`, then the executable's directory and its `../lib`, then the binary's rpath, so a binary built under pixi runs from a plain shell. A missing wrapper raises an Error that says to set `CONDA_PREFIX`. Upstream's fallback to `build/libsimdjson_wrapper.so` relative to the working directory is dropped.

And packaging:

- The package ships a precompiled `json.mojoc` instead of the source tree, so consumers don't parse json again on every build.
- The package is named `json_mlake`; the module stays `json`, so switching to an official package later is a one-line dependency change.
- `mojodoc` is dropped from the dev feature, so the `docs` task isn't available.
- CI builds the package and consumes it from a clean project on linux-64 and osx-arm64, instead of running upstream's test matrix; upstream's docs and fuzz workflows are dropped.

The repository will be archived once nothing depends on it.

## Upstream

- Project, issues and pull requests: [github.com/ehsanmok/json](https://github.com/ehsanmok/json)
- Documentation: [ehsanmok.github.io/json](https://ehsanmok.github.io/json/)
- Upstream's README, verbatim: [README.upstream.md](https://github.com/magmalake/json_mlake/blob/main/README.upstream.md)

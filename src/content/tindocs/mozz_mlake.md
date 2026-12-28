---
checked: 0.2.2
---

## What it is

mozz_mlake is a packaged build of [mozz](https://github.com/ehsanmok/mozz) by Ehsan M. Kermani: pure-Mojo fuzzing and property-based testing, with a mutation engine, an `Arbitrary` trait, shrinking and corpus handling. magmalake republished it before mozz was on Mojo Forge, because without a package it couldn't use mozz for [flare_mlake](/s/flare_mlake)'s fuzz environment and for fuzzing in its own repositories. mozz is on Mojo Forge now, as `mozz`, so use upstream's package in a new project. The code is upstream's, and the module is still imported as `mozz`. Star it and file issues upstream.

## Install

```install
mozz_mlake
```

Then `from mozz import ...` as upstream documents.

## What magmalake changed

No source changes, only packaging:

- **The build backend pin.** Upstream pins `pixi-build-rattler-build ==0.3.13`, which speaks a `pixi-build-api-version` no current pixi provides, so upstream holds its CI at pixi 0.70.2. This build takes the backend as a lower bound, `>=0.3.13`, and lets pixi pick a matching one.
- **The package is named `mozz_mlake`**; the module stays `mozz`, so you change no source, and switching to an official package later is a one-line dependency change.

CI builds the package and consumes it from a clean project on Linux and macOS. The repository will be archived once nothing depends on it.

## Upstream

- Project, issues and pull requests: [github.com/ehsanmok/mozz](https://github.com/ehsanmok/mozz)
- Documentation: [ehsanmok.github.io/mozz](https://ehsanmok.github.io/mozz/)
- Upstream's README, verbatim: [README.upstream.md](https://github.com/magmalake/mozz_mlake/blob/main/README.upstream.md)

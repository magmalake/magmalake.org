#!/usr/bin/env node
// Regenerates src/data/tincommits.json: the published commit of each package
// that pixi builds from its repository, because it isn't on Mojo Forge or
// because another one names it in `gitNeeds`. src/data/install.ts puts the
// commit in the package's install command.
//
//   node scripts/tin-commits.mjs
//
// A package whose version in src/data/tins.ts hasn't changed keeps its commit.
// For a new version the commit is the repository's `v<version>` tag, so tag the
// release first. Needs git and the network when a version is new. Cloudflare's
// build doesn't run this; the JSON is committed.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(SITE, "src", "data", "tincommits.json");
const { tins, statusOf } = await import(join(SITE, "src", "data", "tins.ts"));

const old = JSON.parse(readFileSync(OUT, "utf8"));
const needed = new Set(tins.flatMap((t) => t.gitNeeds ?? []));
const out = {};
for (const t of tins.filter((t) => statusOf(t) === "source" || needed.has(t.pkg))) {
  const had = old[t.pkg];
  if (had?.version === t.version) {
    out[t.pkg] = had;
    continue;
  }
  const tag = `refs/tags/v${t.version}`;
  const refs = execFileSync("git", ["ls-remote", t.repo, tag, `${tag}^{}`], { encoding: "utf8" }).trim();
  if (!refs) throw new Error(`${t.pkg}: ${t.repo} has no tag v${t.version}`);
  // An annotated tag lists its commit last, as `^{}`.
  const commit = refs.split("\n").at(-1).split("\t")[0];
  out[t.pkg] = { version: t.version, commit, ...(had?.subdirectory ? { subdirectory: had.subdirectory } : {}) };
  console.log(`${t.pkg} ${t.version} ${commit}`);
}
writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
console.log(`wrote ${Object.keys(out).length} packages to src/data/tincommits.json`);

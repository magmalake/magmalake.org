/**
 * Installing a package: prebuilt from Mojo Forge when it is there, otherwise
 * with pixi from its repository, at the commit its version was published from
 * (src/data/tincommits.json, from scripts/tin-commits.mjs). The package pages
 * and the tindocs Markdown (src/integrations/install-block.mjs) both build
 * their install block here.
 */
import { tins, slugOf, type Tin } from "./tins";
import commits from "./tincommits.json";

/** The compiler for a package whose entry in tins.ts names none. */
export const DEFAULT_MOJO = "1.2.0";

type Commit = { version: string; commit: string; subdirectory?: string };
const COMMITS = commits as Record<string, Commit>;

export const tinByPkg = (pkg: string): Tin | undefined => tins.find((t) => t.pkg === pkg);

/** Adds a package as a git dependency, after those in its `gitNeeds`. */
function gitAddOf(t: Tin): string[] {
  const c = COMMITS[t.pkg];
  if (!c) throw new Error(`${t.pkg} has no commit in src/data/tincommits.json: run scripts/tin-commits.mjs`);
  if (c.version !== t.version)
    throw new Error(`${t.pkg}: tins.ts says ${t.version}, tincommits.json ${c.version}: run scripts/tin-commits.mjs`);
  const sub = c.subdirectory ? ` --subdirectory ${c.subdirectory}` : "";
  const needs = (t.gitNeeds ?? []).flatMap((pkg) => {
    const n = tinByPkg(pkg);
    if (!n) throw new Error(`${t.pkg} needs ${pkg}: not in tins.ts`);
    return gitAddOf(n);
  });
  return [...needs, `pixi add ${t.pkg} --git ${t.repo} --rev ${c.commit}${sub}`];
}

/** A new project with the package built from its repository. */
const sourceAddOf = (t: Tin): string[] => [
  "pixi init app -c https://conda.modular.com/max -c conda-forge && cd app",
  `sed -i.bak 's/^\\[workspace\\]/[workspace]\\npreview = ["pixi-build"]/' pixi.toml`,
  `pixi add "mojo-compiler==${t.mojo ?? DEFAULT_MOJO}"`,
  ...gitAddOf(t),
];

/** A new project with the package from Mojo Forge. conda-forge comes first:
 * with Forge ahead of it, a Forge package hides conda-forge's of the same name.
 * The package is tied to Forge for the same reason: plain `pixi add snappy`
 * would install conda-forge's C++ library. So are the packages in `with`. */
export function forgeAddOf(f: NonNullable<Tin["forge"]>): string[] {
  const names = [f.pkg, ...(f.with ?? [])].map((n) => `"https://forge.mojolang.org::${n}"`);
  const add = `pixi add "mojo-compiler==${f.mojo}"`;
  return [
    "pixi init app -c conda-forge -c https://conda.modular.com/max -c https://forge.mojolang.org && cd app",
    ...(names.length === 1
      ? [`${add} ${names[0]}`]
      : [`${add} \\`, ...names.map((n, i) => `    ${n}${i < names.length - 1 ? " \\" : ""}`)]),
  ];
}

const FORGE = `<a href="https://forge.mojolang.org" rel="noopener">Mojo Forge</a>`;

const clashNote = (names: string[]): string =>
  ` Name all of them: conda-forge has other packages called ${names.slice(0, -1).join(", ")} and ${names.at(-1)}, and pixi would look for them there (<a href="https://github.com/conda/rattler/issues/3458" rel="noopener">rattler#3458</a>).`;

const forgeNote = (f: NonNullable<Tin["forge"]>): string =>
  f.source
    ? `${f.version} from ${FORGE}, as Mojo source: any Mojo from ${f.mojo} up will do.`
    : `Prebuilt ${f.version} from ${FORGE}, for macOS (Apple silicon) and Linux (x86-64). It needs exactly Mojo ${f.mojo}.${f.with ? clashNote(f.with) : ""}`;

const sourceNote = (t: Tin): string =>
  `Not on ${FORGE} yet: pixi builds ${t.version} from its repository, with Mojo ${t.mojo ?? DEFAULT_MOJO}.`;

/** The shell that installs a package, and a line under it (HTML). */
export const installOf = (t: Tin): { code: string; note: string } =>
  t.forge
    ? { code: forgeAddOf(t.forge).join("\n"), note: forgeNote(t.forge) }
    : { code: sourceAddOf(t).join("\n"), note: sourceNote(t) };

/** The same, by the package's slug, for the tindocs Markdown. */
export function installBySlug(slug: string): { code: string; note: string } {
  const t = tins.find((x) => slugOf(x) === slug);
  if (!t) throw new Error(`install block: no package called ${slug} in tins.ts`);
  return installOf(t);
}

/**
 * Installing a tin: as a prebuilt package from Mojo Forge, for the tins
 * published there; with mojoshelf's `pixi shelf add`; or with plain pixi as a
 * git dependency at the commit the tin's version was published from
 * (src/data/tincommits.json, from scripts/tin-commits.mjs). The tin pages, the
 * maintainers' runbook and the tindocs Markdown
 * (src/integrations/install-tabs.mjs) all build their install tabs here.
 */
import { tins, type Tin } from "./tins";
import commits from "./tincommits.json";

/** mojoshelf's own install instructions: where a page's first mention of
 * mojoshelf or `pixi shelf` links. */
export const MOJOSHELF_INSTALL = "https://mojoshelf.org/getting-started";

/** The compiler for a tin whose entry in tins.ts names none. */
export const DEFAULT_MOJO = "1.2.0";

/** What a new project needs before a tin, with or without mojoshelf. */
export const prereqsOf = (t: Tin): string[] => [
  "pixi init app -c https://conda.modular.com/max -c conda-forge && cd app",
  `sed -i.bak 's/^\\[workspace\\]/[workspace]\\npreview = ["pixi-build"]/' pixi.toml`,
  `pixi add "mojo-compiler==${t.mojo ?? DEFAULT_MOJO}"`,
];

/** Why the plain route can go wrong, as shell comments above its command. */
export const PLAIN_CAVEAT = [
  "# Without mojoshelf: the tin as a git dependency at its published commit.",
  "# Transitive dependencies may be wrong: pixi takes the tin's own git deps as",
  "# pinned in its pixi.toml, which may not match what other tins pin, and then",
  '# fails with "duplicate records". mojoshelf picks revisions that agree.',
];

type Commit = { version: string; commit: string; subdirectory?: string };
const COMMITS = commits as Record<string, Commit>;

/** The plain pixi command for a published tin. */
export function plainAddOf(t: Tin): string {
  const c = COMMITS[t.pkg];
  if (!c) throw new Error(`${t.pkg} has no commit in src/data/tincommits.json: run scripts/tin-commits.mjs`);
  if (c.version !== t.version)
    throw new Error(`${t.pkg}: tins.ts says ${t.version}, tincommits.json ${c.version}: run scripts/tin-commits.mjs`);
  const sub = c.subdirectory ? ` --subdirectory ${c.subdirectory}` : "";
  return `pixi add ${t.pkg} --git ${t.repo} --rev ${c.commit}${sub}`;
}

/** A new project with the tin from Mojo Forge. conda-forge comes first: with
 * Forge ahead of it, a Forge package hides conda-forge's of the same name.
 * The tin is tied to Forge for the same reason: plain `pixi add snappy` would
 * install conda-forge's C++ library. So are the packages in `with`. */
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

export const tinByPkg = (pkg: string): Tin | undefined => tins.find((t) => t.pkg === pkg);

export type Tab = { id: string; label: string; code: string; note?: string; href?: string; mojo?: boolean };

const SHELF_NOTE = `<code>pixi shelf</code> comes with mojoshelf: <a href="${MOJOSHELF_INSTALL}" rel="noopener">install it first</a>.`;
const PLAIN_NOTE = `No mojoshelf needed. If pixi reports duplicate records, the mojoshelf tab picks revisions that agree.`;

const clashNote = (names: string[]): string =>
  ` Name all of them: conda-forge has other packages called ${names.slice(0, -1).join(", ")} and ${names.at(-1)}, and pixi would look for them there (<a href="https://github.com/conda/rattler/issues/3458" rel="noopener">rattler#3458</a>).`;

export const forgeNote = (f: NonNullable<Tin["forge"]>): string =>
  f.source
    ? `${f.version} from <a href="https://forge.mojolang.org" rel="noopener">Mojo Forge</a>, as Mojo source: any Mojo from ${f.mojo} up will do.`
    :
  `Prebuilt ${f.version} from <a href="https://forge.mojolang.org" rel="noopener">Mojo Forge</a>, for macOS (Apple silicon) and Linux (x86-64). It needs exactly Mojo ${f.mojo}.${f.with ? clashNote(f.with) : ""} Don't combine it with mojoshelf tins that bring this one themselves: both would install the same file.`;

/**
 * The install tabs for a block of shell holding `pixi shelf add <pkg>`.
 * `shelf` is the block as written; the plain tab swaps that line for the git
 * dependency, and puts the prerequisites first when the block lacks them. A
 * tin on Mojo Forge gets a tab for that first.
 */
export function installTabs(id: string, shelf: string): Tab[] {
  const lines = shelf.split("\n");
  const at = lines.findIndex((l) => /^pixi shelf add \S+/.test(l));
  if (at < 0) throw new Error(`no \`pixi shelf add\` in: ${shelf}`);
  const pkg = lines[at].split(/\s+/)[3];
  const t = tinByPkg(pkg);
  if (!t) throw new Error(`\`pixi shelf add ${pkg}\`: no such tin in tins.ts`);
  const before = lines.slice(0, at);
  const prereqs = before.some((l) => l.startsWith("pixi init")) ? [] : prereqsOf(t);
  const plain = [...prereqs, ...before, ...PLAIN_CAVEAT, plainAddOf(t), ...lines.slice(at + 1)];
  const forge: Tab[] = t.forge
    ? [{ id: `${id}-forge`, label: "Mojo Forge", code: [...forgeAddOf(t.forge), ...lines.slice(at + 1)].join("\n"), note: forgeNote(t.forge) }]
    : [];
  return [
    ...forge,
    { id: `${id}-shelf`, label: "mojoshelf", code: shelf, note: (t.forge && t.forge.version !== t.version ? `mojoshelf has ${t.version}; newer versions are only on Mojo Forge. ` : "") + SHELF_NOTE },
    { id: `${id}-pixi`, label: "plain pixi", code: plain.join("\n"), note: PLAIN_NOTE },
  ];
}

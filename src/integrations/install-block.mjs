// @ts-check
/**
 * A remark plugin for the tindocs Markdown (src/content/tindocs/): an
 * `install` fence holding a package's slug becomes the shell that installs it,
 * with a Copy button and a note, from installBySlug in src/data/install.ts.
 * The markup's styles and script are CodeTabs.astro's, loaded by
 * src/pages/s/[tin]/docs.astro.
 */
import { installBySlug } from "../data/install.ts";
import { highlight } from "./shiki.mjs";

/** @param {{ code: string, note: string }} install */
const html = ({ code, note }) =>
  `<div class="codetabs codetabs--install"><div class="codetabs__panel codetabs__panel--copy">` +
  `<button type="button" class="codeblock__copy" data-copy data-pagefind-ignore aria-label="Copy the code">Copy</button>` +
  highlight(code, "bash") +
  `<p class="codetabs__note">${note}</p></div></div>`;

export default function installBlockPlugin() {
  /** @param {any} tree @param {{ path?: string }} file */
  return (tree, file) => {
    if (!/[\\/]content[\\/]tindocs[\\/]/.test(file.path ?? "")) return;
    tree.children = tree.children.map((/** @type {any} */ c) =>
      c.type === "code" && c.lang === "install" ? { type: "html", value: html(installBySlug(c.value.trim())) } : c,
    );
  };
}

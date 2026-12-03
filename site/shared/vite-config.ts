// Vite config factory shared by the site and both apps.
// - Preact preset, relative base so the output works under any path.
// - `@shared` alias to site/shared.
// - Virtual modules `virtual:site-data` (one app) and `virtual:site-index` (all apps),
//   backed by JSON files that site/build.ts writes to site/generated/.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import preact from "@preact/preset-vite";
import { defineConfig, type Plugin, type UserConfig } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
export const SITE_DIR = resolve(here, "..");
export const GENERATED_DIR = resolve(SITE_DIR, "generated");

/** globalThis key under which site/build.ts passes verified site data (file name -> JSON text) to the plugin. */
export const SITE_DATA_KEY = Symbol.for("changeling.siteData");

function siteDataPlugin(file: string | undefined): Plugin {
  const ids: Record<string, string> = {
    "virtual:site-data": "\0virtual:site-data",
    "virtual:site-index": "\0virtual:site-index",
  };
  return {
    name: "changeling-site-data",
    resolveId(id) {
      return ids[id];
    },
    load(id) {
      if (id === ids["virtual:site-data"] || id === ids["virtual:site-index"]) {
        const name = id === ids["virtual:site-data"] ? file : "all.json";
        if (!name) throw new Error(`no site data file configured for ${id}`);
        const memory = (globalThis as Record<symbol, Record<string, string> | undefined>)[SITE_DATA_KEY];
        if (memory) {
          // Build orchestrated by site/build.ts: only the verified in-memory data is allowed.
          const mem = memory[name];
          if (mem === undefined) throw new Error(`no verified in-memory site data for ${name}`);
          return `export default ${mem};`;
        }
        const path = resolve(GENERATED_DIR, name);
        let text: string;
        try {
          text = readFileSync(path, "utf8");
        } catch {
          throw new Error(`missing ${path}; run "node site/build.ts --mode development --data-only" first`);
        }
        this.addWatchFile(path);
        return `export default ${text};`;
      }
      return undefined;
    },
  };
}

/**
 * @param root     Directory that holds index.html (and any other html entry points).
 * @param dataFile File name in site/generated/ for `virtual:site-data` (apps only).
 * @param inputs   Extra html entry points, relative to root (site only).
 */
export function makeConfig(opts: { root: string; dataFile?: string; inputs?: string[] }): UserConfig {
  return defineConfig({
    root: opts.root,
    base: "./",
    // One shared public dir: favicon.svg is copied to every build output root (site and each app).
    publicDir: resolve(SITE_DIR, "shared", "public"),
    plugins: [preact(), siteDataPlugin(opts.dataFile)],
    resolve: { alias: { "@shared": resolve(SITE_DIR, "shared") } },
    server: { fs: { allow: [resolve(SITE_DIR, ".."), ] } },
    build: opts.inputs
      ? { rollupOptions: { input: opts.inputs.map((f) => resolve(opts.root, f)) } }
      : {},
  });
}

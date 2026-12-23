import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

const root = import.meta.dirname;
const catalogXlsx = path.resolve(root, "../catalog/catalog.xlsx");
const catalogDir = path.dirname(catalogXlsx);

/**
 * Keeps src/lib/catalog.json in sync with the xlsx source of truth:
 * exported on dev/build start and whenever the xlsx changes on disk.
 * Writing the json is picked up by vite's own watcher, so the page
 * hot-updates without any manual step.
 */
function catalogExport(): Plugin {
  let started = false;
  let lastMtime = 0;

  const mtime = () => {
    try {
      return statSync(catalogXlsx).mtimeMs;
    } catch {
      return 0;
    }
  };

  const run = (why: string) => {
    const res = spawnSync("bun", ["run", "tools/export-catalog.ts"], {
      cwd: root,
      encoding: "utf8",
    });
    if (res.status === 0) {
      lastMtime = mtime();
      if (res.stdout) process.stdout.write(res.stdout);
    } else {
      console.warn(`[catalog] export failed (${why})\n${res.stderr}`);
    }
  };

  return {
    name: "catalog-export",
    buildStart() {
      if (!started) {
        started = true;
        run("start");
      }
    },
    configureServer(server) {
      // watch the directory — LibreOffice saves via atomic rename, which swaps the inode
      server.watcher.add(catalogDir);
      const onFile = (file: string) => {
        if (path.resolve(file) !== catalogXlsx) return;
        const m = mtime();
        if (m === lastMtime) return; // ignore initial "add" events
        run("xlsx changed");
      };
      server.watcher.on("change", onFile);
      server.watcher.on("add", onFile);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [catalogExport(), svelte()],
});

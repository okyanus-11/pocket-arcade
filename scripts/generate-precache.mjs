import { readFile, writeFile } from "node:fs/promises";

const manifestPath = "dist/.vite/manifest.json";
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const assets = new Set();

for (const entry of Object.values(manifest)) {
  if (entry.file) assets.add(entry.file);
  for (const file of [...(entry.css ?? []), ...(entry.assets ?? [])]) {
    assets.add(file);
  }
}

await writeFile(
  "dist/precache-manifest.json",
  JSON.stringify([...assets].sort(), null, 2) + String.fromCharCode(10)
);
console.log(`Generated offline precache manifest with ${assets.size} production assets.`);

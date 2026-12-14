// Scans public/static/json/<year>/<section>.json and writes public/static/manifest.json,
// so the frontend can list years/sections without a backend directory-listing API.
// Re-run (or let `npm run dev`/`npm run build` re-run it via pre-hooks) whenever photos are added.
import { readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const jsonDir = join(__dirname, '..', 'public', 'static', 'json');
const manifestPath = join(__dirname, '..', 'public', 'static', 'manifest.json');

function listDirs(path) {
  return readdirSync(path, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
}

function listSections(path) {
  return readdirSync(path)
    .filter(name => name.endsWith('.json'))
    .map(name => name.slice(0, -'.json'.length))
    .sort();
}

const years = listDirs(jsonDir);
const sections = {};
for (const year of years) {
  sections[year] = listSections(join(jsonDir, year));
}

writeFileSync(manifestPath, JSON.stringify({ years, sections }, null, 2) + '\n');
console.log(`Wrote manifest for ${years.length} year(s) to ${manifestPath}`);

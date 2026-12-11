// Stellt die auszuliefernden App-Dateien zusammen (eine Quelle für Deploy und Update-Test, R-02).
// Aufruf: node tests/tools/build-site.mjs <zielordner> [BUILD]
// Ohne BUILD: erste 10 Hex-Zeichen eines SHA-256 über alle Dateien (Pfad + Inhalt, sortiert) vor der Ersetzung (R-03):
// gleicher App-Inhalt → gleicher Cache-Name → kein Update-Hinweis bei Commits, die nur Doku oder Tests ändern.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SITE_FILES = ['index.html', 'print-frame.html', 'print.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'vendor', 'icons', 'LICENSE'];
const BUILD_LINE = "const BUILD = 'dev';";

function walk(dir, base = dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')]));
}

/** Inhalts-Hash eines Ordners (sortiert nach Pfad). */
export function contentHash(dir) {
  const h = crypto.createHash('sha256');
  for (const f of walk(dir).sort()) {
    h.update(f + '\0');
    h.update(fs.readFileSync(path.join(dir, f)));
    h.update('\0');
  }
  return h.digest('hex').slice(0, 10);
}

/** Baut die Seite nach out; → BUILD. src: Quellordner (Vorgabe: Repository). */
export function buildSite(out, build = null, src = ROOT) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  for (const f of SITE_FILES) fs.cpSync(path.join(src, f), path.join(out, f), { recursive: true });
  const b = build || contentHash(out);
  if (!/^[A-Za-z0-9._-]{1,40}$/.test(b)) throw new Error('Ungültiger BUILD: ' + b);
  const swFile = path.join(out, 'sw.js');
  const sw = fs.readFileSync(swFile, 'utf8');
  if (!sw.includes(BUILD_LINE)) throw new Error(`sw.js enthält «${BUILD_LINE}» nicht`);
  fs.writeFileSync(swFile, sw.replace(BUILD_LINE, `const BUILD = '${b}';`));
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  for (const bad of ['tests', 'docs', 'package.json', '.github']) if (fs.existsSync(path.join(out, bad))) throw new Error('darf nicht ausgeliefert werden: ' + bad);
  return b;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [out, build] = process.argv.slice(2);
  if (!out) {
    console.error('Aufruf: node tests/tools/build-site.mjs <zielordner> [BUILD]');
    process.exit(2);
  }
  const b = buildSite(path.resolve(out), build || null);
  console.log(b);
}

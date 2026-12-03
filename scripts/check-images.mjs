// Checks that every image or file in the content sits exactly where Keystatic looks for it.
//
// Keystatic does not open the path written in the content. It works out a path from the field
// (its `directory`, plus the entry's slug in a collection) and asks for that file even if it does
// not exist. When the two differ (an image placed or renamed by hand), the field shows up empty in
// the CMS, and every save of that entry then fails on GitHub with "A path was requested for deletion
// which does not exist". If a save did go through, it would remove the image. This bug was fixed by
// hand in July and August 2026 (commits 8774b44, e25586b). This check stops it coming back.
//
// It reads keystatic.config.ts itself and asks each field for the path, the same way Keystatic
// does (keystatic-core-ui.js, parseEntry), so it follows the config without a list to maintain.
// Run: npm run check:images (and `npm run build` runs it first, so a bad path stops the deploy).

import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('..', import.meta.url));
const { default: config } = await import(new URL('../keystatic.config.ts', import.meta.url).href);

let errors = 0;
let checked = 0;

/** The entry's data file: {dir}.yaml or .mdoc, or {dir}/index.yaml or .mdoc. */
function dataFile(dir) {
  for (const f of [`${dir}.yaml`, `${dir}.mdoc`, `${dir}/index.yaml`, `${dir}/index.mdoc`]) {
    if (existsSync(join(root, f))) return f;
  }
  return null;
}

function readData(file) {
  const raw = readFileSync(join(root, file), 'utf8');
  const yaml = file.endsWith('.mdoc') ? (raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '') : raw;
  return parse(yaml) ?? {};
}

/** Walks a schema and its value, calling visit(field, value, path) for every asset field. */
function walk(schema, value, path, visit) {
  if (!schema || value === undefined || value === null) return;
  if (schema.kind === 'form') {
    if (schema.formKind === 'asset') visit(schema, value, path);
    return;
  }
  if (schema.kind === 'object') {
    for (const [k, s] of Object.entries(schema.fields)) walk(s, value[k], path ? `${path}.${k}` : k, visit);
    return;
  }
  if (schema.kind === 'array' && Array.isArray(value)) {
    value.forEach((v, i) => walk(schema.element, v, `${path}[${i}]`, visit));
    return;
  }
  if (schema.kind === 'conditional' && typeof value === 'object') {
    const d = value.discriminant;
    const s = schema.values[String(d)];
    if (s) walk(s, value.value, `${path}.${d}`, visit);
  }
}

function checkEntry(label, dir, schema, slug) {
  const file = dataFile(dir);
  if (!file) return;
  let data;
  try {
    data = readData(file);
  } catch (e) {
    console.error(`${file}  cannot be read: ${e.message}`);
    errors++;
    return;
  }
  walk({ kind: 'object', fields: schema }, data, '', (field, value, path) => {
    if (typeof value !== 'string' || !value) return;
    checked++;
    const filename = field.filename(value, { suggestedFilenamePrefix: '', slug });
    const base = field.directory ?? dir;
    const expected = `${base}${slug === undefined ? '' : `/${slug}`}/${filename}`;
    if (!filename || !existsSync(join(root, expected))) {
      console.error(
        `${file}  ${label} > ${path}: "${value}"\n` +
          `    Keystatic looks for it at ${expected}, which does not exist.\n` +
          `    In the CMS this image looks empty and saving this entry fails. Move the file there and write its path.`,
      );
      errors++;
    }
  });
}

for (const [name, s] of Object.entries(config.singletons ?? {})) {
  const dir = s.path.replace(/\/$/, '');
  checkEntry(name, dir, s.schema, undefined);
}

for (const [name, c] of Object.entries(config.collections ?? {})) {
  const [before, after = ''] = c.path.split('*');
  const parent = before.replace(/\/$/, '');
  if (!existsSync(join(root, parent))) continue;
  const { readdirSync } = await import('node:fs');
  const slugs = new Set(
    readdirSync(join(root, parent), { withFileTypes: true })
      .map((d) => (d.isDirectory() ? d.name : d.name.replace(/\.(yaml|mdoc)$/, '')))
      .filter((n) => n && !n.startsWith('.')),
  );
  for (const slug of slugs) checkEntry(`${name}/${slug}`, `${before}${slug}${after}`.replace(/\/$/, ''), c.schema, slug);
}

console.log(`[images] ${checked} image path(s) checked, ${errors} error(s)`);
if (errors) {
  console.error(`[images] Fix them before publishing: see ${relative(root, fileURLToPath(import.meta.url))}.`);
  process.exit(1);
}

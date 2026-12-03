const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, '.openai', 'hosting.json'), 'utf8'));
const output = path.join(root, manifest.static.directory);
const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
const paths = [...html.matchAll(/\b(?:href|src)="\/(?!\/)([^"?#]+)/g)].map(match => match[1]);

for (const asset of new Set(paths)) {
  const file = path.join(output, asset);
  assert.ok(fs.statSync(file).isFile(), `Missing asset: ${asset}`);
  if (asset.endsWith('.js')) execFileSync(process.execPath, ['--check', file]);
}

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
for (const [, hash] of html.matchAll(/\bhref="#([^"]+)"/g)) {
  assert.ok(ids.has(hash), `Missing anchor: #${hash}`);
}
for (const expected of ['Anchor', 'Cloud FinOps Audit', 'Brain Tumor Detection', 'Agentic Workflow Lab',
  'Skyllx Technologies', 'Bangalore Technological Institute', 'hire-panel', 'contactForm']) {
  assert.ok(html.includes(expected), `Missing portfolio entry: ${expected}`);
}
assert.match(html, /<h3>EXORA Solutions<\/h3>\s*<p class="role">AI Engineer · Present<\/p>/);
const workEntries = [...html.matchAll(/<dl>([\s\S]*?)<\/dl>/g)];
assert.equal(workEntries.length, 4);
for (const [, entry] of workEntries) {
  assert.deepEqual([...entry.matchAll(/<dt>(.*?)<\/dt>/g)].map(match => match[1]),
    ['Issue', 'Work done', 'How it was done']);
}
assert.equal((html.match(/<h1\b/g) || []).length, 1);
assert.equal((html.match(/\bsrc="\/particles\.js\b/g) || []).length, 0);
assert.equal((html.match(/<video\b/g) || []).length, 0);
assert.ok(html.includes('/webgl-field.js'));
assert.ok(html.includes('/glyph-painter.js'));
assert.equal(fs.readFileSync(path.join(output, 'resume.pdf')).subarray(0, 5).toString(), '%PDF-');
console.log('Static production checks passed: local assets, JavaScript syntax, navigation, content, and resume.');

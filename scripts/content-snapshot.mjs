import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
const [mode, target, path, addition] = process.argv.slice(2);
if (!['save', 'verify'].includes(mode) || !['qa', 'production'].includes(target) || !path) throw new Error('Usage: content-snapshot.mjs save|verify qa|production <snapshot-path>');
const environments = JSON.parse(readFileSync(new URL('../environments.json', import.meta.url)));
const response = await fetch(`${environments[target].url}/api/content`, { cache: 'no-store' });
if (!response.ok) throw new Error(`Content request failed: ${response.status}`);
const revision = response.headers.get('X-Content-Revision');
if (!revision) throw new Error('Missing content revision.');
const content = await response.json();
if (mode === 'save') {
  writeFileSync(path, JSON.stringify({ target, revision, capturedAt: new Date().toISOString(), content }, null, 2), { mode: 0o600 });
  console.log(`Saved ${target} content snapshot.`);
} else {
  const before = JSON.parse(readFileSync(path));
  if (before.target !== target) throw new Error('Snapshot environment mismatch.');
  if (addition === '--allow-dry-needling') {
    // Explicit one-time addition only. Existing values and ordering stay exact.
    const { defaultContent } = await import('../lib/site-content.ts');
    const expected = before.content;
    if (Object.hasOwn(expected, 'dryNeedlingAnswer') || expected.services.some(s => s.number === '05') ||
        expected.layoutOrder.specialties.includes('dryNeedling')) throw new Error('Use strict verification for existing dry needling content.');
    expected.services.push(defaultContent.services.find(s => s.number === '05'));
    expected.layoutOrder.specialties.push('dryNeedling');
    expected.dryNeedlingAnswer = defaultContent.dryNeedlingAnswer;
  }
  const keys = new Set([...Object.keys(before.content), ...Object.keys(content)]);
  const changed = [...keys].filter(key => !isDeepStrictEqual(before.content[key], content[key]));
  if (before.revision && before.revision !== revision) changed.push('revision');
  if (changed.length) throw new Error(`Content differs in: ${changed.join(', ')}. Investigate concurrent admin edits; never restore automatically.`);
  console.log(`Verified: all previously saved ${target} fields are unchanged.`);
}

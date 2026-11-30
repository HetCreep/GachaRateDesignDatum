// Tests for scripts/figures.mjs: the calculated figures of GACHA-RATE-DESIGN-LOCK-PUBLIC.md.
// node:test and node:assert only. Run: node --test scripts/figures.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { i2, i9, price, printed, missingAt, missingRows, I2_SETUP } from './figures.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.join(HERE, 'figures.mjs');
const run = (...args) => spawnSync(process.execPath, [ENTRY, ...args], { encoding: 'utf8', timeout: 60000 });

test('I2 counts 127 of 171 broken mixes for a pool of 20 (74.3%)', () => {
  const r = i2(20);
  assert.deepEqual([r.dead, r.mixes], [127, 171]);
  assert.equal(r.percent.toFixed(1), '74.3');
});

test('I2 counts 1051 of 1176 broken mixes for a pool of 50 (89.4%)', () => {
  const r = i2(50);
  assert.deepEqual([r.dead, r.mixes], [1051, 1176]);
  assert.equal(r.percent.toFixed(1), '89.4');
});

test('I2 breaks no mix when the tolerance is wide enough, so the count depends on the tolerance', () => {
  assert.equal(i2(50, { ...I2_SETUP, toleranceUnits: 1000n }).dead, 0);
});

test('I2 counts every mix when a pool has exactly one member per band, and none breaks', () => {
  const r = i2(3);
  assert.deepEqual([r.dead, r.mixes], [0, 1]);
});

test('I2 refuses a pool smaller than one member per band', () => {
  assert.throws(() => i2(2), RangeError);
  assert.throws(() => i2(2.5), RangeError);
});

test('I9 gives 103,520 pulls between pity firings at q = 0.30 and P = 30', () => {
  assert.equal(Math.round(i9().pullsPerPityFire), 103520);
});

test('I9 gives a reachable ceiling at a rare top band (q = 0.006, P = 90 fires within a few hundred pulls)', () => {
  const r = i9({ q: 0.006, P: 90 });
  assert.ok(r.pullsPerPityFire > 90 && r.pullsPerPityFire < 400, String(r.pullsPerPityFire));
});

test('section 5 arithmetic: mean 1.72, median 1.15, daily wage 721.84, price 8.30', () => {
  const p = price();
  assert.equal(p.mean.toFixed(2), '1.72');
  assert.equal(p.median.toFixed(2), '1.15');
  assert.equal(p.dailyWage.toFixed(2), '721.84');
  assert.equal(p.pricePerPull.toFixed(2), '8.30');
});

test('the median of an even number of points is the mean of the middle two', () => {
  assert.equal(price({ points: [1, 2, 3, 10], monthlyWageBaht: 100, workingDays: 1 }).median, 2.5);
});

const readDoc = (rel) => fs.readFileSync(path.join(HERE, '..', rel), 'utf8');

test('every figure sits on its own claim line in every page that carries it', () => {
  assert.deepEqual(missingAt(readDoc), []);
});

test('a changed I2 table cell fails the check although the evidence note still prints the figure', () => {
  const read = (rel) => {
    const text = readDoc(rel);
    if (rel !== 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md') return text;
    const lines = text.split(/\r?\n/);
    const k = lines.findIndex((l) => l.startsWith('| **I2**'));
    assert.ok(k >= 0 && lines[k].includes('74.3%'), 'the I2 row carries 74.3% before the mutation');
    lines[k] = lines[k].replace('74.3%', '70.0%');
    const mutated = lines.join('\n');
    assert.ok(mutated.includes('74.3%'), 'the note still prints 74.3% elsewhere, so a whole-file search would pass');
    return mutated;
  };
  const gone = missingAt(read);
  assert.deepEqual(gone.map((g) => [g.id, g.file]), [['I2 pool 20', 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md']]);
});

test('a changed price line in the split page fails the check for that page only', () => {
  const read = (rel) => (rel === 'docs/guides/pricing-and-example.md' ? readDoc(rel).replace('= ฿8.30', '= ฿8.31') : readDoc(rel));
  assert.deepEqual(missingAt(read).map((g) => [g.id, g.file]), [['section 5 price per pull', 'docs/guides/pricing-and-example.md']]);
});

test('a page that lost its claim line fails by name, never passes as nothing to check', () => {
  const read = (rel) => (rel === 'docs/reference/rules-and-formula.md' ? 'no table here' : readDoc(rel));
  const gone = missingAt(read);
  assert.equal(gone.length, 3);
  assert.ok(gone.every((g) => g.file === 'docs/reference/rules-and-formula.md' && g.why === 'claim line not found'));
});

test('--check exits 0 and prints a PASS summary against the shipped document', () => {
  const r = run('--check');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /figures: PASS \(7 figures at 14 claim lines\)/);
});

test('--check still runs when the script is reached through a linked folder', (t) => {
  // A junction (Windows) or a symlink spells the script's path a second way; a guard that compares the path as typed
  // would exit 0 there having checked nothing.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'figures-link-'));
  const link = path.join(tmp, 'scripts-link');
  try {
    try { fs.symlinkSync(HERE, link, 'junction'); } catch (e) { t.skip(`this machine cannot make a directory link (${e.code})`); return; }
    const r = spawnSync(process.execPath, [path.join(link, 'figures.mjs'), '--check'], { encoding: 'utf8', timeout: 120000 });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /figures: PASS \(7 figures at 14 claim lines\)/);
  } finally {
    // The link only, never what it points to: rmdir removes a junction, unlink a symlink.
    try { fs.rmdirSync(link); } catch { try { fs.unlinkSync(link); } catch { /* it was never made */ } }
    fs.rmdirSync(tmp);
  }
});

test('I2 refuses a setup that does not have exactly three bands', () => {
  assert.throws(() => i2(20, { ...I2_SETUP, bands: [1n, 2n, 3n, 4n] }), RangeError);
  assert.throws(() => i2(20, { ...I2_SETUP, bands: [1n, 2n] }), RangeError);
});

test('missingRows names a page that cannot be read, for every figure it carries', () => {
  const read = (rel) => { if (rel === 'docs/guides/pricing-and-example.md') throw Object.assign(new Error('gone'), { code: 'ENOENT' }); return readDoc(rel); };
  const gone = missingRows(printed(), read);
  assert.equal(gone.length, 4);
  assert.ok(gone.every((g) => g.file === 'docs/guides/pricing-and-example.md' && g.why === 'cannot be read (ENOENT)'));
});

test('a figure must be on every line that matches its claim site, not on one of them', () => {
  const rows = [{ id: 'x', value: '42%', site: (line) => line.startsWith('| **X**'), pages: ['page.md'] }];
  assert.deepEqual(missingRows(rows, () => '| **X** | 42% |\n'), []);
  assert.deepEqual(missingRows(rows, () => '| **X** | 42% |\n| **X** | 41% |\n'), [{ id: 'x', file: 'page.md', why: 'the claim line does not print 42%' }]);
});

test('an unknown flag is an error with the usage line on stderr', () => {
  const r = run('--chek');
  assert.equal(r.status, 64);
  assert.match(r.stderr, /unknown argument/);
  assert.match(r.stderr, /usage:/);
});

test('--help prints usage to stdout and exits 0', () => {
  const r = run('--help');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /usage: node scripts\/figures\.mjs/);
});

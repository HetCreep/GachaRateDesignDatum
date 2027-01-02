// Tests for scripts/figures.mjs: the calculated figures of GACHA-RATE-DESIGN-LOCK-PUBLIC.md.
// node:test and node:assert only. Run: node --test scripts/figures.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { i2, i9, i10, i13, pityDeadEnd, price, comparison, printed, missingAt, missingRows, I2_SETUP, I13_SETUP, PRICE_SETUP, COMPARISON_SETUP } from './figures.mjs';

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
  assert.equal(price({ points: [1, 2, 3, 10], monthlyWageBaht: 100, paidDays: 1 }).median, 2.5);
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
  assert.deepEqual(gone.map((g) => g.id), ['I2 pool 20', 'I2 pool 50', 'I9 pulls per pity fire', 'I10 rate jump', 'I13 shorter game']); // every figure that page carries
  assert.ok(gone.every((g) => g.file === 'docs/reference/rules-and-formula.md' && g.why === 'claim line not found'));
});

test('--check exits 0 and prints a PASS summary against the shipped document', () => {
  const r = run('--check');
  assert.match(r.stdout, /^section 5 old points that reproduce: 6 of 9 /m); // the article quotes this line
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /figures: PASS \(21 figures at 42 claim lines\)/);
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
    assert.match(r.stdout, /figures: PASS \(21 figures at 42 claim lines\)/);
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
  assert.equal(gone.length, 15); // section 5's five figures, the comparison set's six and the four counts of points that reproduce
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

// ---- the incident figures (I10, I13, section 7): bases taken from the project the rule was written in ----------

test('I13: shards keyed by rarity over a rarity-blind ladder end the rarest character first and shorten the game 5.4 times', () => {
  const r = i13();
  assert.deepEqual(r.flat.map((x) => x.toFixed(1)), ['424.1', '219.2', '78.3']);
  assert.deepEqual(r.keyed.map((x) => x.toFixed(1)), ['42.4', '43.8', '78.3']);
  assert.equal(r.monotoneFlat, true);
  assert.equal(r.monotoneKeyed, false);
  assert.equal(r.shorterBy.toFixed(1), '5.4');
});

test('I13: the same shard count in every band changes no order, so the factor is 1', () => {
  const r = i13({ ...I13_SETUP, keyedShards: I13_SETUP.flatShards });
  assert.equal(r.monotoneKeyed, true);
  assert.equal(r.shorterBy, 1);
});

test('I13 refuses a shard list that does not have one entry per band', () => {
  assert.throws(() => i13({ ...I13_SETUP, keyedShards: [10, 5] }), RangeError);
});

test('I10: 0.625% to 5.000% is a jump of 8 times', () => {
  assert.equal(i10().times, 8);
  assert.equal(i10({ beforePercent: 1.25, afterPercent: 5 }).times, 4);
  assert.throws(() => i10({ beforePercent: 0, afterPercent: 5 }), RangeError);
});

test('section 7: with P = 30 a pool with no member at the pity rarity succeeds 29 pulls before the forced draw', () => {
  assert.equal(pityDeadEnd().pullsBeforeForcedDraw, 29);
  assert.equal(pityDeadEnd({ P: 90 }).pullsBeforeForcedDraw, 89);
  assert.throws(() => pityDeadEnd({ P: 0 }), RangeError);
});

test('the three incident figures are rows of printed(), each on its own claim line', () => {
  const rows = printed().filter((r) => /^(I10|I13|section 7)/.test(r.id));
  assert.deepEqual(rows.map((r) => r.value), [' 8 เท่า', ' 5.4 เท่า', ' 29 pull']); // each with the space that stands before it on its claim line
  assert.deepEqual(missingRows(rows, readDoc), []);
});

test('a changed I13 cell fails the check for the table row', () => {
  const read = (page) => readDoc(page).replace('เกมสั้นลง 5.4 เท่า', 'เกมสั้นลง 6.4 เท่า');
  const missing = missingAt(read).map((m) => m.id);
  assert.ok(missing.includes('I13 shorter game'), JSON.stringify(missing));
  assert.ok(!missing.includes('I10 rate jump'), JSON.stringify(missing));
});

test('a changed pull count in section 7 fails the check in the page that changed', () => {
  const read = (page) => (page.startsWith('docs/') ? readDoc(page).replace('29 pull', '30 pull') : readDoc(page));
  const missing = missingAt(read).filter((m) => m.id.startsWith('section 7'));
  assert.deepEqual(missing.map((m) => m.file), ['docs/explanation/departure.md']);
});

test('an incident figure that gains a leading digit fails the check (18 for 8, 15.4 for 5.4, 129 for 29)', () => {
  const swaps = [['กระโดด 8 เท่า', 'กระโดด 18 เท่า', 'I10 rate jump'], ['เกมสั้นลง 5.4 เท่า', 'เกมสั้นลง 15.4 เท่า', 'I13 shorter game'], ['สำเร็จ 29 pull', 'สำเร็จ 129 pull', 'section 7 pulls before the forced draw']];
  for (const [from, to, id] of swaps) {
    const missing = missingAt((page) => readDoc(page).replace(from, to)).map((m) => m.id);
    assert.ok(missing.includes(id), `${to}: ${JSON.stringify(missing)}`);
  }
});

test('section 5 comparison set: six old points reproduce, median 1.29, mean 1.75, daily wage 728.88, price 9.40', () => {
  const c = comparison();
  assert.equal(c.reproduced, 6);
  assert.deepEqual(c.rows.filter((r) => !r.reproduces).map((r) => r.label), ['Korea, Blue Archive (mean)', 'Korea, Blue Archive (median)', 'Japan, FGO smallest']);
  assert.deepEqual(c.rows.map((r) => r.now), [1.29, 0.96, 1.01, 1.09, 1.29, 1.35, 1.54, 3.23, 4.03]);
  // the price of one pull at each point, in its own currency; the two Blue Archive prices (mean and median of the seven packs) differ only here
  assert.deepEqual(c.rows.map((r) => r.pricePerPull.toFixed(2)), ['2730.69', '178.57', '2.47', '2.68', '2727.27', '3.32', '288.00', '16.00', '20.00']);
  assert.equal(c.median.toFixed(2), '1.29');
  assert.equal(c.mean.toFixed(2), '1.75');
  assert.equal(`${c.min.toFixed(2)}-${c.max.toFixed(2)}`, '0.96-4.03');
  assert.equal(c.dailyWage.toFixed(2), '728.88');
  assert.equal(c.pricePerPull.toFixed(2), '9.40');
});

test('section 5 comparison set: the old points it is read against are section 5\'s own nine, in order', () => {
  assert.deepEqual(COMPARISON_SETUP.points.map((p) => p[1]), PRICE_SETUP.points);
});

test('section 5 comparison set: a point one hundredth off still reproduces, two hundredths off does not', () => {
  const at = (old) => comparison({ ...COMPARISON_SETUP, points: [['x', old, 'JP', (0.0098 * 398000) / 21.75]] }).rows[0];
  assert.equal(at(0.98).then, 0.98);
  assert.equal(at(0.99).reproduces, true);
  assert.equal(at(1.0).reproduces, false);
});

test('section 5 comparison set: a point whose country has no wage is refused by name', () => {
  assert.throws(() => comparison({ ...COMPARISON_SETUP, points: [['x', 1, 'TH', 1]] }), /no wage for TH/);
});

test('every checked value carries the character before it, so a figure that gains a leading digit fails its check', () => {
  const rows = printed().filter((r) => r.pages.length);
  assert.equal(rows.length, 21);
  for (const r of rows) {
    assert.match(r.value, /^[ ฿*]/, `${r.id} has no left boundary: ${JSON.stringify(r.value)}`);
    const grown = r.value[0] + '1' + r.value.slice(1); // " 8 เท่า" becomes " 18 เท่า", "฿8.30" becomes "฿18.30"
    const read = (page) => readDoc(page).split(/\r?\n/).map((l) => (r.site(l) ? l.replace(r.value, grown) : l)).join('\n');
    assert.ok(missingAt(read).some((m) => m.id === r.id), `${r.id}: ${JSON.stringify(grown)} was read as the figure`);
  }
});

test('the comparison set\'s lines are not read as section 5\'s own claim lines, nor the other way round', () => {
  const ids = (from, to) => missingAt((page) => readDoc(page).replace(from, to)).map((m) => m.id);
  assert.deepEqual([...new Set(ids('= ฿728.88/วัน', '= ฿728.89/วัน'))], ['section 5 comparison daily wage']);
  assert.deepEqual([...new Set(ids('= ฿721.84/วัน', '= ฿721.85/วัน'))], ['section 5 daily wage']);
});

test('a range end or one of the nine comparison points that changes on its page fails the check, by name', () => {
  const ids = (from, to) => [...new Set(missingAt((page) => readDoc(page).replace(from, to)).map((m) => m.id))];
  assert.deepEqual(ids('ช่วง 0.94-4.20%', 'ช่วง 0.94-4.21%'), ['section 5 range']);
  assert.deepEqual(ids('ช่วง 0.96-4.03%', 'ช่วง 0.95-4.03%'), ['section 5 comparison range']);
  assert.deepEqual(ids('1.54, 3.23 และ 4.03', '1.54, 3.32 และ 4.03'), ['section 5 comparison points']);
});

test('every printed figure is checked: none is printed without a page', () => {
  assert.deepEqual(printed().filter((r) => !r.pages.length).map((r) => r.id), []);
});

test('the count of old points that reproduce is held at the four places that print it in digits, on both pages', () => {
  const ids = (from, to) => missingAt((page) => readDoc(page).replace(from, to)).map((m) => m.id);
  const twice = (id) => [id, id];
  assert.deepEqual(ids('reproduce: 6 of 9', 'reproduce: 7 of 9'), twice('section 5 old points that reproduce'));
  assert.deepEqual(ids('6 จาก 9 จุด', '7 จาก 9 จุด'), twice('section 5 old points that reproduce, in the note'));
  assert.deepEqual(ids('**6 จุดคำนวณซ้ำได้', '**7 จุดคำนวณซ้ำได้'), twice('section 5 points that reproduce, the list'));
  assert.deepEqual(ids('ตรงภายใน 0.01**', 'ตรงภายใน 0.02**'), twice('section 5 points that reproduce, the list'));
  assert.deepEqual(ids('**3 จุดคำนวณซ้ำไม่ได้', '**2 จุดคำนวณซ้ำไม่ได้'), twice('section 5 points that do not reproduce, the list'));
});

test('every checked value ends at its last digit, so a figure that gains a digit or a decimal fails its check', () => {
  for (const r of printed().filter((x) => x.pages.length)) {
    for (const tail of ['0', '.5', ',5']) {
      const text = r.mark ?? r.value;
      const end = text.search(/\d(?=\D*$)/) + 1; // the place after its last digit
      const grown = text.slice(0, end) + tail + text.slice(end); // " 103,520" becomes " 103,5200"
      const read = (page) => readDoc(page).split(/\r?\n/).map((l) => (r.site(l) ? l.replace(text, grown) : l)).join('\n');
      assert.ok(missingAt(read).some((m) => m.id === r.id), `${r.id}: ${JSON.stringify(grown)} was read as the figure`);
    }
  }
});

test('--check exits 1 and names the figure when a page of a real tree prints another number', () => {
  // The script and its pages copied into an empty folder, one figure changed there: the command itself is asked, not the function under it.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'figures-red-'));
  const pages = [...new Set(printed().flatMap((r) => r.pages))];
  try {
    for (const rel of ['scripts/figures.mjs', ...pages]) {
      fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true });
      fs.writeFileSync(path.join(tmp, rel), readDoc(rel).replace('= ฿8.30\n', '= ฿8.31\n').replace('= ฿8.30\r\n', '= ฿8.31\r\n'));
    }
    const r = spawnSync(process.execPath, [path.join(tmp, 'scripts', 'figures.mjs'), '--check'], { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL section 5 price per pull in docs\/guides\/pricing-and-example\.md/);
    assert.match(r.stdout, /figures: 2 FAIL of 42 claim lines/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true }); // the folder this test made
  }
});

test('a checked figure that changes places with any other number on its claim line turns the check red', () => {
  const number = /\d[\d,]*(?:\.\d+)?/g;
  let asked = 0;
  for (const r of printed().filter((x) => x.pages.length)) {
    for (const page of r.pages) {
      const lines = readDoc(page).split(/\r?\n/);
      lines.forEach((line, i) => {
        if (!r.site(line)) return;
        const text = r.mark ?? r.value;
        const at = line.indexOf(text) + text.lastIndexOf(r.value.match(number).at(-1)); // the figure itself, inside its mark
        const all = [...line.matchAll(number)];
        const own = all.find((m) => m.index <= at && at < m.index + m[0].length);
        for (const other of all) {
          if (other[0] === own[0]) continue;
          const [a, b] = own.index < other.index ? [own, other] : [other, own];
          const swapped = line.slice(0, a.index) + b[0] + line.slice(a.index + a[0].length, b.index) + a[0] + line.slice(b.index + b[0].length);
          const read = (p) => (p === page ? lines.with(i, swapped).join('\n') : readDoc(p));
          assert.ok(missingAt(read).some((m) => m.file === page), `${r.id}: ${own[0]} and ${other[0]} changed places unseen on ${page}`);
          asked++;
        }
      });
    }
  }
  assert.ok(asked > 40, String(asked));
});

test('the lines of I2 and I13 name the inputs they are worked from', () => {
  const how = (id) => printed().find((r) => r.id === id).how;
  for (const id of ['I2 pool 20', 'I2 pool 50']) assert.match(how(id), /bands 0\.05 \/ 0\.25 \/ 0\.70, equal weights, 7 decimals/);
  assert.match(how('I13 shorter game'), /flat order 424\.1 \/ 219\.2 \/ 78\.3, .*bands 0\.05 \/ 0\.25 \/ 0\.70, members 1 \/ 2 \/ 2, P = 30, 27 shards/);
});

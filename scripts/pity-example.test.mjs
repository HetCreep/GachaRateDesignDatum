// Tests for scripts/pity-example.mjs: the pity figures of section 6 of GACHA-RATE-DESIGN-LOCK-PUBLIC.md.
// node:test and node:assert only. Run: node --test scripts/pity-example.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chain, simulate, zScore, printed, pullsToFull, PITY_SETUP, LADDER_SETUP } from './pity-example.mjs';
import { missingRows } from './figures.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.join(HERE, 'pity-example.mjs');
const run = (entry, ...args) => spawnSync(process.execPath, [entry, ...args], { encoding: 'utf8', timeout: 120000 });
const readDoc = (rel) => fs.readFileSync(path.join(HERE, '..', rel), 'utf8');
const pct = (x, d) => (x * 100).toFixed(d);

// The locked example is walked once; every test below reads this one result.
const C = chain();
const ROWS = printed(PITY_SETUP, C);

test('the legendary level: a cycle of 29.25 pulls, and 3.61% of cycles reach the forced pull', () => {
  assert.equal(C.cycle.toFixed(2), '29.25');
  assert.equal(pct(C.reachLegendary, 2), '3.61');
});

test('the epic floor: 30.72% of epic-level cycles reach the forced pull, inside the 0.30 to 0.60 band of I18', () => {
  assert.equal(pct(C.reachEpic, 2), '30.72');
  assert.equal(pct(C.epicWithoutFloor, 4), '8.8557'); // where the floor starts from, not the base 8.8666
  assert.ok(C.reachEpic >= 0.3 && C.reachEpic <= 0.6);
});

test('counting as if only an epic drop reset the epic counter gives the older 43.36%', () => {
  assert.equal(pct(C.reachEpicIfOnlyEpicReset, 2), '43.36');
  assert.ok(C.reachEpicIfOnlyEpicReset > C.reachEpic);
});

test('delivered rates: legendary 3.4193, epic 13.3910, rare 22.5638, common 60.6258 percent', () => {
  assert.deepEqual(
    ['legendary', 'epic', 'rare', 'common'].map((r) => pct(C.delivered[r], 4)),
    ['3.4193', '13.3910', '22.5638', '60.6258'],
  );
});

test('the delivered rates sum to 1 exactly, and the legendary rate is one drop per cycle', () => {
  assert.equal(C.deliveredSumsToOne, true);
  assert.ok(Math.abs(C.delivered.legendary * C.cycle - 1) < 1e-12);
});

test('with the epic floor out of reach, the cycle is the closed form (1 - (1 - q)^P) / q and epic drops at its base rate on every pull but a forced legendary', () => {
  const r = chain({ ...PITY_SETUP, pityLegendary: 20, pityEpic: 25 });
  const q = 0.033;
  assert.ok(Math.abs(r.cycle - (1 - (1 - q) ** 20) / q) < 1e-9, String(r.cycle));
  assert.equal(r.reachEpic, 0);
  assert.ok(Math.abs(r.delivered.epic - r.epicWithoutFloor) < 1e-9, 'the closed form without a floor is the walk with the floor out of reach');
  // every pull but a forced legendary is free, so epic drops at B[epic] on those
  assert.ok(Math.abs(r.delivered.epic - 0.0886663 * (1 - r.reachLegendary / r.cycle)) < 1e-9, String(r.delivered.epic));
});

test('a legendary threshold of 1 forces every pull: a cycle of one pull and nothing but legendary', () => {
  const r = chain({ ...PITY_SETUP, pityLegendary: 1 });
  assert.equal(r.cycle, 1);
  assert.deepEqual(r.delivered, { legendary: 1, epic: 0, rare: 0, common: 0 });
});

test('a setup whose base rates do not sum to the unit, whose legendary rate is 1, or whose threshold is not a positive integer, is refused', () => {
  assert.throws(() => chain({ ...PITY_SETUP, base: { ...PITY_SETUP.base, common: 6401001n } }), RangeError);
  assert.throws(() => chain({ ...PITY_SETUP, base: { legendary: 330000n, epic: 886663n, rare: 2382337n } }), RangeError);
  // the message, not the type: BigInt's own division by zero is a RangeError too
  assert.throws(() => chain({ ...PITY_SETUP, base: { legendary: 10000000n, epic: 0n, rare: 0n, common: 0n } }), /must be below 1/);
  assert.throws(() => chain({ ...PITY_SETUP, pityEpic: 0 }), RangeError);
  assert.throws(() => chain({ ...PITY_SETUP, pityLegendary: 2.5 }), RangeError);
  assert.throws(() => simulate({ pulls: 0, seed: 1 }), RangeError);
});

test('the seeded simulation lands within four standard errors of every exact delivered rate', () => {
  const s = simulate({ pulls: 2000000, seed: 20261003 });
  for (const r of ['legendary', 'epic', 'rare', 'common']) {
    const z = zScore(s.share[r], C.delivered[r], s.pulls);
    assert.ok(Math.abs(z) < 4, `${r}: z = ${z}`);
  }
});

test('the simulation is the same run for the same seed, and a different run for another', () => {
  const a = simulate({ pulls: 200000, seed: 7 });
  assert.deepEqual(simulate({ pulls: 200000, seed: 7 }), a);
  assert.notDeepEqual(simulate({ pulls: 200000, seed: 8 }).share, a.share);
});

test('every figure sits on its own claim line in both pages that carry section 6', () => {
  assert.deepEqual(missingRows(ROWS, readDoc), []);
});

test('a changed delivered cell in the core document fails for that figure and that page only', () => {
  const read = (rel) => {
    const text = readDoc(rel);
    if (rel !== 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md') return text;
    assert.ok(text.includes('13.3910 %'), 'the delivered table carries 13.3910 % before the mutation');
    return text.replace('13.3910 %', '13.3900 %');
  };
  assert.deepEqual(missingRows(ROWS, read).map((g) => [g.id, g.file]), [['delivered epic', 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md']]);
});

test('a changed reach on the pity line of the split page fails for that page only', () => {
  const read = (rel) => (rel === 'docs/guides/pricing-and-example.md' ? readDoc(rel).replace('reach = 30.72%', 'reach = 43.36%') : readDoc(rel));
  assert.deepEqual(missingRows(ROWS, read).map((g) => [g.id, g.file]), [['epic floor reach', 'docs/guides/pricing-and-example.md']]);
});

test('a changed figure in the sentence under the table fails although the table still prints it', () => {
  const read = (rel) => {
    const text = readDoc(rel);
    if (rel !== 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md') return text;
    assert.ok(text.includes('เป็น 13.3910% '), 'the sentence carries 13.3910% before the mutation');
    return text.replace('เป็น 13.3910% ', 'เป็น 13.3900% ');
  };
  assert.deepEqual(missingRows(ROWS, read).map((g) => [g.id, g.file]), [['delivered epic, repeated in the sentence under the table', 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md']]);
});

test('a changed threshold in the document fails the setup row, so the script and the page cannot drift apart', () => {
  const read = (rel) => (rel === 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md' ? readDoc(rel).replace('P[legendary] = 100 ', 'P[legendary] = 90  ') : readDoc(rel));
  assert.deepEqual(missingRows(ROWS, read).map((g) => [g.id, g.file]), [['setup P[legendary]', 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md']]);
});

test('--check exits 0 and prints a PASS summary against the shipped document', () => {
  const r = run(ENTRY, '--check');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /SUM\(delivered\) = 1 exactly/);
  assert.match(r.stdout, /pity-example: PASS \(25 figures at 50 claim lines\)/);
});

test('--check still runs when the script is reached through a linked folder', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pity-link-'));
  const link = path.join(tmp, 'scripts-link');
  try {
    try { fs.symlinkSync(HERE, link, 'junction'); } catch (e) { t.skip(`this machine cannot make a directory link (${e.code})`); return; }
    const r = run(path.join(link, 'pity-example.mjs'), '--check');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /pity-example: PASS \(25 figures at 50 claim lines\)/);
  } finally {
    // The link only, never what it points to: rmdir removes a junction, unlink a symlink.
    try { fs.rmdirSync(link); } catch { try { fs.unlinkSync(link); } catch { /* it was never made */ } }
    fs.rmdirSync(tmp);
  }
});

test('--check fails by name, with a summary, when the script that reads the claim lines is not beside it', () => {
  // A copy of this script alone in an empty folder: scripts/figures.mjs cannot be loaded from there.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pity-alone-'));
  const alone = path.join(tmp, 'pity-example.mjs');
  try {
    fs.copyFileSync(ENTRY, alone);
    const r = run(alone, '--check');
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL claim lines: scripts\/figures\.mjs, which reads them, could not be loaded \(ERR_MODULE_NOT_FOUND\)/);
    assert.match(r.stdout, /pity-example: 1 FAIL, no claim line was read/);
    assert.doesNotMatch(r.stdout + r.stderr, /\n\s+at /, 'no stack frame');
  } finally {
    fs.rmSync(alone, { force: true });
    fs.rmdirSync(tmp);
  }
});

test('an unknown flag is an error with the usage line on stderr', () => {
  const r = run(ENTRY, '--chek');
  assert.equal(r.status, 64);
  assert.match(r.stderr, /unknown argument/);
  assert.match(r.stderr, /usage:/);
});

test('--help prints usage to stdout and exits 0', () => {
  const r = run(ENTRY, '--help');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /usage: node scripts\/pity-example\.mjs/);
});

test('--check exits 1 and names the figure when a page of a real tree prints another number', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pity-red-'));
  const pages = [...new Set(ROWS.flatMap((r) => r.pages))];
  try {
    for (const rel of ['scripts/figures.mjs', 'scripts/pity-example.mjs', ...pages]) {
      fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true });
      fs.writeFileSync(path.join(tmp, rel), rel.endsWith('.md') ? readDoc(rel).replace('13.3910 %', '13.3900 %') : readDoc(rel));
    }
    const r = run(path.join(tmp, 'scripts', 'pity-example.mjs'), '--check');
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL delivered epic in docs\/guides\/pricing-and-example\.md/);
    assert.match(r.stdout, /pity-example: 2 FAIL of 50 claim lines/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true }); // the folder this test made
  }
});

test('the z score is the distance in binomial standard errors: 0.75 against 0.5 over 16 pulls is 2', () => {
  assert.equal(zScore(0.75, 0.5, 16), 2);
});

test('a checked figure that changes places with any other number on its claim line turns the check red', () => {
  const number = /\d[\d,]*(?:\.\d+)?/g;
  let asked = 0;
  for (const r of ROWS) {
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
          assert.ok(missingRows(ROWS, read).some((m) => m.file === page), `${r.id}: ${own[0]} and ${other[0]} changed places unseen on ${page}`);
          asked++;
        }
      });
    }
  }
  assert.ok(asked > 40, String(asked));
});

test('the command prints each figure once, without the words the check reads around it', () => {
  const r = run(ENTRY);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^delivered epic: 13\.3910 %  \(/m);
  assert.match(r.stdout, /^setup base epic: 8\.8666 %  \(/m);
});

test('pulls to a full character at the delivered rate: 351, 134 and 53; the base rate gives the older 364, 203 and 50', () => {
  const round = (o) => Object.values(o).map((x) => x.toFixed(0));
  assert.deepEqual(round(pullsToFull(C).pulls), ['351', '134', '53']);
  assert.deepEqual(round(pullsToFull({ ...C, delivered: C.base }).pulls), ['364', '203', '50']);
});

test("the first draft's 909 pulls, worked at the base rate, are 877 at the delivered one", () => {
  assert.equal(pullsToFull(C).firstDraft.toFixed(0), '877');
});

test('a ladder with no duplicates, or a band with no member, is refused', () => {
  assert.throws(() => pullsToFull(C, { ...LADDER_SETUP, duplicates: 0 }), RangeError);
  assert.throws(() => pullsToFull(C, { ...LADDER_SETUP, members: { ...LADDER_SETUP.members, epic: 0 } }), RangeError);
});

test('a pull count put back to the base rate, or a changed pool size, fails the check in either page', () => {
  for (const page of ['GACHA-RATE-DESIGN-LOCK-PUBLIC.md', 'docs/guides/pricing-and-example.md']) {
    for (const [right, wrong] of [['2 ตัว   351 pull', '2 ตัว   364 pull'], ['3 ตัว   134 pull', '3 ตัว   203 pull'], ['2 ตัว    53 pull', '2 ตัว    50 pull'], ['3 ตัว   134 pull', '4 ตัว   134 pull'], [' 877 pull (', ' 909 pull (']]) {
      assert.equal(readDoc(page).split(right).length, 2, `${page} prints "${right}" once`);
      const missing = missingRows(ROWS, (p) => (p === page ? readDoc(p).replace(right, wrong) : readDoc(p)));
      assert.equal(missing.length, 1, `${page}: ${right} -> ${wrong}`);
      assert.equal(missing[0].file, page);
    }
  }
});

test('the base rates at seven decimals, as the chain is walked with them, are held on both pages', () => {
  const rows = printed();
  for (const [right, wrong] of [['0.0330000    3.3000 %', '0.0330001    3.3000 %'], ['0.0886663    8.8666 %', '0.0886660    8.8666 %'], ['0.2382337   23.8234 %', '0.2382340   23.8234 %'], ['0.6401000   64.0100 %', '0.6401000   64.0101 %']]) {
    for (const page of ['GACHA-RATE-DESIGN-LOCK-PUBLIC.md', 'docs/guides/pricing-and-example.md']) {
      assert.equal(readDoc(page).split(right).length, 2, `${page} prints "${right}" once`);
      const missing = missingRows(rows, (p) => (p === page ? readDoc(p).replace(right, wrong) : readDoc(p)));
      assert.equal(missing.length, 1, `${page}: ${right} -> ${wrong}`);
      assert.match(missing[0].id, /seven decimals/);
    }
  }
});

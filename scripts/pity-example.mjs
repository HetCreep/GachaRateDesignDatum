#!/usr/bin/env node
// Re-derives the pity figures of section 6 of GACHA-RATE-DESIGN-LOCK-PUBLIC.md (the locked example), so a reader can
// check them instead of trusting them: the reach of each pity level, the mean legendary cycle and the delivered rate
// of every band when both pity levels run, and the pulls to a full character that follow from them. Zero dependencies: node builtins only. The chain is walked in exact
// arithmetic (BigInt rationals); a seeded simulation is the second witness.
//
// Usage: node scripts/pity-example.mjs              prints every figure with the setup it was computed from
//        node scripts/pity-example.mjs --check      also reads the document and its split page and fails (exit 1) if a
//                                                   figure is not on its own claim line in either of them
//        node scripts/pity-example.mjs --simulate   also runs the seeded simulation and prints it beside the exact values
//        node scripts/pity-example.mjs --help
// Report a problem: this repository's issues (see CONTRIBUTING.md).
//
// What it covers: section 6's base block of four rates at seven decimals, its pity block, its base-and-delivered table and the sentence under the table, which repeats
// two of those figures and adds what epic delivers without its floor; and the star ladder's pulls to a full character, with
// the first draft's count as section 2's formula gives it. What it does NOT cover: how the four base rates and the two
// thresholds were chosen (section 6 says how), the first draft's 909 itself, the 6 duplicates
// as section 6 prints them, the "1.5 to 1.8 times" beside the 877, the price lines and the shard tables of section 6.
// The figures of sections 3 and 5 are scripts/figures.mjs's.
//
// The rules the chain implements (the document's sections 1 and 2):
//   counter c[r] per pity level r = pulls since the last drop of a rarity at or above r
//   a pull is forced at level r* = the highest level with c[r*] + 1 >= P[r*]   (none: a free pull)
//   free pull:           every rarity at its base rate B[r]
//   forced at r*:        rarities above r* keep B[r]; r* takes 1 - SUM(B[r'] above r*); below r*: 0
//   after a drop of r':  c[r] = 0 for every level at or below r', else c[r] + 1
// A legendary drop resets every counter, so the process renews at each legendary: D[r] = E[drops of r per cycle] /
// E[cycle length], and D[legendary] = 1 / E[cycle length]. One cycle is walked exactly, state (pulls so far, c[epic]).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DOC = 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md';
const BANDS = ['legendary', 'epic', 'rare', 'common'];

// Setup: section 6's four base rates as integers over `unit` (rho = 7 decimals), and its two pity thresholds.
export const PITY_SETUP = Object.freeze({
  unit: 10000000n,
  base: Object.freeze({ legendary: 330000n, epic: 886663n, rare: 2382337n, common: 6401000n }),
  pityLegendary: 100,
  pityEpic: 10,
});

// Setup: section 6's star ladder. Every band needs `duplicates` copies after the first; `members` is how many characters
// share each band in the example. `firstDraft` is the first draft's count, worked at the base rate by the source project.
export const LADDER_SETUP = Object.freeze({
  duplicates: 6,
  members: Object.freeze({ legendary: 2, epic: 3, rare: 2 }),
  firstDraft: 909,
});

// Section 2: pulls_to_terminal(i) = shards to the last star / (S x D_char(i)). Shards over S is the duplicates, and with
// equal weights D_char(i) = D[r] / members. D is the DELIVERED rate; the base rate gives the older 364, 203 and 50.
export function pullsToFull(c, { duplicates, members, firstDraft } = LADDER_SETUP) {
  for (const n of [duplicates, ...Object.values(members)]) if (!Number.isInteger(n) || n < 1) throw new RangeError('duplicates and members must be integers of at least 1');
  const pulls = Object.fromEntries(Object.entries(members).map(([r, n]) => [r, (duplicates * n) / c.delivered[r]]));
  return { pulls, firstDraft: (firstDraft * c.base.legendary) / c.delivered.legendary };
}

// ---- exact rationals: [numerator, denominator], always reduced ---------------------------------------------------
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const R = (n, d = 1n) => { const g = gcd(n < 0n ? -n : n, d) || 1n; return [n / g, d / g]; };
const add = (a, b) => R(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const sub = (a, b) => R(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const mul = (a, b) => R(a[0] * b[0], a[1] * b[1]);
const div = (a, b) => R(a[0] * b[1], a[1] * b[0]);
const DIGITS = 10n ** 60n;
const num = (a) => Number((a[0] * DIGITS) / a[1]) / 1e60; // a float of a rational whose parts are far past 2^53
const ZERO = R(0n);
const ONE = R(1n);

function checked(setup) {
  const { unit, base, pityLegendary, pityEpic } = setup;
  if (BANDS.some((r) => typeof base[r] !== 'bigint' || base[r] < 0n)) throw new RangeError('base must hold a non-negative BigInt for legendary, epic, rare and common');
  if (BANDS.reduce((s, r) => s + base[r], 0n) !== unit) throw new RangeError('the four base rates must sum to the unit exactly');
  if (base.legendary >= unit) throw new RangeError('the legendary base rate must be below 1 (I4)');
  for (const p of [pityLegendary, pityEpic]) if (!Number.isInteger(p) || p < 1) throw new RangeError('a pity threshold must be an integer of at least 1');
  return Object.fromEntries(BANDS.map((r) => [r, R(base[r], unit)]));
}

// ---- the exact walk of one legendary cycle ---------------------------------------------------------------------------
export function chain(setup = PITY_SETUP) {
  const B = checked(setup);
  const { pityLegendary: PL, pityEpic: PE } = setup;
  const q = B.legendary;
  const below = add(B.rare, B.common);
  // dist: c[epic] -> probability mass at the current pull index n (= c[legendary])
  let dist = new Map([[0, ONE]]);
  let len = ZERO, free = ZERO, forcedEpic = ZERO, epic = ZERO, reachL = ZERO;
  for (let n = 0; n < PL && dist.size; n++) {
    const next = new Map();
    const put = (e, p) => next.set(e, next.has(e) ? add(next.get(e), p) : p);
    for (const [e, p] of dist) {
      len = add(len, p); // this pull happens with mass p
      if (n + 1 >= PL) { reachL = add(reachL, p); continue; } // forced legendary: the cycle ends
      if (e + 1 >= PE) { // forced at epic: legendary keeps q, epic takes 1 - q
        forcedEpic = add(forcedEpic, p);
        epic = add(epic, mul(p, sub(ONE, q)));
        put(0, mul(p, sub(ONE, q)));
        continue;
      }
      free = add(free, p);
      epic = add(epic, mul(p, B.epic));
      put(0, mul(p, B.epic));
      put(e + 1, mul(p, below));
    }
    dist = next;
  }
  const D = { legendary: div(ONE, len), epic: div(epic, len), rare: div(mul(B.rare, free), len), common: div(mul(B.common, free), len) };
  const sum = BANDS.reduce((s, r) => add(s, D[r]), ZERO);
  // The share of epic-level cycles that reach their forced pull. An epic-level cycle starts at a legendary cycle's start
  // and after every epic drop, so a legendary cycle holds E[epic drops] + 1 of them; each reaches its forced pull at most once.
  const reachEpic = div(forcedEpic, add(epic, ONE));
  // The figure the document printed before its version 1.2.0: (1 - B[epic])^(P[epic] - 1), which counts the epic floor
  // as if only an epic drop reset the epic counter. A legendary resets it too, so the exact reach above is lower.
  let closed = ONE;
  for (let i = 0; i < PE - 1; i++) closed = mul(closed, sub(ONE, B.epic));
  return {
    cycle: num(len),
    reachLegendary: num(reachL),
    reachEpic: num(reachEpic),
    reachEpicIfOnlyEpicReset: num(closed),
    // What epic delivers with the legendary pity alone: section 2's form for a design with no lower level.
    epicWithoutFloor: num(div(mul(B.epic, sub(ONE, D.legendary)), sub(ONE, q))),
    base: Object.fromEntries(BANDS.map((r) => [r, num(B[r])])),
    delivered: Object.fromEntries(BANDS.map((r) => [r, num(D[r])])),
    deliveredSumsToOne: sum[0] === sum[1],
  };
}

// ---- the second witness: a seeded simulation of the same rules ------------------------------------------------------
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SIM_DEFAULT = Object.freeze({ pulls: 20000000, seed: 20261003 });

export function simulate({ pulls, seed } = SIM_DEFAULT, setup = PITY_SETUP) {
  if (!Number.isInteger(pulls) || pulls < 1) throw new RangeError('pulls must be an integer of at least 1');
  const B = checked(setup);
  const b = Object.fromEntries(BANDS.map((r) => [r, num(B[r])]));
  const { pityLegendary: PL, pityEpic: PE } = setup;
  const rnd = mulberry32(seed);
  const count = { legendary: 0, epic: 0, rare: 0, common: 0 };
  let cL = 0, cE = 0;
  for (let i = 0; i < pulls; i++) {
    const u = rnd();
    let r;
    if (cL + 1 >= PL) r = 'legendary';
    else if (cE + 1 >= PE) r = u < b.legendary ? 'legendary' : 'epic';
    else r = u < b.legendary ? 'legendary' : u < b.legendary + b.epic ? 'epic' : u < b.legendary + b.epic + b.rare ? 'rare' : 'common';
    count[r]++;
    if (r === 'legendary') { cL = 0; cE = 0; } else if (r === 'epic') { cL++; cE = 0; } else { cL++; cE++; }
  }
  return { pulls, seed, share: Object.fromEntries(BANDS.map((r) => [r, count[r] / pulls])) };
}

// How far the simulated share of a band sits from its exact delivered rate, in BINOMIAL standard errors: the yardstick of
// independent pulls. Pity ties one pull to the next, so this is a reference distance and not a calibrated standard error.
export const zScore = (share, exact, pulls) => (share - exact) / Math.sqrt((exact * (1 - exact)) / pulls);

// ---- the figures as the document prints them -------------------------------------------------------------------
// Each figure is checked on its CLAIM LINE, in both pages that carry section 6 (see scripts/figures.mjs for why a
// search of the whole file is not a check).
const PAGES = [DOC, 'docs/guides/pricing-and-example.md'];
const rowPityLegendary = (line) => line.startsWith('P[legendary]');
const rowPityEpic = (line) => line.startsWith('P[epic]');
const rowDelivered = (band) => (line) => line.startsWith(band) && /^[a-z]+\s+\d+\.\d+ %\s+\d+\.\d+ %/.test(line);
const rowBase = (band) => (line) => line.startsWith(band) && /^[a-z]+\s+0\.\d{7}\s/.test(line); // the first table, seven decimals
const lineOldReach = (line) => line.includes('v1.2.0') && line.includes('reach');
// The sentence under the table prints what epic delivers without its floor and with it (its first line) and the epic reach (the line that also holds the older figure).
const lineEpicLift = (line) => line.startsWith('floor pity ของ epic');
const rowPulls = (band) => (line) => line.startsWith(band) && /^[a-z]+\s+\d+ ตัว\s+\d+ pull/.test(line);
const lineFirstDraft = (line) => line.includes('÷') && line.includes('FGO NP5');
const pct = (x, digits) => (x * 100).toFixed(digits);

export function printed(setup = PITY_SETUP, c = chain(setup)) {
  const rows = [
    { id: 'setup P[legendary]', value: `= ${setup.pityLegendary} `, how: 'the threshold the chain was walked with', site: rowPityLegendary },
    { id: 'legendary pity reach', value: `reach = ${pct(c.reachLegendary, 2)}%`, how: 'the share of legendary cycles that reach the forced pull, exact', site: rowPityLegendary },
    { id: 'legendary cycle length', value: `E[cycle] = ${c.cycle.toFixed(2)} pull`, how: 'the mean number of pulls between two legendary drops, exact', site: rowPityLegendary },
    { id: 'setup P[epic]', value: `= ${setup.pityEpic} `, how: 'the threshold the chain was walked with', site: rowPityEpic },
    { id: 'epic floor reach', value: `reach = ${pct(c.reachEpic, 2)}%`, how: 'forced-epic pulls per epic-level cycle, exact', site: rowPityEpic },
    { id: 'epic floor reach as printed before v1.2.0', value: `${pct(c.reachEpicIfOnlyEpicReset, 2)}%`, mark: `เป็น ${pct(c.reachEpicIfOnlyEpicReset, 2)}%`, how: `(1 - B[epic])^${setup.pityEpic - 1}: as if only an epic drop reset the epic counter`, site: lineOldReach },
  ];
  rows.push({ id: 'epic floor reach, repeated in the sentence under the table', value: ` ${pct(c.reachEpic, 2)}% `, how: 'the same exact reach', site: lineOldReach });
  rows.push({ id: 'delivered epic without its floor, in the sentence under the table', value: ` ${pct(c.epicWithoutFloor, 4)}% `, mark: `จาก ${pct(c.epicWithoutFloor, 4)}% `, how: 'the legendary pity alone, exact', site: lineEpicLift });
  rows.push({ id: 'delivered epic, repeated in the sentence under the table', value: ` ${pct(c.delivered.epic, 4)}% `, mark: `เป็น ${pct(c.delivered.epic, 4)}% `, how: 'the same delivered rate', site: lineEpicLift });
  for (const band of BANDS) {
    rows.push({ id: `setup base ${band}, seven decimals`, value: ` ${c.base[band].toFixed(7)} `, mark: `${band.padEnd(12)}${c.base[band].toFixed(7)}${pct(c.base[band], 4).padStart(10)} %`, how: 'the base rate the chain was walked with', site: rowBase(band) });
    rows.push({ id: `setup base ${band}`, value: ` ${pct(c.base[band], 4)} %`, mark: `${band} ${' '.repeat(9 - band.length)}${pct(c.base[band], 4).padStart(10)} %`, how: 'the same base rate as the second table prints it, four decimals', site: rowDelivered(band) });
    rows.push({ id: `delivered ${band}`, value: ` ${pct(c.delivered[band], 4)} %`, mark: `%${pct(c.delivered[band], 4).padStart(11)} %`, how: 'E[drops per cycle] / E[cycle length], exact', site: rowDelivered(band) });
  }
  const full = pullsToFull(c);
  for (const [band, n] of Object.entries(LADDER_SETUP.members)) {
    const row = `${band.padEnd(12)}${n} ตัว${full.pulls[band].toFixed(0).padStart(6)} pull`;
    rows.push({ id: `pulls to a full ${band}`, value: row, how: `${LADDER_SETUP.duplicates} duplicates x ${n} members / the delivered rate`, site: rowPulls(band) });
  }
  rows.push({ id: "the first draft's count by section 2's formula", value: ` ${full.firstDraft.toFixed(0)} pull `, mark: ` ${full.firstDraft.toFixed(0)} pull (${LADDER_SETUP.firstDraft} × ${pct(c.base.legendary, 4)} ÷ ${pct(c.delivered.legendary, 4)}) `, how: 'its base-rate count x base / delivered', site: lineFirstDraft });
  return rows.map((r) => ({ ...r, pages: PAGES }));
}

async function main(argv) {
  const known = new Set(['--check', '--simulate', '--help', '-h']);
  const bad = argv.find((x) => !known.has(x));
  if (bad) {
    console.error(`unknown argument ${JSON.stringify(bad)}\nusage: node scripts/pity-example.mjs [--check] [--simulate] [--help]`);
    return 64;
  }
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log('usage: node scripts/pity-example.mjs [--check] [--simulate]\nRe-derives the pity figures of section 6 of ' + DOC + ' (the locked example).\n--check also fails if a figure\'s claim line, in the core document or its split page, no longer prints it.\n--simulate also runs the seeded simulation (' + SIM_DEFAULT.pulls.toLocaleString('en-US') + ' pulls) as a second witness.\nReport a problem: this repository\'s issues (CONTRIBUTING.md).');
    return 0;
  }
  const c = chain();
  const rows = printed(PITY_SETUP, c);
  for (const r of rows) console.log(`${r.id}: ${r.value.trim()}  (${r.how})`);
  console.log(`SUM(delivered) = ${c.deliveredSumsToOne ? '1 exactly' : 'NOT 1'}`);
  let failed = c.deliveredSumsToOne ? 0 : 1;
  if (argv.includes('--simulate')) {
    const s = simulate();
    console.log(`simulation: mulberry32 seed ${s.seed}, ${s.pulls.toLocaleString('en-US')} pulls`);
    for (const band of BANDS) console.log(`  ${band.padEnd(9)} ${pct(s.share[band], 4)} %   exact ${pct(c.delivered[band], 4)} %   z = ${zScore(s.share[band], c.delivered[band], s.pulls).toFixed(2)}`);
  }
  if (!argv.includes('--check')) return failed;
  const here = path.dirname(fileURLToPath(import.meta.url));
  let missingRows;
  try {
    ({ missingRows } = await import(pathToFileURL(path.join(here, 'figures.mjs')).href));
    if (typeof missingRows !== 'function') throw Object.assign(new Error('no missingRows export'), { code: 'ERR_NO_EXPORT' });
  } catch (e) {
    console.log(`FAIL claim lines: scripts/figures.mjs, which reads them, could not be loaded (${e && e.code ? e.code : 'error'})`);
    console.log('pity-example: 1 FAIL, no claim line was read');
    return 1;
  }
  const missing = missingRows(rows, (page) => fs.readFileSync(path.join(here, '..', page), 'utf8'));
  for (const m of missing) console.log(`FAIL ${m.id} in ${m.file}: ${m.why}`);
  failed += missing.length;
  const sites = rows.reduce((n, r) => n + r.pages.length, 0);
  console.log(failed ? `pity-example: ${failed} FAIL of ${sites} claim lines` : `pity-example: PASS (${rows.length} figures at ${sites} claim lines)`);
  return failed ? 1 : 0;
}

// ENTRY GUARD (the article template's text, scripts/release-notes.mjs): entry only, never on import.
// Both sides go through realpath.native: a junction, a symlinked folder or a Windows 8.3 name spells one file two ways, and a guard that compares the path as typed
// is false there and the script exits 0 having done nothing. If a side cannot be resolved the guard falls back to file identity and then to the plain paths, so a missing argv path is not this file:
// a guard that answered "the entry" there would run the script on import.
const fileIdentity = (p) => { try { const s = fs.statSync(p, { bigint: true }); return s.ino === 0n ? null : `${s.dev}:${s.ino}`; } catch { return null; } };
const isEntry = () => {
  const self = fileURLToPath(import.meta.url);
  try { return fs.realpathSync.native(self) === fs.realpathSync.native(process.argv[1]); } catch {
    const a = fileIdentity(self); const b = fileIdentity(process.argv[1]);
    return a !== null && b !== null ? a === b : path.resolve(self) === path.resolve(process.argv[1]);
  }
};
// END ENTRY GUARD
if (process.argv[1] && isEntry()) main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (e) => { console.error(`pity-example: ${e && e.message ? e.message : e}`); process.exitCode = 1; });

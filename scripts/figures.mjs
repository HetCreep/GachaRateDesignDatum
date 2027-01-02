#!/usr/bin/env node
// Re-derives the figures of GACHA-RATE-DESIGN-LOCK-PUBLIC.md that come from a calculation, so a reader can check
// them instead of trusting them. Zero dependencies: node builtins only. Exact arithmetic (BigInt) for I2, where a
// rounding rule decides the answer; the other figures are ordinary floating point, rounded as the document prints them.
//
// Usage: node scripts/figures.mjs            prints every figure with the setup it was computed from
//        node scripts/figures.mjs --check    also reads the document and the split pages that carry a figure, and
//                                            fails (exit 1) if a figure is not on its own claim line in any of them
//        node scripts/figures.mjs --help
// Report a problem: this repository's issues (see CONTRIBUTING.md).
//
// What it covers: I2's two percentages, I9's pull count, the incident figures of I10 and I13 and section 7's pull
// count (from the bases the source project recorded), and the arithmetic of section 5 (the mean and median of the
// nine listed points, the daily wage and the price per pull, and the comparison set of 2026-12-01 from its listed
// prices and wages). What it does NOT cover: I5c's "20 times" (no base was
// recorded), the nine points themselves and
// the wage inputs, which are measurements from outside sources. Section 6's pity figures are scripts/pity-example.mjs's.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOC = 'GACHA-RATE-DESIGN-LOCK-PUBLIC.md';

// ---- I2: a fixed tolerance on SUM(rate) does not scale with the pool size --------------------------------------
// Setup (the case the rule was written from): three bands with base rates 0.05 / 0.25 / 0.70, every member of a
// band weighted equally, rho = 7 decimals, so rate(i) = round(B[r] / N_r, 7); the old check was
// |SUM(rate) - 1| <= 1e-7. A "mix" is one way to split a pool of N members over the three bands with at least one
// member in each. The figure is the share of mixes whose rounded rates break the old check.
export const I2_SETUP = Object.freeze({ bands: [500000n, 2500000n, 7000000n], unit: 10000000n, toleranceUnits: 1n });

const roundDiv = (a, b) => (2n * a + b) / (2n * b); // round half up, exact for positive integers

export function i2(poolSize, setup = I2_SETUP) {
  if (setup.bands.length !== 3) throw new RangeError('this count is written for exactly three bands');
  if (!Number.isInteger(poolSize) || poolSize < 3) throw new RangeError('poolSize must be an integer of at least one member per band');
  let dead = 0;
  let mixes = 0;
  for (let a = 1; a <= poolSize - 2; a++) {
    for (let b = 1; a + b <= poolSize - 1; b++) {
      const counts = [BigInt(a), BigInt(b), BigInt(poolSize - a - b)];
      const sum = counts.reduce((s, n, k) => s + n * roundDiv(setup.bands[k], n), 0n);
      const off = sum > setup.unit ? sum - setup.unit : setup.unit - sum;
      mixes++;
      if (off > setup.toleranceUnits) dead++;
    }
  }
  return { poolSize, dead, mixes, percent: (100 * dead) / mixes };
}

// ---- I9: a top band that is too common makes the pity ceiling unreachable ---------------------------------------
// Formulas of section 2: reach = (1 - q)^(P - 1), E[cycle] = (1 - (1 - q)^P) / q. The pity fires once per
// 1 / reach cycles, so the average number of pulls between two firings is E[cycle] / reach.
// Setup: q = B[top] = 0.30, P[top] = 30.
export const I9_SETUP = Object.freeze({ q: 0.3, P: 30 });

export function i9({ q, P } = I9_SETUP) {
  const reach = (1 - q) ** (P - 1);
  const cycle = (1 - (1 - q) ** P) / q;
  return { q, P, reach, cycle, pullsPerPityFire: cycle / reach };
}

// ---- the incident figures: I10, I13 and section 7's pull count ---------------------------------------------------
// These come from the project the rule was written in. Each base below is that project's own value, stated so the
// figure recomputes; the article's evidence note under the invariant table names the same values. I5c's "20 times"
// has no recorded base and is not here.
//
// I13: pulls_to_terminal(i) = shards to the last star / (shards per duplicate x delivered rate of i) (section 2).
// Setup: bands 0.05 / 0.25 / 0.70 with 1 / 2 / 2 members, rarest first, a pity at P = 30 on the top band, 27 shards
// to the last star in every band (a rarity-blind ladder). Shards per duplicate: 1 in every band (what shipped) against
// 10 / 5 / 1 keyed by rarity (the proposal the invariant stopped). The game lasts as long as its slowest character.
export const I13_SETUP = Object.freeze({
  bands: Object.freeze([Object.freeze({ base: 0.05, members: 1 }), Object.freeze({ base: 0.25, members: 2 }), Object.freeze({ base: 0.7, members: 2 })]),
  P: 30,
  shardsToTerminal: 27,
  flatShards: Object.freeze([1, 1, 1]),
  keyedShards: Object.freeze([10, 5, 1]),
});

export function i13(setup = I13_SETUP) {
  const { bands, P, shardsToTerminal, flatShards, keyedShards } = setup;
  for (const s of [flatShards, keyedShards]) {
    if (s.length !== bands.length) throw new RangeError('one shard count per band');
  }
  const q = bands[0].base;
  const deliveredTop = q / (1 - (1 - q) ** P); // 1 / E[cycle]
  const perMember = bands.map((b, k) => (k === 0 ? deliveredTop : (b.base * (1 - deliveredTop)) / (1 - q)) / b.members);
  const pulls = (shards) => perMember.map((d, k) => shardsToTerminal / (shards[k] * d));
  const monotone = (xs) => xs.every((x, k) => k === 0 || xs[k - 1] >= x); // rarer never ends before commoner
  const flat = pulls(flatShards);
  const keyed = pulls(keyedShards);
  return { flat, keyed, monotoneFlat: monotone(flat), monotoneKeyed: monotone(keyed), shorterBy: Math.max(...flat) / Math.max(...keyed) };
}

// I10: the per-character rate before and after the featured character was pulled out under the old u = 0 fallback,
// as that project recorded them. The pool and the featured share behind 0.625% were not recorded, so only the two
// rates are inputs here.
export const I10_SETUP = Object.freeze({ beforePercent: 0.625, afterPercent: 5 });

export function i10({ beforePercent, afterPercent } = I10_SETUP) {
  if (!(beforePercent > 0) || !(afterPercent > 0)) throw new RangeError('both rates must be positive');
  return { beforePercent, afterPercent, times: afterPercent / beforePercent };
}

// Section 7: the pity fires on the pull that follows P - 1 misses in a row (section 2), so a pool with no member at
// the pity rarity succeeds P - 1 pulls and fails on every pull after. Setup: P = 30, that project's threshold.
export const PITY_DEAD_END_SETUP = Object.freeze({ P: 30 });

export function pityDeadEnd({ P } = PITY_DEAD_END_SETUP) {
  if (!Number.isInteger(P) || P < 1) throw new RangeError('P must be a positive integer');
  return { P, pullsBeforeForcedDraw: P - 1 };
}

// ---- section 5: the arithmetic over the nine listed points -------------------------------------------------------
// The nine percentages are the document's own measurements (inputs here, not re-derived). The mean, the median,
// the daily wage and the price per pull follow from them and from the wage line by arithmetic alone.
export const PRICE_SETUP = Object.freeze({
  points: [0.94, 0.98, 1.0, 1.08, 1.15, 1.32, 1.48, 3.36, 4.2],
  monthlyWageBaht: 15700,
  paidDays: 21.75,
});

const stats = (xs) => {
  const sorted = [...xs].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return { mean: sorted.reduce((s, x) => s + x, 0) / sorted.length, median: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2, min: sorted[0], max: sorted[sorted.length - 1] };
};

export function price({ points, monthlyWageBaht, paidDays } = PRICE_SETUP) {
  const s = stats(points);
  const dailyWage = monthlyWageBaht / paidDays;
  return { ...s, dailyWage, pricePerPull: (s.median / 100) * dailyWage };
}

// ---- section 5: the comparison set of 2026-12-01 ------------------------------------------------------------------
// The nine points collected again from public sources read on 2026-12-01; the note under the price block names the
// sources. Inputs: the price of one pull at each point (local currency) and each country's average wage, as the
// source project recorded it ("then") and as read on that day ("now"). A daily wage is the monthly wage / 21.75 paid
// days (a yearly wage / 12 first, a weekly wage x 52 / 12 first): the source project did not record its conversion,
// and this one gives six of its nine points back. A point reproduces when the price now over the wage then,
// rounded to two decimals as the article prints it, lands within `tolerance` of the old point. The United States wage is a median (the source's own choice); the others are means.
const perPull = (price, units, unitsPerPull) => price / (units / unitsPerPull);
const BLUE_ARCHIVE_TIERS = [[1500, 60], [4400, 179], [9900, 420], [15000, 660], [29000, 1350], [49000, 2300], [99000, 4800]].map(([won, pyroxene]) => perPull(won, pyroxene, 120));
export const COMPARISON_SETUP = Object.freeze({
  paidDays: 21.75,
  tolerance: 0.01,
  monthlyWageThen: Object.freeze({ JP: 398000, KR: 4247765, US: (1250 * 52) / 12, CN: 124110 / 12 }),
  monthlyWageNow: Object.freeze({ JP: 4870000 / 12, KR: 4610000, US: (1232 * 52) / 12, CN: 129441 / 12 }),
  monthlyWageBahtNow: 15853.1,
  // label, the old point (PRICE_SETUP.points, same order), the country whose wage divides it, the price of one pull now
  points: Object.freeze([
    Object.freeze(['Korea, Blue Archive (mean)', 0.94, 'KR', stats(BLUE_ARCHIVE_TIERS).mean]), // seven regular packs, 120 per pull
    Object.freeze(['Japan, FGO best', 0.98, 'JP', perPull(10000, 168, 3)]), // 10,000 yen = 168 Saint Quartz, 3 per summon
    Object.freeze(['United States, Genshin', 1.0, 'US', perPull(99.99, 6480, 160)]), // $99.99 = 6,480, bonus not counted
    Object.freeze(['United States, FEH best', 1.08, 'US', perPull(74.99, 140, 5)]), // $74.99 = 140 orbs, 5 per summon
    Object.freeze(['Korea, Blue Archive (median)', 1.15, 'KR', stats(BLUE_ARCHIVE_TIERS).median]),
    Object.freeze(['United States, FEH smallest', 1.32, 'US', perPull(1.99, 3, 5)]), // $1.99 = 3 orbs
    Object.freeze(['Japan, FGO smallest', 1.48, 'JP', perPull(480, 5, 3)]), // 480 yen = 4 + 1 Saint Quartz
    Object.freeze(['China, Genshin and HSR', 3.36, 'CN', perPull(6, 60, 160)]), // 6 yuan = 60, 160 per pull
    Object.freeze(['China, Arknights', 4.2, 'CN', perPull(6, 180, 600)]), // 6 yuan = 180 Orundum, 600 per headhunt
  ]),
});

export function comparison(setup = COMPARISON_SETUP) {
  const percent = (pricePerPull, monthlyWage) => Number(((100 * pricePerPull * setup.paidDays) / monthlyWage).toFixed(2)); // as printed, two decimals
  const rows = setup.points.map(([label, old, country, pricePerPull]) => {
    if (!(setup.monthlyWageThen[country] > 0) || !(setup.monthlyWageNow[country] > 0)) throw new RangeError(`no wage for ${country}`);
    const then = percent(pricePerPull, setup.monthlyWageThen[country]);
    return { label, old, pricePerPull, then, now: percent(pricePerPull, setup.monthlyWageNow[country]), reproduces: Math.abs(then - old) <= setup.tolerance + 1e-9 };
  });
  const s = stats(rows.map((r) => r.now));
  const dailyWage = setup.monthlyWageBahtNow / setup.paidDays;
  return { rows, reproduced: rows.filter((r) => r.reproduces).length, ...s, dailyWage, pricePerPull: (s.median / 100) * dailyWage };
}

// ---- the figures as the document prints them -------------------------------------------------------------------
// Each figure is checked on its CLAIM LINE, in every page that carries it: the invariant table's own row, the
// line of the price block. A search of the whole file would be satisfied by any other sentence that repeats the
// figure (the evidence notes do), and the claim itself could then change unseen.
const RULES_PAGES = [DOC, 'docs/reference/rules-and-formula.md'];
const PRICE_PAGES = [DOC, 'docs/guides/pricing-and-example.md'];
const rowI2 = (line) => line.startsWith('| **I2**');
const rowI9 = (line) => line.startsWith('| **I9**');
const rowI10 = (line) => line.startsWith('| **I10**');
const rowI13 = (line) => line.startsWith('| **I13**');
const DEPARTURE_PAGES = [DOC, 'docs/explanation/departure.md'];
const lineNoPityMember = (line) => line.includes('pool ที่ไม่มีสมาชิกที่ pity rarity');
// Every value carries the character that stands before it on its claim line (a space, the baht sign, or the star of bold text), so a figure
// that gains a leading digit ("18 เท่า" for "8 เท่า", "฿18.30" for "฿8.30") is not read as the figure
// (scripts/pity-example.mjs writes its values the same way). Where another number on the claim line could stand in
// a figure's place, the row also has a `mark`: the figure with the words around it. The check then reads the mark; the value is what is printed here, without that first character.
const times = (x) => ` ${Number.isInteger(x) ? x : x.toFixed(1)} เท่า`; // "times", as the table prints it
const lineMeanMedian = (line) => /^ค่าเฉลี่ย \d/.test(line);
const lineDailyWage = (line) => line.startsWith('ค่าแรงเฉลี่ยทั้งประเทศ ฿');
const linePrice = (line) => line.startsWith('ราคาต่อ pull =');
// The comparison set's lines carry its name, so they are never read as the claim lines above.
const lineCmpMeanMedian = (line) => /^ชุดเทียบ.*ค่าเฉลี่ย \d/.test(line);
const lineCmpPoints = (line) => line.startsWith('เก้าจุดของชุดเทียบ');
// The four places that print in digits how many of the old points reproduce (the same lines and section 5's caution also say it in words).
const lineCmpScript = (line) => line.startsWith('สคริปต์ `scripts/figures.mjs` คำนวณชุดเทียบใหม่');
const lineCmpNote = (line) => line.startsWith('เก้าจุดและ ฿');
const lineCmpYes = (line) => /^\*\*\d+ จุดคำนวณซ้ำได้/.test(line);
const lineCmpNo = (line) => /^\*\*\d+ จุดคำนวณซ้ำไม่ได้/.test(line);
const range = (s) => ` ${s.min.toFixed(2)}-${s.max.toFixed(2)}%`;
const thaiList = (xs) => ` ${xs.slice(0, -1).join(', ')} และ ${xs[xs.length - 1]}`; // "a, b and c", as the note prints it
const lineCmpDailyWage = (line) => line.startsWith('ค่าแรงเฉลี่ยทั้งประเทศ (ชุดเทียบ) ฿');
const lineCmpPrice = (line) => line.startsWith('ราคาต่อ pull (ชุดเทียบ) =');

export function printed() {
  const a = i2(20);
  const b = i2(50);
  const n = i9();
  const p = price();
  const j = i10();
  const g = i13();
  const d = pityDeadEnd();
  const c = comparison();
  const bandsOf = (xs) => xs.map((x) => x.toFixed(2)).join(' / ');
  const i2Setup = `bands ${bandsOf(I2_SETUP.bands.map((b) => Number(b) / Number(I2_SETUP.unit)))}, equal weights, ${String(I2_SETUP.unit).length - 1} decimals`;
  const i13Setup = `bands ${bandsOf(I13_SETUP.bands.map((b) => b.base))}, members ${I13_SETUP.bands.map((b) => b.members).join(' / ')}, P = ${I13_SETUP.P}, ${I13_SETUP.shardsToTerminal} shards`;
  const check = `|SUM - 1| <= ${Number(I2_SETUP.toleranceUnits) / Number(I2_SETUP.unit)}`; // 1e-7, from the setup
  return [
    { id: 'I2 pool 20', value: ` ${a.percent.toFixed(1)}%`, mark: ` pool 20 ตัวพัง ${a.percent.toFixed(1)}%`, how: `${a.dead} of ${a.mixes} mixes break ${check}; ${i2Setup}`, site: rowI2, pages: RULES_PAGES },
    { id: 'I2 pool 50', value: ` ${b.percent.toFixed(1)}%`, mark: ` pool 50 ตัวพัง ${b.percent.toFixed(1)}%`, how: `${b.dead} of ${b.mixes} mixes break ${check}; ${i2Setup}`, site: rowI2, pages: RULES_PAGES },
    { id: 'I9 pulls per pity fire', value: ` ${Math.round(n.pullsPerPityFire).toLocaleString('en-US')}`, how: `q = ${n.q}, P = ${n.P}: E[cycle] ${n.cycle.toFixed(4)} / reach ${n.reach.toExponential(4)}`, site: rowI9, pages: RULES_PAGES },
    { id: 'I10 rate jump', value: times(j.times), how: `${j.beforePercent.toFixed(3)}% to ${j.afterPercent.toFixed(3)}%, the two rates the source project recorded`, site: rowI10, pages: RULES_PAGES },
    { id: 'I13 shorter game', value: times(g.shorterBy), how: `slowest character ${Math.max(...g.flat).toFixed(1)} pulls at shards ${I13_SETUP.flatShards.join('/')}, ${Math.max(...g.keyed).toFixed(1)} at ${I13_SETUP.keyedShards.join('/')} (flat order ${g.flat.map((x) => x.toFixed(1)).join(' / ')}, keyed order ${g.keyed.map((x) => x.toFixed(1)).join(' / ')}); ${i13Setup}`, site: rowI13, pages: RULES_PAGES },
    { id: 'section 7 pulls before the forced draw', value: ` ${d.pullsBeforeForcedDraw} pull`, how: `P - 1 at P = ${d.P}`, site: lineNoPityMember, pages: DEPARTURE_PAGES },
    { id: 'section 5 mean', value: ` ${p.mean.toFixed(2)}%`, how: 'mean of the nine listed points', site: lineMeanMedian, pages: PRICE_PAGES },
    { id: 'section 5 median', value: ` ${p.median.toFixed(2)}%`, mark: ` มัธยฐาน ${p.median.toFixed(2)}%`, how: 'median of the nine listed points', site: lineMeanMedian, pages: PRICE_PAGES },
    { id: 'section 5 range', value: range(p), how: 'least and greatest of the nine listed points', site: lineMeanMedian, pages: PRICE_PAGES },
    { id: 'section 5 daily wage', value: `฿${p.dailyWage.toFixed(2)}`, mark: ` = ฿${p.dailyWage.toFixed(2)}/วัน`, how: `${PRICE_SETUP.monthlyWageBaht.toLocaleString('en-US')} / ${PRICE_SETUP.paidDays}`, site: lineDailyWage, pages: PRICE_PAGES },
    { id: 'section 5 price per pull', value: `฿${p.pricePerPull.toFixed(2)}`, mark: ` ${p.median.toFixed(2)}% × ฿${p.dailyWage.toFixed(2)} = ฿${p.pricePerPull.toFixed(2)}`, how: 'median x daily wage', site: linePrice, pages: PRICE_PAGES },
    { id: 'section 5 old points that reproduce', value: ` ${c.reproduced} of ${c.rows.length}`, mark: `section 5 old points that reproduce: ${c.reproduced} of ${c.rows.length}`, how: `at the wages the source used, within ${COMPARISON_SETUP.tolerance}; not reproduced: ${c.rows.filter((r) => !r.reproduces).map((r) => `${r.label} ${r.old.toFixed(2)} against ${r.then.toFixed(2)}`).join(', ')}`, site: lineCmpScript, pages: PRICE_PAGES },
    { id: 'section 5 old points that reproduce, in the note', value: ` ${c.reproduced} จาก ${c.rows.length} จุด`, how: 'the same count', site: lineCmpNote, pages: PRICE_PAGES },
    { id: 'section 5 points that reproduce, the list', value: `*${c.reproduced} จุด`, mark: `*${c.reproduced} จุดคำนวณซ้ำได้ตรงภายใน ${COMPARISON_SETUP.tolerance}`, how: 'the same count, with the tolerance', site: lineCmpYes, pages: PRICE_PAGES },
    { id: 'section 5 points that do not reproduce, the list', value: `*${c.rows.length - c.reproduced} จุด`, mark: `*${c.rows.length - c.reproduced} จุดคำนวณซ้ำไม่ได้`, how: 'the rest of the nine', site: lineCmpNo, pages: PRICE_PAGES },
    { id: 'section 5 comparison mean', value: ` ${c.mean.toFixed(2)}%`, mark: ` ค่าเฉลี่ย ${c.mean.toFixed(2)}%`, how: `mean of ${c.rows.map((r) => r.now.toFixed(2)).join(' ')}`, site: lineCmpMeanMedian, pages: PRICE_PAGES },
    { id: 'section 5 comparison median', value: ` ${c.median.toFixed(2)}%`, mark: ` มัธยฐาน ${c.median.toFixed(2)}%`, how: 'median of the same nine', site: lineCmpMeanMedian, pages: PRICE_PAGES },
    { id: 'section 5 comparison range', value: range(c), how: 'least and greatest of the same nine', site: lineCmpMeanMedian, pages: PRICE_PAGES },
    { id: 'section 5 comparison points', value: thaiList(c.rows.map((r) => r.now.toFixed(2))), how: 'the nine, in the order of the listed points', site: lineCmpPoints, pages: PRICE_PAGES },
    { id: 'section 5 comparison daily wage', value: `฿${c.dailyWage.toFixed(2)}`, mark: ` = ฿${c.dailyWage.toFixed(2)}/วัน`, how: `${COMPARISON_SETUP.monthlyWageBahtNow.toLocaleString('en-US', { minimumFractionDigits: 2 })} / ${COMPARISON_SETUP.paidDays}`, site: lineCmpDailyWage, pages: PRICE_PAGES },
    { id: 'section 5 comparison price per pull', value: `฿${c.pricePerPull.toFixed(2)}`, mark: ` ${c.median.toFixed(2)}% × ฿${c.dailyWage.toFixed(2)} = ฿${c.pricePerPull.toFixed(2)}`, how: 'median x daily wage', site: lineCmpPrice, pages: PRICE_PAGES },
  ];
}

// True when the line prints the value and the number in it ends there: " 103,520" is not read in " 103,5200" or " 103,520.5".
const printsWhole = (line, value) => {
  for (let at = line.indexOf(value); at >= 0; at = line.indexOf(value, at + 1)) {
    if (!/\d$/.test(value) || !/^(?:\d|[.,]\d)/.test(line.slice(at + value.length))) return true;
  }
  return false;
};

// Every figure of `rows` whose claim line is missing from a page, or does not print the figure. A row is
// { id, value, mark?, site(line), pages }; the line must print the mark where the row has one, the value otherwise. `read(relativePath)` returns the page's text and may throw; a page that cannot be
// read fails every figure it carries, by name. scripts/pity-example.mjs checks its own rows through this function.
export function missingRows(rows, read) {
  const texts = new Map();
  const linesOf = (page) => {
    if (!texts.has(page)) {
      try {
        texts.set(page, String(read(page)).split(/\r?\n/));
      } catch (e) {
        texts.set(page, e && e.code ? e.code : 'error');
      }
    }
    return texts.get(page);
  };
  const out = [];
  for (const r of rows) {
    for (const page of r.pages) {
      const lines = linesOf(page);
      if (typeof lines === 'string') { out.push({ id: r.id, file: page, why: `cannot be read (${lines})` }); continue; }
      const claim = lines.filter(r.site);
      if (!claim.length) out.push({ id: r.id, file: page, why: 'claim line not found' });
      else if (!claim.every((l) => printsWhole(l, r.mark ?? r.value))) out.push({ id: r.id, file: page, why: `the claim line does not print ${r.mark ?? r.value}` });
    }
  }
  return out;
}

// This script's own figures, checked.
export const missingAt = (read) => missingRows(printed(), read);

function main(argv) {
  const known = new Set(['--check', '--help', '-h']);
  const bad = argv.find((x) => !known.has(x));
  if (bad) {
    console.error(`unknown argument ${JSON.stringify(bad)}\nusage: node scripts/figures.mjs [--check] [--help]`);
    return 64;
  }
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log('usage: node scripts/figures.mjs [--check]\nRe-derives the calculated figures of ' + DOC + '.\n--check also fails if a figure\'s claim line, in the core document or a split page that carries it, no longer prints it.\nReport a problem: this repository\'s issues (CONTRIBUTING.md).');
    return 0;
  }
  const rows = printed();
  for (const r of rows) console.log(`${r.id}: ${r.value.replace(/^[ *]/, '')}  (${r.how})`);
  if (!argv.includes('--check')) return 0;
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const missing = missingAt((page) => fs.readFileSync(path.join(root, page), 'utf8'));
  for (const m of missing) console.log(`FAIL ${m.id} in ${m.file}: ${m.why}`);
  const sites = rows.reduce((n, r) => n + r.pages.length, 0);
  const checked = rows.filter((r) => r.pages.length).length; // a row with no page is printed, not checked
  console.log(missing.length ? `figures: ${missing.length} FAIL of ${sites} claim lines` : `figures: PASS (${checked} figures at ${sites} claim lines)`);
  return missing.length ? 1 : 0;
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
if (process.argv[1] && isEntry()) process.exitCode = main(process.argv.slice(2));

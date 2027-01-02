# Changelog

All notable changes to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` are documented here. Format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/). A released entry is immutable—never edited after
the fact; a correction gets a new entry. This is this changelog's own rule.

**This file is the canonical, type-classified history.** The changelog sections inside
`GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/README.md` are kept for readers of those single-file
surfaces (the core doc and the GitBook page render standalone) and are frozen as of the v1.1.2 entry
below—a future correction is recorded HERE first; the two in-document copies are not hand-updated
in parallel going forward. This is a relocation of where new entries land, not a removal of what
already exists in either surface.

Entry wording below is carried verbatim from the two source sections, unclassified prose regrouped
under Keep a Changelog's type headings — nothing was reworded. The one deliberate addition is the
**`(เฉพาะหน้า docs/)`** qualifier on two entries: the two source sections' histories differ by exactly
those two items (present on `docs/README.md` only), and merging them into one file without marking
which surface an entry applies to would state something false of the other surface.

## [Unreleased]

Put back a lost sentence and widen what the two checks hold

No rule and no figure of the article changes.

### Changed

- `node scripts/figures.mjs --check` now holds the count of old points that reproduce (6 of 9) at the four places that print it in digits, on both pages; before, it printed the count and compared it with no page. It holds 21 figures at 42 claim lines.
- `node scripts/pity-example.mjs --check` now holds the four base rates at seven decimals, as the chain is walked with them, on both pages; before, it held only the four-decimal ones of the delivered table. It holds 25 figures at 50 claim lines.
- What `node scripts/figures.mjs` prints beside I2 and I13 now names the bands, the members and the other inputs they are worked from.

### Fixed

- The split page on prices had lost one sentence of section 5: that the yearly check of the wages goes with the round of the compliance checklist in section 4. It is back, word for word from the long page.

## [3.0.1] - 2027-01-01

Correct the star ladder counts and the sentences around them

This version is PATCH (`GOVERNANCE.md`, How a version is sized): it corrects the article, and no BASE value and no invariant moves. If you used the pull counts 364, 203 or 50, or the 1.6 to 1.8 times of the first draft's 909, as a yardstick, use the new ones.

### Changed

- Section 6, star ladder: the counts of the example were 364, 203 and 50, worked from the base rate. By section 2's formula with the delivered rate, counted after the first copy, they are 351 (legendary, 2 characters), 134 (epic, 3) and 53 (rare, 2). The block now prints the character counts.
- `node scripts/pity-example.mjs --check` now also holds the three pull counts with their pool sizes and the 877, and has tests for them.

### Fixed

- Section 6: the first draft's 909 was worked from the base rate. By the formula it is 877 (909 × 3.3000 ÷ 3.4193), 1.5 to 1.8 times FGO NP5, not 1.6 to 1.8. The note on what is not printed now names the number of duplicates and `S`; before, it named the rates and `S`.
- Section 5: the sentence that China joins the same group at once (3.36-4.20%, not 12-16%) is replaced. With the mean wage, the distance between the lowest and the highest point falls from 8.6 times to 4.5 times; China goes from 12.70-15.88% to 3.36-4.20%, and its lowest point is still about 2.3 times the next country's highest.
- Section 6: `P = 80` had no source in the text. It comes from FGO's reach of 7.1% (`0.992^329`, a rate of 0.8% and a ceiling of 330). The text said that the reach at 100 is lower than every exemplar's; it now names the three games the source project compared: Genshin, HSR and FGO. The source project took FGO at the featured card's 0.8%, not the whole band's 1%, and recorded no reason.
- Section 5, caution: 1.15% is the Blue Archive (median) point, one of the three that cannot be worked again, and neither Blue Archive point can, so the sentence on one bad point does not cover it. Before, the text did not say so. 1.15% and ฿8.30 do not move.
- Section 5: the comparison set is worked from the prices and wages kept in the script, read from the sources above; before, the text said they were stated above.
- Section 6: a line under the delivered table says that each figure is rounded to four decimals, so the four add to 99.9999 and not 100.

## [3.0.0] - 2026-12-30

Set input bounds, round every shown rate, define how I13 counts

This version is MAJOR because a design that conformed to 2.0.4 may not conform to it (`GOVERNANCE.md`, How a version is sized). No BASE value of section 6 moves. If your design followed 2.0.4, check these six things:

1. **Bounds (section 2).** `K` is an integer of at least 2, `0 <= d < 1`, `c > 0`, and `P[r]` is an integer of at least 1, or infinity for a band with no pity. 2.0.4 gave no bound for `K`, `d` or `c`, and said of `P[r]` only that it counts whole pulls and that infinity means no pity. Check your own values against these.
2. **Shown rates (section 4, I5c).** Each shown per-character figure is `round(100*D_char(i), rho)`: rounded, not cut. If your table cuts its figures, or adjusts one so that the column adds up to 100%, change it. The rates drawn from still sum to exactly 1 (I2); the shown figures may not sum to 100%. You must still declare beside the table how the figures are rounded.
3. **Multi price (section 4, I17).** Compare your multi price with `ceil(K * c * (1 - d))` at the `d` you declare. A price that differs from it, dearer or cheaper, does not match what you declared. The formula itself is not new.
4. **Order of the grind (section 2, I13).** I13 compares the estimate `pulls_to_terminal`, counted after the first copy, and not the whole number of duplicates, which section 2 now prints beside it. The two may not give the same order, and 2.0.4 did not say which one counts. If you checked your design by counting duplicates, check it again. The estimate has no value where `D_char(i)` is 0, because the formula divides by it.
5. **The declaration about the rounding rest (section 7).** It is now two ceilings. The member that takes a band's rounding rest differs from its own ideal by at most `(N_r-1)/2` ULP, and from a member with the same ideal by at most `N_r/2` ULP. If you copied the declaration of 2.0.4, write it again.
6. **Your own tests (section 9).** The first check now moves rate between two bands, so that the sum stays 1, and asks only for the figures that depend on the moved values. The check with a pity of 1 now sets it on the top band and expects two things: the build stops at I9 when `tau_max < 1`, and the computed delivered rate of that band is 100% (I5b). If a test of yours follows the older text, change it.

What a reader of 2.0.4 could have relied on:

| Section | 2.0.4 said | 3.0.0 says | Does the conclusion stand? |
| --- | --- | --- | --- |
| 4 | Every line of the rules comes from measured behaviour, not from opinion. | The rules rest on measured behaviour, though not every one. | No. Some rules depart from the games on purpose, and section 7 names where. |
| 4 | Cut or force the sum to 100%: choose either way, and declare which. | This document's rules take only one way: the drawn rates sum to exactly 1, and each shown figure is rounded. | No. The choice is gone; the duty to declare stays. |
| 4 | A multi price that is not exactly `K × c` hides an undeclared discount. | A multi price that is not `ceil(K × c × (1 − d))` at the declared `d` does not match what was declared. | At `d = 0` with a whole-number `K × c`, the price asked for is the same. Where a discount is declared, or where `K × c` is not a whole number, no: a price that matches the formula hides nothing. |
| 4, short summary | Three of the four games with evidence missed the same thing: the shown figure and the drawn one were not the same row. | Two of the four missed when disclosing rates, each in its own way: Genshin dropped a word, and a Blue Archive tutorial kept an old rate. Arknights makes its table by hand, which is a risk; the article shows no error in it. | In part. It is fewer games and not one shared fault. The rule stays: a shown figure is computed from the row the server draws from. |
| 5 | Each of the nine points is divided by the country's mean wage. | The three points on a United States wage are divided by a median. | Yes. The nine points, their median of 1.15% and the ฿8.30 are unchanged, and the limits in section 5 of 2.0.4 already named that median. |
| 6 | The first draft's 909 pulls cost up to 3 times FGO NP5. | They cost 1.6 to 1.8 times as much. | Yes. The draft is still dearer than FGO NP5 (500 to 567 pulls), by less. |
| 7 | The last member differs from its siblings by up to `(N_r−1)/2` ULP, small but not zero. | That ceiling is the distance from its own ideal; from a sibling with the same ideal it is `N_r/2` ULP. | In part. The printed 0.018% stands as a ceiling, worked at `N_r = 50`, `rho = 7` and `B = 0.70` with equal weights. At those values the real distance is 0. |
| 9 | Change one value of `B`, and every per-character rate must move. | Move rate between two bands, and every figure that depends on the moved values must move. | In part. One changed value stops at I1 first, and a band that did not move keeps its per-character base rates. A figure that must be edited by hand is still a printed copy. |
| 9 | Set `P = 1`, and the build fails (I9, I5b). | The build stops at I9 when `tau_max < 1`. | Not for every design. With `tau_max` at 1, I9 lets the setup through. |

### Added

- The exemplar comparison figure, in the exemplar section and in its copy on the explanation page, has a dark version, shown to a reader whose system asks for a dark colour scheme. The light figure stays the default; every number, label and mark is the same.

### Changed

- The secret scanner, its gate, their tests and the git hooks are copied again from the article template. The tests now stand in eight files, and the CodeRabbit configuration names all of them.
- `node scripts/figures.mjs --check` now fails when a figure gains a digit or a decimal at its end, and both it and `node scripts/pity-example.mjs --check` fail when a figure they check changes places with another number on its line. No figure of the article changes.
- Four pointers and labels are corrected: the version line links to `CHANGELOG.md`, where the newest entry is; FGO's per-card figure carries its percent signs and says it is cut, not rounded; the reach of a lower pity level points to `scripts/pity-example.mjs`, where its chain is worked; and the reference page's note on I16 names the file whose head holds the notice. No rule and no figure changes.
- Five promises are narrower than in 2.0.4:
  - Sections 1 and 4: "a growing roster never changes the rate" now promises only the band rate. A character's own rate can change.
  - Section 1 and the short summary: "the number the player sees is the row the server draws from" now promises that the number is computed from that row. The screen prints `D_char`, which includes the effect of pity, so the two numbers need not be equal.
  - Section 2: where only the base rate is declared, "the declared number is always lower than the truth" now holds for the top band with a pity only. The other bands can give more or less than declared.
  - Section 8: 2.0.4 said that the banner can return nothing to a player who has everything. The text now says that a finished character drawn again still grants shards, and promises nothing about what those shards buy.
  - Sections 4 and 8: three sentences that spoke of every such game now speak only of games the article has data for. A floor pity is in four games, not "in every game with three bands or more"; unequal shards are in the three games whose tables are given; a sink for shards is in the five games named.
- Section 3: I18 now says that it applies where a floor pity exists; before, it did not say so.
- Section 3, the evidence note of I13: it now names two inputs it left out (`u = 0`, equal weights) and says both sets of pull counts are estimates counted after the first copy. The figures do not change.
- Section 5: the wage figure must be checked again at the start of every year, as the revalidate line already said; the formula line said "should update". The footer and the licence page now advise the reader to check the latest figure before use.
- Sections 1 and 9, a rule loosened: the search for a second source counts a live rate only. Made-up numbers in an example or a test fixture, not copied from the live rates, do not count.
- Section 6: a sentence says that the article does not print the rates and the `S` of the first draft, so its 909 pulls cannot be worked again from the article.
- `scripts/pity-example.mjs` has a new value, `epicWithoutFloor`: what epic delivers with the legendary pity alone. Its `--check` now looks for that figure in the sentence under the table, where it looked for the base rate before. Its test compares two ways of counting the value: the closed form, and the walk of the chain with the floor out of reach.
- `scripts/pity-example.mjs` refuses a setup whose legendary base rate is 1, which I4 does not allow. No figure of the article changes.

### Fixed

- Section 3. I3's failure said that pity is forced to choose from an empty band and errors for good; it now says that the empty band is still drawn on an ordinary pull and the pool's rates sum to 1 minus the `B[r]` of every empty band, and that the permanent error belongs to a design with a hand-declared pity target. I7's failure said that one `w = 0` divides by zero; it now says that one such member gets a rate of 0 (unless it is featured or takes the rounding rest), which fails I11 too, and that a band divides by zero when its weights sum to 0, as when all of them are 0. It also said that `w < 0` gives a negative rate; it now says that it may.
- Section 6. The floor pity lifts epic from 8.8557%, what epic delivers with the legendary pity alone, where the text started from the base rate, 8.8666%. The swing of `S[legendary]` is 14.6 times, not 14. Six duplicates was called the only value that divides evenly; every multiple of 3 does.
- Section 7. "Flat plus a single hard step, as in FGO and Blue Archive" now gives FGO one step and Blue Archive two, and no longer says that this document's own design has a single step. "All five games declare the pity target" now says that the article found none that says it computes one.
- Section 9. The check with `w = 0` still expects the build to stop at I7. Its reason now follows I7: a member with a rate of 0 must not stay in the pool, and the division by zero belongs to a band whose weights sum to 0.
- The split pages under `docs/` carry the same corrections.

## [2.0.4] - 2026-12-22

Narrow two claims to the figures the article prints

### Changed
- Two claims wider than the article's own figures are narrowed. The roster sentence of the exemplar section now names the three games whose roster count is printed before and after (Genshin grew least, 1.6 times), and says the article gives no figure for how much the other two grew; the display heading names the three games that are warnings, because FGO is a positive case. `docs/explanation/exemplar.md` carries the same change. No band rate is changed.
- The release scripts, the check and release workflows, the secret gate and the secret scanner with their tests, and the CodeRabbit configuration are copied again from the article template. A release now refuses to post when its tag was moved between the check of the tag and the checkout of the tagged tree, and the release notes check refuses a top CHANGELOG heading that is not a version. The push-time secret gate reads a new branch whole when a push names a bare URL. It reads every pushed commit with replace refs off and with its own diff options, so a replace ref or the pusher's git configuration cannot hide an added line or a commit message. The CodeRabbit configuration names `npx prettier@3` as the one exception to the scripts' zero-dependency rule.
- The secret scanner, its gate and their tests, and the workflows' `actions/setup-node` pin (v7.2.0), are copied again from the article template. The scanner now also finds a password in a `.netrc` file, on the keyword's line or the next, and a private key kept in a binary container. It reads a key in a wide spelling up to a bound of 8 MiB, and the gate refuses a push when such a run was cut there, whatever is acknowledged. The gate's report names every match instead of the first five.
- `scripts/figures.mjs --check` also reads the two ranges and the nine comparison points of section 5: 17 figures at 34 claim lines. No published figure changed.
- Not recorded when it shipped: version 2.0.3 already carried an earlier copy from the article template, in which the release-notes script deletes its temporary file only when the run created it and the CodeRabbit configuration reviews `scripts/` and `tools/`.

## [2.0.3] - 2026-12-01

Add a dated section 5 note, source incident figures, correct three claims

### Added
- A dated note in section 5 of the core document and of the pricing page: six of the nine points reproduce
  from public sources read on 2026-12-01, three are estimates that could not be reproduced, and a comparison
  set (1.29% and ฿9.40) sits beside the figures the article keeps (1.15% and ฿8.30).

### Changed
- Section 5 states the conversion used for all nine points (monthly wage ÷ 21.75) and that 21.75 is paid
  days, not working days.
- Section 5 gives the OECD figure of about 55% against the median wage, and marks the 18-26% and 47-66%
  figures as estimates for which no public source was found.
- Section 5 replaces the claim that SEA prices sit 50-70% below the dollar price with one dated example,
  and states that a local price is not always the dollar price times the exchange rate.
- The incident figures of I10, I13 and section 7 now say where they come from; I5c is named as a figure of
  the project the rules came from. `scripts/figures.mjs` recomputes I10, I13 and the 29 pulls.
- `scripts/figures.mjs` recomputes the comparison set of section 5 and counts the six points that reproduce;
  every checked value carries the character before it, so a figure that gains a leading digit fails the check;
  `--check` reads 14 figures at 28 claim lines.

## [2.0.2] - 2026-12-01

Add a script that re-derives the pity figures of section 6

### Added
- `scripts/pity-example.mjs` re-derives section 6's pity figures: the reach of both pity levels, the
  mean legendary cycle, and the delivered rate of the four bands. It reads the pity block, the
  base-and-delivered table and the sentence under the table that repeats three of those figures:
  17 figures at 34 claim lines in the core document and its split page. With `--check` it fails if
  a figure's claim line no longer prints it; `--simulate` adds a seeded simulation as a second
  check. Zero dependencies. Its test, `scripts/pity-example.test.mjs`, is listed in
  `scripts/tests.txt` and runs in CI.
- The sentence in the core document and in `docs/guides/pricing-and-example.md` that cites this
  script.

### Fixed
- `scripts/figures.mjs --check` run through a linked folder (a junction or a symlink) exited 0 having
  checked nothing. It now runs there. The entry guard is the article template's.

### Changed
- `scripts/figures.mjs` refuses a setup that does not have exactly three bands; it used to ignore
  any band past the third. It takes the texts it prints from its own setup.
- The release scripts, the release and source-watch workflows and the git hooks are re-copied from
  the article template. They produce the same Release title and body as before from the same entry,
  their comments lose the tracker's ticket ids and name the wide-text re-read, `.gitignore`'s
  comments take the template's wording, `SECURITY.md`'s list of code takes the template's sentence
  (which names any other code folder such as `.githooks/`), and the CodeRabbit configuration's
  comments lose their ticket ids.
- Version stamps moved to 2.0.2.

No rule, BASE value or figure changed. A script, its test and its citation were added, and tooling was re-copied.

## [2.0.1] - 2026-11-30

Add a script that re-derives the calculated figures

### Added
- `scripts/figures.mjs` re-derives the figures that come from a calculation: I2's two percentages,
  I9's pull count, and section 5's mean, median, daily wage and price per pull. Run with `--check`,
  it fails if a figure's claim line, in the core document or either split page, no longer prints
  it. Zero dependencies; its test
  `scripts/figures.test.mjs` runs in CI, and `scripts/tests.txt` lists the room's own tests for CI.
- Evidence notes: the setup of I2 and I9, and the command that re-derives them, in the core document
  and the reference page; the setup of section 5's figures in the core document and the price page.
- `SECURITY.md`, the article template's.

### Changed
- The scanner, the workflows, the hook and the release files are re-copied from the article template.
  `.gitignore` ignores the maintainer's CLAUDE.md, AGENTS.md and MEMORY.md.
- Version stamps: `v2.0.1` in the core document and the document page.

No rule, BASE value or figure changed. Only evidence and citations were added.

## [2.0.0] - 2026-10-27

Check invariant I5c against the printed delivered value D_char

### Changed
- Invariant I5c now checks the printed per-character percentage against `round(100*D_char(i), rho)`
  where it checked `round(100*rate(i), rho)`. `D_char` is the delivered value printed per character,
  which is what invariant I5b already asks the screen to show and what the formula section names as
  the printed value, so the three now agree. A check against the base `rate(i)` could pass while the
  screen showed a figure the player does not receive. A design that printed the base `rate(i)`
  per character conformed before and does not now, which is why this is MAJOR (`GOVERNANCE.md`, How a
  version is sized). The failure-mode cell beside it is unchanged: a per-character
  check on `D_char` still catches a featured figure left stale or diluted when the pool grows. No BASE
  value moves. Applied identically to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and
  `docs/reference/rules-and-formula.md`; the version spots move with it in `docs/README.md`.

## [1.2.3] - 2026-10-21

Note Genshin's Capturing Radiance (2024) in the formula and exemplar

### Added
- An exemplar note on Genshin's Capturing Radiance (2024, v5.0), a mechanic that lifts the chance of the
  promotional character on a 50/50 pull to about 55/45. The figure comes from game-news sources and was
  not taken from a HoYoverse publication. It sits as an inline note under the Genshin band-rate bullet in §4, and as one
  comment line beside `share(i)` in §2 saying that a design adding such a loss-to-win conversion
  computes its delivered rates again, because this rule keeps `u` fixed. It is not a seventh exemplar:
  the count of six games does not move. No rule and no BASE value moves. Applied identically to
  `GACHA-RATE-DESIGN-LOCK-PUBLIC.md`, `docs/reference/rules-and-formula.md` and
  `docs/explanation/exemplar.md`.

### Changed
- Licence statement: the code that builds and checks the document (`scripts/`, `.githooks/` and
  `.github/workflows/`) is Apache-2.0, in full in `scripts/LICENSE`. The document stays CC BY-NC-ND 4.0.
  Stated in `README.md` and `docs/license.md`. No text of the document and no BASE value moves.

### Fixed
- Two counts in §4 and the short summary now match the six-game anchor and the evidence the document
  holds. "Four of five major games" missed the display-and-draw row becomes "three of the four games
  with evidence" (Genshin, Blue Archive and Arknights missed it, FGO got it right, and the document
  holds no evidence on it for Honkai Star Rail or Fire Emblem Heroes). "Five games, five studios" becomes
  "five games, four companies", because Genshin and Honkai Star Rail are both HoYoverse. "5 major games"
  that never moved a band rate becomes "5 of the 6 exemplar games". No rule and no BASE value moves.
  Applied identically to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md`, `docs/explanation/exemplar.md` and
  `docs/README.md`.

## [1.2.2] - 2026-10-04

### Fixed
- The rules block now says which draw is the forced one. It read "forced draw = สุ่ม share(i)
  ภายในแบนด์ที่ออก" (by share inside the band that came out), which on a pull where a lower pity level
  fires could also cover a higher rarity that comes out on that pull. It now names the forced draw as
  the drop of the firing level r* on that pull, drawn by `share(i)` inside band r*; a higher rarity on
  the same pull is drawn by `rate`, as on a normal pull. This is the reading the delivered-rate chain
  and the v1.2.1 bound check already used, so no figure and no bound moves. Applied identically to
  `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/reference/rules-and-formula.md`. A sampler that drew a
  higher rarity on a fired pull by `share(i)` now draws it by `rate(i)`; its delivered band rates are
  unchanged.

## [1.2.1] - 2026-10-03

### Fixed
- `D_char` now states how far it can sit from what the sampler deals. The sampler draws a normal pull
  by `rate(i)` and a forced draw by `share(i)`, so a printed `D[r] * share(i)` is off by the rounding
  of `rate(i)`, which for the absorber (it takes the whole band's rounding residual) grows with the
  pool. The absorber's `D_char` now uses its own row's rate, `D[r] * rate(absorber) / B[r]`, and three
  bounds are written beside the formula: a member that is not the absorber is within
  `D[r] / B[r] * 0.5 * 10^-rho` a pull, the absorber within `Df[r] / B[r] * (N_r - 1) * 0.5 * 10^-rho`
  (`Df[r]` is the part of `D[r]` dealt by forced draws; where it is zero, the absorber's figure is
  exact), and the printed figures of a band sum to `D[r]` within
  `D[r] / B[r] * (N_r - 1) * 0.5 * 10^-rho`, while what the sampler deals sums to `D[r]` exactly.
  The bounds follow by algebra from the dealt-rate line, and were also checked exactly on the locked
  example for every pool size from 1 to 300 a band. Applied identically
  to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/reference/rules-and-formula.md`. No base rate,
  delivered band rate or figure printed in this document moves; an adopter's printed `D_char` for the
  absorber moves to its own row's rate.

## [1.2.0] - 2026-10-03

### Changed
- Pity is written for more than one level. Each level has its own counter (pulls since the last drop
  at or above that level's rarity). When several levels reach their threshold on the same pull, the
  highest one fires. A pull forced at a level keeps every higher rarity at its base rate and gives
  that level the rest. A drop resets the counters of every level at or below its rarity. The
  delivered rate is computed over one cycle of the top level (every counter restarts there), and
  reduces to the old single-level formula when there is no floor pity. Applied identically to
  `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/reference/rules-and-formula.md`, where I4 now says top
  must be the highest rarity with a non-zero rate, I9 reads `P[top]`, and I15 names the current set
  of levels instead of the single `pity_rarity`.
- The locked example is recomputed with both levels (`P[legendary] = 100`, `P[epic] = 10`): the epic
  floor's reach is 30.72% (printed as 43.36% before, a figure that let only an epic reset the epic
  counter), and the delivered rates are legendary 3.4193%, epic 13.3910%, rare 22.5638% and common
  60.6258%. Legendary's reach (3.61%) and cycle (29.25 pulls) do not move. Applied identically to
  `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/guides/pricing-and-example.md`.
- Reported by CodeRabbit's review of 2026-10-02.

## [1.1.7] - 2026-10-03

### Fixed
- Korea compliance row: failing to disclose probabilities, or displaying false ones, can bring a
  ministerial corrective order under Article 38(9) of the Game Industry Promotion Act; the penalty
  (up to 2 years in prison or a fine of up to ₩20M) under Article 45 applies to failing to comply with
  that order, not to the violation itself. The row now links both articles at law.go.kr. Applied
  identically to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/explanation/exemplar.md`.
- `README.md` licence summary: CC BY-NC-ND 4.0 forbids distributing an adapted version, not adapting
  the material privately; the line now says so.
- The same licence reading in the other places that state it: `CONTRIBUTING.md`,
  `GOVERNANCE.md`, `docs/license.md`, and the header and footer of
  `GACHA-RATE-DESIGN-LOCK-PUBLIC.md`. Adapting the material for your own non-commercial use is
  allowed; sharing an adapted version needs written permission.
- The first two items were reported by CodeRabbit's review of 2026-10-02.

## [1.1.6] - 2026-10-03

### Fixed
- §5 price per pull: the median of the nine listed data points is 1.15% (the fifth of the nine in order),
  not 1.11%; the mean, 1.72%, already matched the nine. The price per pull becomes 1.15% × ฿721.84 = ฿8.30
  (was ฿8.01), so the worked example's `c` becomes ฿8.30 ÷ ฿0.5/gem = 16.60, rounded to the nearest whole
  gem, 17 (was 16), and `cost_multi` becomes ceil(10 × 17 × (1 - 0)) = 170 gem = ฿85.00 (was 160 gem,
  ฿80.00). The rounding of `c` to the nearest whole gem is now stated beside the line; it was left implicit
  before. Applied identically to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and
  `docs/guides/pricing-and-example.md`. Reported by CodeRabbit's review of 2026-10-02.

## [1.1.5] - 2026-10-01

### Changed
- Blue Archive §4 pity row, the Thai wording of the reset clause: it now says the charge resets
  only on obtaining the pickup target of a pickup banner that uses the same charge kind, and that a
  pickup unit of another banner won while pulling a different banner does not reset it. The
  Japanese quote beside it already said this; the Thai had read as "any pickup unit of that kind".
  The Japanese, the numbers, the dates and the source are unchanged. Applied identically to
  `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/explanation/exemplar.md`.
- The 1.1.3 and 1.1.4 entries lost their internal tracking references and two quoted remarks before
  this repository became public. No claim, number, date or source changed. This is the one recorded
  exception to the immutability rule above, which stands for claims.

## [1.1.4] - 2026-09-25

### Changed
- Blue Archive §4 pity row, reset scope widened to the two facts `/679` states and the row omitted:
  the charge resets only on obtaining the pickup of the SAME charge kind (the normal and 限定
  charges are counted separately, not shared), and a banner ending does NOT reset it (the charge
  carries into the next pickup). Source Japanese quoted verbatim in the row. No number changed.
  Applied identically to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/explanation/exemplar.md`.
- (เฉพาะหน้า `docs/`) `docs/README.md`'s frozen changelog list now says where it stops (v1.1.2) and
  that later versions live in the source's `CHANGELOG.md`, which the site does not publish.

## [1.1.3] - 2026-09-04

### Fixed
- Blue Archive §4 pity-row mechanism corrected: the old single-stage "gacha-point เพดาน 200"
  description replaced with the real recruitment-charge system (100 = guaranteed ★3 with the
  pickup at 50%; 200 = guaranteed pickup; resets only on obtaining the pickup), applied
  identically to `GACHA-RATE-DESIGN-LOCK-PUBLIC.md` and `docs/explanation/exemplar.md`.
- Blue Archive mechanism citation corrected from `bluearchive.jp/news/newsJump/680` (the 7/29
  maintenance notice, which only announces the renewal and names its two terms) to `/679` (the
  linked notice actually carrying the mechanism's numbers). `/680` stays in the source
  register as the announcing notice; both `/680` and `/679` are now listed there with their roles
  distinguished.

### Added
- G-1 (the 6-game exemplar comparison figure) embedded in the `docs/` split at
  `docs/explanation/exemplar.md`, matching its existing placement in the core doc — previously
  core-only, so the published surface never carried it.
- G-2 (the band-rate distribution donut) embedded on both surfaces at §6's band-rate table,
  light/dark tone-matched via `<picture>` per the shared two-tone dialect.

## [1.1.2] - 2026-09-02

### Fixed
- ลิงก์ Blue Archive `m.nexon.com/probability/7716` (ตายแล้ว) → `forum.nexon.com/bluearchive`
  board 4606 thread 2480089 (2026-08-04, ยืนยันข้อความปัดเศษทศนิยมตำแหน่งที่ 7 เดิม)
- แถว Korea Game Industry Promotion Act — เดิมปนกันระหว่างการแก้ไขที่มีผลบังคับแล้ว (2025-08-01)
  กับร่างกฎหมายเพิ่มโทษของ ส.ส. Kim Sung-hoe (เสนอ 2025-12-23) ที่ยังอยู่ชั้นกรรมาธิการ ไม่บังคับใช้ —
  แยกสองเรื่องออกจากกันชัดเจน
- (เฉพาะหน้า `docs/`) ซิงก์ v1.1.1 ของ core มาที่หน้านี้ (หน้านี้ค้างเลข 9 เกม อยู่หนึ่งสัปดาห์)

## [1.1.1] - 2026-08-27

### Fixed
- จำนวนเกม exemplar 9 → 6 ใน intro และหัวข้อ §4 ให้ตรงรายการแหล่งอ้างอิงจริง ("9" เดิมหลุดมาจาก
  "9 จุด" ข้อมูลราคาใน §5 ซึ่งสร้างจาก 6 เกมเดิม — ตาราง §5 ไม่เปลี่ยน)

## [1.1.0] - 2026-08-13

### Added
- I19 (draw record retention)
- compliance checklist ต่อ jurisdiction (§4)
- revalidate cadence สำหรับค่าแรง (§5)
- หมายเหตุ I16
- เลขเวอร์ชัน/changelog นี้
- (เฉพาะหน้า `docs/`) จัดโครงสร้างใหม่เป็นหลายหน้า (Reference/Explanation/Guides/Governance/
  Contributing/License)

### Changed
- CI-gate rule ชัดเจน (§3)

## [1.0.0]

ฉบับสาธารณะแรก (ถอดข้อมูลเฉพาะโปรเจกต์ออก). *ไม่มีวันที่บันทึกไว้ในต้นฉบับ — ไม่เติมวันที่ขึ้นมาเอง.*

# Architecture

## The decision everything follows from

Users are often under 18 and give us their marks and their family's budget. So the site has no server, no accounts and no database. The student's browser does the work and keeps the answers. This also makes hosting free and leaves very little to attack.

If accounts are ever needed (mentors, for example), add them for that feature alone and keep the planner as it is.

## How it fits together

```
data-source/*.xlsx ── scripts/export_data.py ──► src/data/*.json
                        (stops on anything it          │
                         does not recognise)           │
                                                       ▼
src/domain/   plain functions, no browser code ──► src/pages/    124 static pages, readable without JavaScript
  scoring, merit, money, plan, reasons          └► src/islands/  five small interactive parts
                                                       │
                                                  src/state/store.ts
                                                       │
                                                  localStorage, checked on every read
```

- `src/domain` holds the rules. It imports nothing from the UI, so it can be tested in milliseconds and reused.
- `src/islands` are Preact components: the survey, results, university explorer, plan, and the two-days game on the front page.
- `src/state/store.ts` is the only file that touches storage.
- `src/data/programmes.client.json` is a slim copy (about 13 KB compressed) for the explorer. Notes and sources stay on the static pages.

## Why Astro and not Next.js

Most pages are text that should open fast on a cheap phone and a weak signal. Astro sends HTML and only adds JavaScript where a page needs it. It also generates a strict content security policy with hashes. Preact uses the same API as React, so moving to Next.js later means moving pages, and the domain code stays.

## Scoring

Score = 40% interests + 20% topics + 20% marks + 20% talents, each from 0 to 1. A career closes when the Inter group doesn't fit, the expected percentage is under the minimum, or the work is clinical and the student said no to that. The shortlist takes the best open careers, at most two from a field, none below 50 or more than 25 points behind the first.

`tests/fixtures/python-parity.json` holds 400 made-up students scored by the original Python prototype. The TypeScript version must give the same answer for each, so the scoring sheet and the site stay in step.

Known limits:

- The weights are our judgement and are not validated. Eleven minimum marks are assumptions (`minAssumed`).
- A subject left blank is ignored, so a career can look slightly stronger when a weak subject is missing.
- Interest codes come from O*NET, which describes jobs in the US.

## Marks still needed

`merit.ts` turns each programme's own formula around: needed test score = (last closing merit − what the marks already give) ÷ test weight, rounded up. It calculates only when both the formula and the closing merit are known. It never compares percentages between universities. Punjab University's formula is approximate, since it assumes Matric and Inter have equal totals.

## Edge cases covered by tests

Raw marks typed as a percentage, Urdu digits, "3.5 lakh", unknown Inter result, marks too low for every degree, nearly identical answers, ties, blocked storage, damaged or tampered saved data, a programme removed since it was saved, a sixth shortlist entry, double taps, the phone's back button, reload mid-survey, deadlines that passed, a list that fails to load, no JavaScript, reduced motion, 320 px screens, and clearing answers on a shared phone.

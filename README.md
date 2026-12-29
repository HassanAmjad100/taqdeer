# Shauq

A free career planner for students in 11th and 12th in Pakistan. It starts with what a student enjoys, suggests three or four careers, and shows where to study them in Lahore and Islamabad.

*Shauq* (شوق) is the thing you do without being told to. Its opposite here is *bhair chaal* (بھیڑ چال), the way sheep walk.

## Run it

You need Node 22.23.4 or later.

```sh
npm install
npm run dev        # http://localhost:4321
npm run verify     # types, unit tests, build, browser tests
```

Browser tests need Chromium once: `npx playwright install chromium`. To use a Chrome you already have, set `CHROME_PATH`.

## Put it online

`npm run build` writes plain files to `dist/`. Any static host works, and Vercel, Netlify and Cloudflare Pages pick up the security headers from this repository. Set `SITE_URL` to the real address so that link previews work, for example `SITE_URL=https://shauq.vercel.app`.

## Change things

- A career, its wording or its rules: `src/domain/careers.ts`
- Scoring weights: `RULES` in `src/domain/scoring.ts`
- Questions: `src/domain/questions.ts`
- Fees, merits and dates: replace the spreadsheet in `data-source/`, then run `npm run data` (needs Python 3 and `openpyxl`)

More in [docs/architecture.md](docs/architecture.md) and [docs/security.md](docs/security.md).

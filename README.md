# Segment Discovery

A single-page portfolio site by Krish Jain. Plant a mistake, run a data pipeline in the browser, and watch a separate reviewer try to catch it.

The example records are made up, and no AI model runs in the page. Visitors can also try a CSV of their own. It is read inside the browser and never uploaded.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # both engines and the CSV reader
npm run build   # static site in out/
```

## Where things are

| Path | What it is |
|---|---|
| `lib/` | The tested pipeline engine. The page reads every number from it |
| `src/lib/engine.worker.ts` | Runs the engine in a Web Worker |
| `src/lib/own/` | The engine for a visitor's own CSV: reading, settings, search, checks and report |
| `src/lib/answers.ts` | The answers under "Ask about this result", filled in from the run |
| `scripts/make-sample.mjs` | Writes the made-up sample file in `public/` |
| `src/components/run-provider.tsx` | Run state: stages, verdict, sign-off and run memory |
| `src/components/demo/` | The live demo. `mail-scene.ts` draws the 3,000 letters |
| `src/components/sections/` | The rest of the page |
| `docs/`, `reference/` | The brief this was built from |

## Limits for a visitor's file

CSV only, up to 25 MB, 200,000 rows and 40 traits, with an outcome that has a yes value. Larger searches drop to rules of two traits and fewer shuffles. The search looks for groups above or below the base rate, and shows only those that beat 95% of shuffles.

## Put it online

**Vercel.** Import the repository at https://vercel.com/new and press Deploy. No settings are needed.

**GitHub Pages.** In the repository, open Settings, then Pages, and set Source to "GitHub Actions". Then open Actions, choose "Publish to GitHub Pages" and press "Run workflow".

## Credits

- `CountUp` from [React Bits](https://reactbits.dev), MIT + Commons Clause
- `receipt-printer` from [Kokonut UI](https://kokonutui.com), MIT, adapted
- [Motion](https://motion.dev) and [anime.js](https://animejs.com)
- Funnel Display, Funnel Sans and Geist Mono, SIL Open Font License
- The design rules in `docs/design.md` draw on [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0

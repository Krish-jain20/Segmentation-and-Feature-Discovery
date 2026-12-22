# Segment Discovery

A single-page portfolio site by Krish Jain. Plant a mistake, run a data pipeline in the browser, and watch a separate reviewer try to catch it.

All records are made up, and no AI model runs in the page.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # engine tests, plus the one count read from its evidence
npm run build   # static site in out/
```

## Where things are

| Path | What it is |
|---|---|
| `lib/` | The tested pipeline engine. The page reads every number from it |
| `src/lib/engine.worker.ts` | Runs the engine in a Web Worker |
| `src/components/run-provider.tsx` | Run state: stages, verdict, sign-off and run memory |
| `src/components/demo/` | The live demo. `mail-scene.ts` draws the 3,000 letters |
| `src/components/sections/` | The rest of the page |
| `docs/`, `reference/` | The brief this was built from |

## Put it online

**Vercel.** Import the repository at https://vercel.com/new and press Deploy. No settings are needed.

**GitHub Pages.** In the repository, open Settings, then Pages, and set Source to "GitHub Actions". Then open Actions, choose "Publish to GitHub Pages" and press "Run workflow".

## Credits

- `CountUp` from [React Bits](https://reactbits.dev), MIT + Commons Clause
- `receipt-printer` from [Kokonut UI](https://kokonutui.com), MIT, adapted
- [Motion](https://motion.dev) and [anime.js](https://animejs.com)
- Funnel Display, Funnel Sans and Geist Mono, SIL Open Font License
- The design rules in `docs/design.md` draw on [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0

Build my portfolio website for a project called Segment Discovery. It should be the most polished thing in my portfolio, and it must let a stranger understand and try the project in two minutes.

Read `CLAUDE.md` and everything in `docs/` first, then open `reference/demo.html`. That page already works. Keep everything it does and says, and give it a far better design.

Work in this order:

1. Set up Next.js (App Router, static export), TypeScript, Tailwind v4 and shadcn. Add `lib/engine.js` unchanged and run `node --test lib/engine.test.mjs`.
2. Show me the design direction from `docs/design.md` as five short lines, with one screenshot of the hero. Wait for my yes.
3. Build the hero demo first and get it working from start to finish. Then build the other sections in the order in `docs/content.md`.
4. If the unslop skill is installed, run it in polish mode. If not, follow the "Slop check" in `docs/design.md`.
5. Go through "Done means" in `CLAUDE.md`, look at screenshots at 390, 820 and 1440 pixels, and fix what you find.
6. Tell me how to put it on Vercel or GitHub Pages.

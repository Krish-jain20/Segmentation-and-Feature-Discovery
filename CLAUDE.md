# Segment Discovery website

A single-page portfolio site by Krish Jain. The visitor plants a mistake, runs a data pipeline in the browser, and watches a reviewer catch it. Recruiters and engineers are the audience.

## Never break these

- **No client details.** Never name the client, and never use the original data, column names or results. If you come across them, leave them out and say so.
- **The numbers come from the engine.** Never type a result into the page. Read it from `runPipeline()`.
- **Say what the demo is.** The page must state that the records are made up, that no AI model runs in it, and that the methods are simplified. The words are in `docs/content.md`.
- **No invented proof.** No testimonials, client logos, user counts, savings or "production" claims.
- **The chance test is an addition.** Always say it was added for this demo and is not in the original skill.
- **Not an official company page.** Mention Zenon Analytics only in the footer line provided. Do not use its logo.
- **Fair lending is a person's decision.** The page never passes that check by itself.

## Engine

- `lib/engine.js` is tested. Do not rewrite it. If you must change it, run its tests again.
- Run it in a Web Worker and post each stage back as it finishes, so animation never freezes.
- Show stages at a readable pace, about 350 ms each. Skip the wait under reduced motion.
- Start with a finished clean run on screen. Nobody should land on an empty demo.
- Ignore a stale worker result if the visitor has already started another run.

## Done means

- [ ] All seven choices run, and each planted mistake shows its failed check first with its evidence
- [ ] The fix button appears for five of the seven choices: not for "Nothing" or "No real pattern"
- [ ] The sign-off box changes the verdict without running again
- [ ] Run memory lists past runs and compares each with the one before
- [ ] Works by keyboard alone, with visible focus. The verdict is announced to screen readers
- [ ] Reduced motion shows the same information with no movement
- [ ] No sideways scroll at 360 pixels
- [ ] Lighthouse: 90 or more for performance on mobile, 100 for accessibility
- [ ] Every colour pair for text reaches 4.5 to 1
- [ ] Page title, description and a share image are set
- [ ] `node --test lib/engine.test.mjs` passes

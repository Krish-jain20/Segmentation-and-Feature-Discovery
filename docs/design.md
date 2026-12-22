# Design

## Direction

- **Product.** Finds groups of people who rarely reply to a mailing, then audits its own finding.
- **Character.** Exact, dry, a little official.
- **World.** A postal sorting room: envelopes, trays, franking marks, rubber stamps, sorting labels.
- **Moments.** The hero sorting floor, and the stamp that lands with the verdict. All the richness goes here.
- **Signature.** The rubber stamp. It appears on the verdict and nowhere else.

This is deliberately different from the dark plum look of the reference page.

## Colour

| Role | Light | Dark |
|---|---|---|
| Page | #f3f5f6 | #101418 |
| Raised | #ffffff | #181d22 |
| Text | #14181d | #edf0f2 |
| Secondary text | #4a545e | #a5afb8 |
| Accent, postbox red | #c8102e | #ff6b7a |
| Data, airmail blue | #1d4f91 | #8db4ea |

Borders are the text colour at 8%. White text sits on the light accent, dark text on the dark one. Red means the primary action, or a failure. Blue is only for data. No gradients, no glow, no glass.

## Type

Instrument Sans for everything, in weights 400 and 500. Geist Mono for figures and file names only. Headline 56 to 72 pixels on desktop and 36 to 44 on a phone. Sentence case everywhere. Figures use tabular numerals.

## The hero

The demo is the hero. Do not put a marketing screen in front of it.

- **Sorting floor.** A canvas of about 3,000 small envelopes, each standing for 20 people. On a run, they slide into two trays: "Mail" and "Skip". The share that moves to "Skip" comes from the segment sizes, counted without double counting. Envelopes stay still when nothing is running. Label it as a drawing of the result, not one mark per person.
- **Controls.** Seven choices for "What should go wrong?", then "Run the pipeline" and "Use new random data".
- **Stages.** Six steps fill in as the worker reports them.
- **Result.** Segments on the left with their three mailing dots against the base rate line. Verdict and checks on the right, failures first.
- **Stamp.** The verdict lands once, in under 300 ms, slightly rotated. It says "Reject", "Approve with changes" or "Approve".

On a phone the order is: headline, choices, run button, verdict, sorting floor, segments, checks.

The engine does not return the union of all six segments. Use the "overlap" evidence for the top two, or add a tested helper that counts it. Never add the segment sizes together.

## Which library goes where

Use a few pieces well. Restyle every one of them with the tokens above.

| Source | Use it for | How to get it | Watch out |
|---|---|---|---|
| Motion (`motion`) | Stage steps, verdict stamp, list changes | `npm i motion`, import from `motion/react` | Main animation library |
| anime.js (`animejs`) | One scene: the line drawing through the pipeline diagram | `npm i animejs` | Load it only for that section |
| React Bits | `CountUp` for the base rate and lift, `AnimatedList` for run memory | `npx shadcn@latest add @react-bits/CountUp-TS-TW` | Free inside a website. Do not resell or republish the components |
| Kokonut UI | `receipt-printer`, adapted to print a short run receipt | Add the registry below, then `npx shadcn@latest add @kokonutui/receipt-printer` | Free ones are MIT. Pro is paid |
| Motion UI | Ideas only | Part of Motion+, which is paid | Use only if Krish has bought it |
| MotionSites | Ideas only | Prompts and templates, partly paid | Check its terms before copying anything |
| unslop | The final polish pass | `claude plugin install unslop --marketplace heydamir/unslop` | CC BY 4.0. Credit is needed if its text or files are copied |

Kokonut registry, in `components.json`:

```json
{ "registries": { "@kokonutui": "https://kokonutui.com/r/{name}.json" } }
```

Versions on npm on 23 December 2026: motion 15.0.3, animejs 5.1.0, next 16.5.3, tailwindcss 4.3.5. Read the current docs for each before writing code, since these are newer than many examples.

Leave out the showpiece effects these sites are known for: aurora and particle backgrounds, liquid chrome, glowing cursors, tilting cards, scrambled text. They would compete with the sorting floor and make the page look like every other template.

## Motion

- One easing curve: `cubic-bezier(0.22, 1, 0.36, 1)`.
- 120 to 180 ms for hover and press. 300 to 500 ms for stages and layout. The sorting move may take up to 1.2 seconds.
- Animate only transform and opacity. Nothing loops. No parallax.
- Content is visible without scrolling effects or JavaScript timing.

## Slop check

Remove any of these before calling it finished: hue gradients, gradient text, glows, blurred blobs, emoji as icons, badges above the headline, uppercase spaced-out labels, rows of identical cards, everything centred, hover scaling, pulsing dots, hype words, three or more buttons together.

Then ask: could this page belong to a different project if the name were swapped? If so, the postal world is not strong enough yet.

Rules here draw on unslop by Damir Sokolovsky (@heydamir), CC BY 4.0, https://github.com/heydamir/unslop

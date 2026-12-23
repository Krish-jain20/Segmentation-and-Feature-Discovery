<div align="center">

<a href="https://segmentation-and-feature-discovery.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/hero-dark.png">
    <img src=".github/readme/hero-light.png" alt="The Segment Discovery site. The headline reads: It finds who won't write back, then tries to prove itself wrong." width="100%">
  </picture>
</a>

# Segment Discovery

**A data pipeline that finds who won't write back, and a separate reviewer that tries to prove it wrong.**

[**Open the live site**](https://segmentation-and-feature-discovery.vercel.app) · [How it works](#how-it-works) · [Your own data](#try-it-on-your-own-data) · [The twelve tests](#the-twelve-tests) · [Run it locally](#run-it-locally)

![Next.js 16](https://img.shields.io/badge/Next.js-16-14181d)
![React 19](https://img.shields.io/badge/React-19-14181d)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-1d4f91)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-1d4f91)
![No server](https://img.shields.io/badge/server-none-c8102e)

</div>

## What it is

In direct mail, only a few people in every hundred reply. Every letter to someone who won't is wasted money, so companies look for groups worth skipping. Finding a group is easy. Finding one that is *real* is hard, because one bad column can quietly ruin the answer.

This site shows both halves of the job. A pipeline searches for groups with an unusual response rate. Then a reviewer runs twelve tests on the result and stamps it **Approve**, **Approve with changes** or **Reject**.

You don't have to take its word for it. You can plant a mistake yourself and see if it gets caught.

> [!NOTE]
> The example records are made up, no AI model runs on the page, and the methods are simplified. [What it is, and isn't](#what-it-is-and-isnt) has the details.

## Try it in thirty seconds

1. Open the [live site](https://segmentation-and-feature-discovery.vercel.app). A finished clean run is already on screen.
2. Choose **A leaked column**. The pipeline now looks brilliant, and almost everyone lands in the "Skip" pile.
3. Watch the reviewer reject it and name the column that gave the answer away.
4. Press **Ban the column and run again**.

<img src=".github/readme/demo.gif" alt="A leaked column is planted. Letters sort into two piles, the result is stamped Reject, the column is banned, and the pipeline runs again." width="100%">

Each letter in the drawing stands for 20 people. The blue ones are the people the pipeline would stop writing to.

### Seven things you can plant

| Choice | What it does to the data | Test that should catch it |
|---|---|---|
| Nothing | A clean run with two real groups to find | None. Only the human sign-off is left |
| A leaked column | Leaves in a column that is only filled in after someone replies | Leakage |
| Missing codes left in | Treats 997, 998 and 999 as real numbers | Missing codes |
| Duplicate traits | Includes the same credit score from three bureaus | Duplicate traits |
| A pattern that flips | One group goes quiet twice, then replies more than average | Stability |
| A wrong number in the report | Halves the lift in the written report, but not in the tables | Report matches tables |
| No real pattern | Makes every reply pure chance | Better than chance |

## Try it on your own data

Switch the demo to **Your data** and drop in a CSV, or press **Use the sample file**. The sample is a made-up mailing from a gym to its past members, and one of its columns is a trap.

<img src=".github/readme/own.gif" alt="The sample file is loaded, its settings appear as a sentence, the pipeline runs, and the reviewer rejects a leaked column. After the column is banned, the result is approved with changes." width="100%">

- **Settings read as a sentence.** "Find the people *least likely* to have *joined* as *yes*." The page guesses the answers from your file, and you correct them.
- **Your file stays with you.** It is read inside the browser. It is never uploaded, and it is gone when you close the page.
- **You can ask about the result.** Questions such as "Which group should I focus on?" and "How sure is this?" are answered from the numbers in your run.
- **You can take it with you.** The report downloads as a text file, with every group and every check.

<img src=".github/readme/answers.png" alt="Questions about the result with a plain answer beside them, above the ranked groups and the list of checks." width="100%">

| Your file needs | Limit |
|---|---|
| Format | CSV, with one row per person |
| An outcome | A column with a value that means yes, or one that is only filled in for a yes |
| Size | 100 to 200,000 rows, and up to 25 MB |
| Traits | 2 to 40 columns |
| A date column | Optional. Without one, the reviewer can't check that a group lasts |

## How it works

The original project is a set of written instructions for Claude Code, plus small Python tools. Claude plans and explains, and code does the maths. The agent never makes up a statistic: every number is read from a file that a tool wrote.

```mermaid
flowchart TB
    subgraph P["The pipeline does the work"]
        direction LR
        A["Write the<br/>run spec"] --> B["Cut on<br/>one trait"] --> C["Combine<br/>the traits"] --> D["Check every<br/>mailing"] --> E["Rank the<br/>drivers"]
    end
    P --> F["A separate reviewer<br/>tries to break it"]
    F -->|"a blocker"| R["Reject"]
    F -->|"a smaller problem,<br/>or no sign-off yet"| W["Approve with changes"]
    F -->|"all clear, and a<br/>person signs off"| G["Approve"]
```

This site is a JavaScript version of that pipeline. Here is what each step does in both.

| Step | In the original skill | On this site |
|---|---|---|
| **Write the run spec** | Claude reads the data and proposes the outcome, the columns to use and the ones to ban. A person confirms | Fixed for the example. For your file, the page guesses and you confirm |
| **Cut on one trait** | Shallow decision trees, with scikit-learn | Equal-sized bands |
| **Combine the traits** | A beam search over rules of up to three conditions, with pysubgroup | Every combination of up to three conditions |
| **Check every mailing** | Each top rule must stay below the base rate in every mailing | The same check |
| **Rank the drivers** | A boosted model with SHAP values | Exact SHAP values from a simpler additive model |
| **Review independently** | Claude, following a second set of instructions, audits the files without re-running anything | Fixed rules, plus a chance test added for this demo |

### Four words worth knowing

| Word | Meaning |
|---|---|
| **Base rate** | The share of everyone who replied. Every group is compared with it |
| **Lift** | A group's rate divided by the base rate. Below 1 means they reply less than average |
| **Leak** | A column that is only known after the outcome, so using it is cheating |
| **Suppression** | Choosing people to leave out of a mailing |

## The twelve tests

<img src=".github/readme/tests.png" alt="The tests section of the site, showing how many the last run passed and a button to plant each mistake." width="100%">

Eleven are adapted from the reviewer skill. The chance test was added for this demo and is not in the original.

| Test | What it catches | How the example decides |
|---|---|---|
| Base rate | A wrong or shifting definition of "replied" | Recounts replies and compares |
| Leakage | Traits only known after the outcome | Any value where over 90% replied |
| Missing codes | "Unknown" treated as a real number | Values above the allowed maximum |
| Duplicate traits | One signal counted several times | Correlation above 0.95 |
| Segment size | Rules resting on a handful of people | At least 1% of people and 30 expected replies |
| Stability | A pattern from one lucky mailing | Below the base rate in all three mailings |
| Driver agreement | Rules the wider model does not support | The top rule uses a top-five driver |
| Report matches tables | Numbers changed on the way to the slides | Recalculates the lift |
| Overlap | Counting the same people twice | Counts unique people in the top two groups |
| Replies lost | Reporting savings and hiding the cost | States the replies given up |
| Better than chance *(added for this demo)* | A search that always finds something | Beats at least 95 of 100 shuffles |
| Fair lending | Rules that stand in for age, race or place | Always needs a person |

**The fair-lending test never passes by itself.** Software can't clear it, so a result only reaches "Approve" once a person ticks the box.

**Why shuffle the outcomes?** A search through thousands of rules will always find one that looks good. So the page deals the outcomes out again at random, 100 times, and searches each time. If random data does as well as the real thing, there was nothing to find.

## Under the hood

There is no server. The page is a set of static files, and the work happens in a Web Worker so the animation never freezes.

```mermaid
sequenceDiagram
    actor V as Visitor
    participant P as Page
    participant W as Web Worker
    participant E as Engine
    V->>P: Plants a mistake or adds a file
    P->>W: Starts a run
    W->>E: Runs the six stages
    loop Each stage
        E-->>W: One-line summary
        W-->>P: Posted as soon as it is ready
        P-->>V: Shown at a readable pace
    end
    E-->>W: Groups, drivers and checks
    W-->>P: Full result
    P-->>V: Letters sort, the stamp lands
```

A few decisions that shaped the code:

- **No result is typed into the page.** Every number on screen is read from the engine. The clean run you land on is worked out when the site is built.
- **Two engines, on purpose.** `lib/engine.js` powers the example and is left alone. `src/lib/own/` handles real files, which bring problems the example never has: odd dates, words as well as numbers, and base rates that drift.
- **Your file gets stricter rules.** A group is only shown if it beats 95% of shuffles, so the page can say "No group worth acting on". Very large files are searched in pairs, with fewer shuffles, to stay quick.
- **A new run wins.** If you start again halfway through, the old result is thrown away.
- **Motion is optional.** The server sends the finished state, so the page reads properly without JavaScript. With reduced motion turned on, the same information appears without the movement.

## How it was checked

| What | How |
|---|---|
| **Example engine** | Each planted mistake fails only its own test, on ten datasets each. Every fix leads to a clean run |
| **Own-data engine** | Finds groups hidden in made-up files, and stays quiet on nearly all of 60 files with no pattern |
| **Against Python** | On the sample file, every group's counts match a separate pandas recount. On a words-only version, the top group matches pysubgroup's |
| **Accessibility** | Works by keyboard alone, and automated checks with axe find no problems in light or dark |
| **Speed** | Lighthouse, run locally: 94 to 97 for performance on mobile, 100 on desktop, 100 for accessibility |

The engine tests run with `npm test`. The Python comparison, axe and Lighthouse were run by hand. Browser testing so far has been in Chrome.

<img src=".github/readme/phone.png" alt="Three phone screens: choosing a mistake, setting up your own file, and a rejected result." width="100%">

## The project behind it

The original has five Claude Code skills. Four of them work in pairs, where one does the work and the other checks it.

| Skill | Role | What it does |
|---|---|---|
| `segment-discovery` | Does the work | Writes the run spec, runs the four analysis stages and explains the ranked rules |
| `segment-discovery-reviewer` | Checks it | Audits the files across 12 areas and gives a verdict |
| `dataset-analyzer` | Does the work | Runs a 20-item data review in five phases, then writes a report and slides |
| `eda-reviewer` | Checks it | Audits that report for gaps, contradictions and vague advice |
| `business-writing-and-advisory` | Supports | Turns rough analysis into plain business language |

A new dataset needs a new spec, not new code. This is the whole setup for a run:

```json
{
  "target": { "from_notnull": "APPLICATION_ID" },
  "direction": "suppression",
  "exclude_columns": ["APPLICATION_STATUS"],
  "time_column": "MAIL_DATE",
  "missing_sentinels": [997, 998, 999],
  "min_segment_pct": 1.0
}
```

The Python skills are not in this repository. It holds the site and its two JavaScript engines.

## Run it locally

You need Node 22 or newer.

```bash
git clone https://github.com/Krish-jain20/Segmentation-and-Feature-Discovery.git
cd Segmentation-and-Feature-Discovery
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site and reloads as you edit |
| `npm test` | Tests both engines and the CSV reader |
| `npm run typecheck` | Checks the types |
| `npm run build` | Writes the static site to `out/` |
| `node scripts/make-sample.mjs` | Makes the sample file again |

<details>
<summary><b>Where things are</b></summary>

```text
lib/                      The example engine and its tests
src/
  app/                    The page, metadata, fonts and global styles
  components/
    run-provider.tsx      Run state: stages, verdict, sign-off and run memory
    demo/                 The live demo. mail-scene.ts draws the letters on a canvas
    sections/             The rest of the page
    third-party/          Two adapted components, with their licences
    ui/                   Button and checkbox
  lib/
    engine.worker.ts      Runs the example engine off the main thread
    own/                  Your own data: CSV reader, settings, engine, checks and report
    answers.ts            The answers under "Ask about this result"
public/                   The share image and the sample file
scripts/                  Makes the sample file
docs/, reference/         The brief this site was built from
```

</details>

<details>
<summary><b>Put your own copy online</b></summary>

**Vercel.** Import the repository at [vercel.com/new](https://vercel.com/new) and press Deploy. No settings are needed.

**GitHub Pages.** In the repository, open Settings, then Pages, and set Source to "GitHub Actions". Then open Actions, choose "Publish to GitHub Pages" and press "Run workflow".

</details>

## What it is, and isn't

- **The example is made up.** Its 60,000 records are created in your browser, with two low-response groups planted on purpose, so there is a right answer to find. No client name, data or result appears here.
- **It is a simplified version.** The [table above](#how-it-works) shows what was swapped for what.
- **It can be fooled.** About one patternless dataset in twenty will still pass the chance test.
- **It shows who, not why.** A group that rarely replies is not an explanation.
- **It is not for real decisions about people.** Don't use it for lending, hiring, housing or insurance. It doesn't replace a compliance team, or a live test that keeps mailing a small control group.

## Built with

[Next.js](https://nextjs.org), [React](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Tailwind CSS](https://tailwindcss.com), [Radix UI](https://www.radix-ui.com), [Motion](https://motion.dev) and [anime.js](https://animejs.com).

**Credits**

- `CountUp` from [React Bits](https://reactbits.dev), MIT + Commons Clause
- `receipt-printer` from [Kokonut UI](https://kokonutui.com), MIT, adapted
- Button and checkbox based on [shadcn/ui](https://ui.shadcn.com), MIT
- Funnel Display, Funnel Sans and Geist Mono, SIL Open Font License
- The design rules in `docs/design.md` draw on [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0

---

A personal portfolio demo by Krish Jain, based on work from an AI engineering internship at Zenon Analytics, June to July 2026. Not an official company page.

[GitHub](https://github.com/Krish-jain20) · [LinkedIn](https://linkedin.com/in/krish-jain-a44477284)

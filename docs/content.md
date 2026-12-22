# Content

Use these words. You may shorten them, but do not add claims.

## 1. Hero and demo

**Headline:** An AI analyst that has to pass its own audit

**Text:** It finds groups of people who rarely reply to a mailing, so a company can stop writing to them. Then a separate reviewer tries to prove the finding wrong. Plant a mistake and see if it gets caught.

**Question:** What should go wrong? The seven choices, their explanations and the fix button labels are in `FAULTS` in the engine.

**Verdict lines**
- Approve: Every check passed and a person has signed off.
- Approve with changes, nothing failed: The numbers hold up. A fair-lending review is still needed before anyone uses this.
- One or more failed: Say how many, then list them first.
- No real pattern, chance test failed: The rules look convincing, but random data does as well. The right move is to stop here.

**Sign-off box:** A person has signed off the fair-lending review

**Run memory:** The skill reads its past runs before starting, so it can say what changed. This is the log for your visit.
Columns: run, planted fault, base rate, best lift, against last run, verdict.

**Small line near the demo:** Made-up records. Runs in your browser.

## 2. The problem

**Heading:** Most mail goes to people who will never answer

In direct mail, only a few people in every hundred reply, and often far fewer. Every letter to someone who won't is wasted money.

Analysts look for groups worth skipping by hand: explore the data, guess a rule, test it, repeat. That is slow, it misses combinations of traits, and one bad column can quietly ruin the answer.

A good segment has a rule you can read, a response rate well below normal, enough people to matter, and the same behaviour in every mailing.

## 3. How it works

**Heading:** Claude plans and explains. Code does the maths.

The skill is a set of written instructions for Claude Code plus small Python tools. The agent never makes up a statistic: every number is read from a file that a tool wrote.

| Step | What happens | File |
|---|---|---|
| Write the run spec | Claude inspects the data and dictionary, then proposes the outcome, the columns to use and the ones to ban. A person confirms. | `config.json` |
| Cut on one trait | Shallow decision trees find where each trait splits the population. This sets the base rate. | `tree_cuts.py`, scikit-learn |
| Search combinations | A beam search tests rules of up to three conditions and ranks them by distance from the base rate, weighted by size. | `subgroup_search.py`, pysubgroup |
| Check every mailing | Each top rule must stay below the base rate in every mailing wave. | `stability.py` |
| Ask what drives it | A boosted model and SHAP values rank which traits move the outcome. | `drivers.py`, SHAP |
| Review independently | A second skill audits the files without re-running anything. | `segment-discovery-reviewer` |

## 4. The tests

**Heading:** Twelve tests stand between a result and a decision

Eleven are adapted from the reviewer skill. The chance test was added for this demo.

Names, what each catches and how the demo decides are in `TESTS`. Let the visitor click a test to plant the matching fault, where one exists: `leak`, `codes`, `copies`, `waves` (fault `unstable`), `report` (fault `typo`) and `luck` (fault `noise`).

## 5. What is in the project

**Heading:** Five skills, in pairs that check each other

Take this from `project-facts.md`: the five skills, the data-quality review, the memory and archive habits, and the example run spec.

## 6. A new dataset needs a new spec, not new code

Nothing about a particular company or file lives in the tools. The same pipeline can look for churn, fraud or best prospects by changing the outcome and the direction.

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

## 7. Limits

**Heading:** What this demo is, and isn't

All 60,000 records are made up in your browser. Two low-response groups are planted on purpose, so there is a right answer to find. No client name, data or result appears here.

The page is a JavaScript version of the Python pipeline, and no AI model runs in it. It uses equal-sized bands in place of decision trees, checks every combination in place of a beam search, and gets exact SHAP values from a simpler additive model in place of boosted trees.

In the original, the reviewer is Claude following written instructions. Here its checks are fixed rules. The chance test can still be fooled by about one patternless dataset in twenty. Nothing here replaces a compliance team or a live test that keeps mailing a small control group.

## Footer

A personal portfolio demo by Krish Jain, based on work from an AI engineering internship at Zenon Analytics, June to July 2026. Not an official company page.

Links: https://github.com/Krish-jain20 and https://linkedin.com/in/krish-jain-a44477284. No phone number or email.

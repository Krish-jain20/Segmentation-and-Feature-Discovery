# Project facts

What the original project contains, with client details removed. Only claims listed here are backed by its files.

## Five skills

| Skill | Role | What it does |
|---|---|---|
| `segment-discovery` | Does the work | Writes the run spec, runs the four analysis stages, explains the ranked rules |
| `segment-discovery-reviewer` | Checks it | Audits the files across 12 areas and gives a verdict |
| `dataset-analyzer` | Does the work | Runs a 20-item data review in five phases and writes a report and slides |
| `eda-reviewer` | Checks it | Audits that report for gaps, contradictions and vague advice |
| `business-writing-and-advisory` | Supports | Turns rough analysis into plain business language |

Reviewers never re-run the numbers. They compare the files with each other and point to evidence for every finding.

## Two ways to start

- **Details given:** the user names the outcome and columns, and Claude turns that into a run spec.
- **Cold start:** Claude inspects the file, proposes an outcome and columns, flags leaks, and asks before going on.

## The 20-item data review

1. **Understand:** objective, shape, data dictionary
2. **Quality:** duplicates, missing values, mixed types, inconsistent labels, impossible values, redundant columns
3. **Single columns:** number summaries, category summaries, distribution shape, outliers
4. **Relationships:** correlation, the outcome, pairs of columns, possible new features
5. **Special cases:** trends over time, time-series tests, text. Skipped with a stated reason when they do not apply

## Reviewer findings

Four levels: blocker, major, minor, nit. Three verdicts: approve, approve with required changes, reject. It cannot approve while a blocker is open, and a missing file is itself a finding.

## Working habits

- Memory file: past base rates, rules, drivers and settings, read before each run. Entries over 30 days old are summarised
- Changelog: every run and every change to the tools
- Archive: old outputs are copied before being overwritten, keeping the 30 most recent run dates
- Slides: a six-slide summary built from the result files
- A person accepts or rejects every segment

## Tools used

Claude Code skills, Python, pandas, scikit-learn, pysubgroup, SHAP, Polars, matplotlib, seaborn, python-pptx.

## Not in the files

Do not claim these unless Krish confirms them: a production deployment, automatic retries, MCP, a chance test, an out-of-sample test, measured savings.

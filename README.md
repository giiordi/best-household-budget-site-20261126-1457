# Hearth

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/giiordi/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/giiordi/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A little clarity. A lot more possibility. **Hearth** is a warm, private household budget site for the fictional Rivera Household, starting in November 2026. Plan monthly budgets, keep a transaction ledger, save toward meaningful goals, and find patterns in everyday spending.

## Run locally

Use Node 22.18+ (or a newer Node release) with built-in TypeScript support. No dependencies or build step.

```sh
node serve.ts
```

Open http://localhost:8080. To choose another port, run `node serve.ts --port 8081`.

## What’s inside

- **Overview:** live income, spending, remainder, and savings rate; original SVG charts; budgets, upcoming bills, and recent transactions.
- **Transactions:** add, edit, delete, search, month/category/type filters, and an all-history running balance.
- **Budgets:** reusable monthly category limits, inline editing, over-budget warnings, and new budgets.
- **Categories:** custom names and colors; deleting re-files related transactions and bills to Uncategorized.
- **Savings goals:** three seeded goals, custom goals, and contributions. Goal balances are tracked separately and do not move money or create expenses.
- **Insights:** month comparisons, category rankings, biggest expenses, computed observations, and a real CSV download for the selected month.
- **Settings:** household name, display currency symbol, JSON backup/restore, and demo reset.

All amounts begin in USD. Changing the symbol changes display only; there is no currency conversion. Savings rate is `(income − expenses) / income`, not the goal contribution rate. November demo transactions run through November 26; comparisons with complete past months are labeled accordingly. Bills marked paid become an expense dated on their due date.

The static app makes no network requests beyond loading its own local files. It uses a system font stack, hand-drawn SVGs, no dependencies, no cookies, no analytics, and no service worker. Household data uses exactly one localStorage key: `hearth-household-v1`. Clear browser storage to remove it, or use Settings to export a portable backup. No bank accounts or financial services are connected.

## Package the entry

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The default output directory is `/output`. `main.ts` copies `app/` and `screenshots/` and invokes the unchanged `buildDossier` library. The local side supplies actual screenshots; this repository intentionally leaves `screenshots/` empty. Since the official library refuses an empty screenshot directory, packaging without captures writes a deterministic **preview dossier** marked `awaiting-local-screenshots` (not a submission dossier). After real PNG/JPEG screenshots are supplied, running the same command automatically produces the official `makefun/dossier/v1` dossier. No placeholder screenshot is generated.

## File guide

| File | Purpose |
| --- | --- |
| `app/index.html` | Accessible navigation and application shell |
| `app/style.css` | Responsive green, cream, and amber visual system |
| `app/main.js` | Hash routes, forms, controls, and downloads |
| `app/store.js` | Validated local persistence and all data mutations |
| `app/data.js` | Deterministic, fictional household seed data |
| `app/format.js` | Escaping, dates, amounts, CSV encoding, downloads |
| `app/charts.js` | Editable-source SVG donut and six-month bar charts |
| `app/views.js` | Seven complete page renderers and dialog forms |
| `app/favicon.svg` | Original Hearth flame mark |
| `main.ts` | Reproducible output packaging and dossier creation |
| `serve.ts` | Dependency-free local static server |

<sub>Entered on [make.fun](https://make.fun/?ref=v0wjehd6&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>

# Weekly Monday AEO Growth Loop Playbook (`yoloabdo.com`)

Implements the 6-step Answer Engine Optimization (AEO) feedback loop using Google's official Search Console MCP (`https://searchconsole.googleapis.com/mcp`, `scope: "GENERATIVE_AI"` + `"OVERALL"`) cross-referenced with dev-filtered GA4 (`properties/529384107`).

## Components
- **T3 Code MCP server:** `google-search-console` -> `/Users/abdoelrhman/.local/bin/gsc-mcp-bridge` (read-only service account `~/.config/gcloud/sajda-ga4.json`, scope `webmasters.readonly`, `siteFullUser` on `sc-domain:yoloabdo.com`).
- **Pull & evaluator script:** `scripts/aeo-report.py` (excluded from live GitHub Pages via `_config.yml`).
- **Experiment log:** `seo/aeo-experiments.json` (source of truth) + `seo/aeo-experiments.md` (rendered table).
- **Baseline snapshot:** `seo/aeo-baseline-2026-12-25.md`.

## Weekly 6-Step Monday Runbook
1. **Pull fresh SEO + AEO + GA4 data:**
   ```sh
   uv run scripts/aeo-report.py --md-out seo/aeo-weekly-$(date +%Y-%m-%d).md
   ```
   (Use the `google-search-console` MCP tools `sites_list` and `query` for ad hoc drilldowns by `COUNTRY`, `DEVICE`, `BRANDED_CLASSIFICATION`, or `QUERY` on `OVERALL` scope. Note: `GENERATIVE_AI` omits `QUERY` and `position`.)
2. **Score active experiments:**
   - Check every experiment in `seo/aeo-experiments.json` at `>= 14d` and `>= 28d` elapsed.
   - Pass `--record-checkin` to append a dated snapshot to `seo/aeo-experiments.json` and regenerate `seo/aeo-experiments.md`.
   - Record concise `win` / `flat` / `loss` takeaways under `learnings` once `>= 28d` elapsed.
3. **Spot shifts & commercial gaps:**
   - Flag high-converting app pages (`app_store_click` or portfolio revenue > $0) losing AI or overall visibility (`cur_28d < prev_28d`).
   - Flag calibrated high-AI zero-click / low-CTR pages (`>= 10` AI impressions, `0` clicks or `< 2.0%` CTR).
   - Check open PRs (`gh pr list --repo Abdo-codes/abdo-codes.github.io --state open`) to keep file ownership disjoint.
4. **Fact-check before editing:**
   - Verify live App Store versions (`https://itunes.apple.com/lookup?id=<app-id>&country=us`) and `origin/main` source (`docs/PRODUCT.md`, StoreKit, access policies) in `~/Developer/side/<App>`.
   - Never advertise unshipped branches or disabled feature flags, and avoid hardcoded currency prices.
5. **Ship a small, single-purpose draft PR against `gh-pages`:**
   - Edit 1–3 priority pages (answering missing buying questions, adding comparison tables, FAQ + `FAQPage` JSON-LD, syncing `llms.txt` / `llms-full.txt`).
   - Verify: `node scripts/check-seo.mjs`, `SITE=https://yoloabdo.com node scripts/internal-link-graph.mjs > /dev/null`, `node scripts/check-tracking.mjs`, and 390px mobile layout (0px horizontal overflow).
   - Open as a **draft PR** against `gh-pages` (never push directly to `gh-pages`, never merge without review).
6. **Log the new cohort:**
   - Append the new PR's pages and exact pre-change 28d baseline metrics to `seo/aeo-experiments.json`.

## Recurring `schedule_task` Payload (Enabled)
- **Task ID:** `scheduled-task:70238579-7e34-4ee0-897b-4e0c9cd57027`
- **Next run:** `2026-12-28T08:00:00.000Z` (Monday `09:00` CET, `weekdays: [1]`, `freshSession: true`, `bindToCurrentThread: false`)
```json
{
  "title": "Weekly Monday AEO & SEO Growth Loop (yoloabdo.com)",
  "enabled": true,
  "freshSession": true,
  "bindToCurrentThread": false,
  "schedule": {
    "type": "fixed_time",
    "timeOfDay": "09:00",
    "weekdays": [1]
  },
  "prompt": "Run the weekly Monday AEO growth loop for yoloabdo.com per seo/aeo-playbook.md: (1) pull fresh GSC GENERATIVE_AI + OVERALL and dev-filtered GA4 data via `uv run scripts/aeo-report.py --record-checkin --md-out seo/aeo-weekly-$(date +%Y-%m-%d).md`, (2) flag high-converting pages losing visibility and score experiments >=14d/>=28d in seo/aeo-experiments.json, (3) check open PRs on Abdo-codes/abdo-codes.github.io for disjoint ownership, (4) fact-check top 1-2 opportunities against live App Store + origin/main in ~/Developer/side/<App>, (5) prepare one small draft PR against gh-pages passing check-seo.mjs, internal-link-graph.mjs, check-tracking.mjs, and 390px mobile check (never merge without review, never push directly to gh-pages), and (6) reply with a 3-5 bullet mobile TL;DR."
}
```

# AEO Experiment Log (`yoloabdo.com`)

Source of truth: [aeo-experiments.json](aeo-experiments.json) · Schema v1 · Baseline window: `2026-11-26..2026-12-23`

## Verdict Rubric
- **win**: Follow-up 28d shows higher AI clicks, higher GA4 `app_store_click`, or `>= +25%` (min `+10`) AI impressions without losing overall clicks.
- **flat**: Noise-level movement inside the expected band after 28d.
- **loss**: Follow-up 28d drops `>= 30%` AI impressions with flat/lower clicks or conversions.
- **monitoring**: Fewer than 14 days elapsed since ship date (do not declare a verdict early).

## Experiments

| ID | Cohort | Route | Shipped | Baseline AI (28d) | Baseline OV (28d) | Baseline GA4 (28d) | Status | Next Check | Latest Follow-up |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `c1-wifi-guide-en` | Cohort 1 (PR #185) | `/blog/share-wifi-qr-code-iphone/` | 2026-12-23 | 510i / 5c (1.0%) | 1369i / 6c @6.2 | 48s / 2 ASC | monitoring | 2027-01-06 | 2026-12-28: AI 645i/5c, OV 1720i/5c, ASC 2 (monitoring) |
| `c1-wifi-guide-ar` | Cohort 1 (PR #185) | `/blog/share-wifi-qr-code-iphone/ar/` | 2026-12-23 | 104i / 1c (1.0%) | 326i / 3c @6.0 | 8s / 0 ASC | monitoring | 2027-01-06 | 2026-12-28: AI 110i/1c, OV 349i/4c, ASC 0 (monitoring) |
| `c1-offline-games-ar` | Cohort 1 (PR #179/#185) | `/blog/best-offline-adfree-iphone-games/` | 2026-12-22 | 155i / 1c (0.6%) | 762i / 19c @8.5 | 28s / 3 ASC | monitoring | 2027-01-05 | 2026-12-28: AI 177i/1c, OV 891i/20c, ASC 3 (monitoring) |
| `c1-100-kb-swings` | Cohort 1 (PR #185) | `/blog/100-kettlebell-swings-a-day/` | 2026-12-23 | 55i / 1c (1.8%) | 464i / 1c @16.6 | 2s / 0 ASC | monitoring | 2027-01-06 | 2026-12-28: AI 98i/2c, OV 589i/2c, ASC 0 (monitoring) |
| `c1-wifi-generator` | Cohort 1 (PR #185) | `/wifi-qr/generator/` | 2026-12-23 | 2i / 0c (0.0%) | 165i / 0c @38.3 | 3s / 0 ASC | monitoring | 2027-01-06 | 2026-12-28: AI 2i/0c, OV 132i/0c, ASC 0 (monitoring) |
| `c1-apps-dir` | Cohort 1 (PR #185) | `/apps/` | 2026-12-23 | 0i / 0c (0.0%) | 26i / 1c @7.5 | 25s / 2 ASC | monitoring | 2027-01-06 | 2026-12-28: AI 0i/0c, OV 26i/1c, ASC 2 (monitoring) |
| `c1-hourglass` | Cohort 1 (PR #179) | `/hourglass/` | 2026-12-22 | 5i / 2c (40.0%) | 23i / 2c @7.7 | 15s / 0 ASC | monitoring | 2027-01-05 | 2026-12-28: AI 7i/2c, OV 35i/2c, ASC 0 (monitoring) |
| `c2-sajda-en` | Cohort 2 (AEO Loop PR) | `/sajda/` | 2026-12-25 | 7i / 0c (0.0%) | 51i / 0c @9.3 | 10s / 1 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 9i/0c, OV 54i/0c, ASC 1 (monitoring) |
| `c2-sajda-ar` | Cohort 2 (AEO Loop PR) | `/sajda/ar/` | 2026-12-25 | 2i / 0c (0.0%) | 28i / 0c @7.0 | 0s / 0 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 2i/0c, OV 33i/0c, ASC 0 (monitoring) |
| `c2-quran-tv-compared` | Cohort 2 (AEO Loop PR) | `/blog/quran-apps-apple-tv-compared/` | 2026-12-25 | 25i / 1c (4.0%) | 79i / 2c @7.7 | 3s / 0 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 26i/1c, OV 78i/2c, ASC 0 (monitoring) |
| `c2-swingcoach-en` | Cohort 2 (AEO Loop PR) | `/swingcoach/` | 2026-12-25 | 12i / 2c (16.7%) | 23i / 2c @9.0 | 8s / 3 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 13i/2c, OV 24i/2c, ASC 3 (monitoring) |
| `c2-swingcoach-ar` | Cohort 2 (AEO Loop PR) | `/swingcoach/ar/` | 2026-12-25 | 0i / 0c (0.0%) | 0i / 0c  | 0s / 0 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 0i/0c, OV 0i/0c, ASC 0 (monitoring) |
| `c2-swingcoach-vs` | Cohort 2 (AEO Loop PR) | `/swingcoach/vs-kettlebell-apps/` | 2026-12-25 | 11i / 0c (0.0%) | 36i / 0c @10.7 | 5s / 0 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 16i/0c, OV 46i/0c, ASC 0 (monitoring) |
| `c2-wifi-qr-en` | Cohort 2 (AEO Loop PR) | `/wifi-qr/` | 2026-12-25 | 2i / 0c (0.0%) | 61i / 0c @32.8 | 5s / 0 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 2i/0c, OV 57i/0c, ASC 0 (monitoring) |
| `c2-wifi-qr-ar` | Cohort 2 (AEO Loop PR) | `/wifi-qr/ar/` | 2026-12-25 | 0i / 0c (0.0%) | 3i / 0c @8.0 | 0s / 0 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 0i/0c, OV 3i/0c, ASC 0 (monitoring) |
| `c2-airbnb-wifi-sign` | Cohort 2 (AEO Loop PR) | `/wifi-qr/airbnb-wifi-sign/` | 2026-12-25 | 31i / 0c (0.0%) | 187i / 0c @13.0 | 3s / 0 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 36i/0c, OV 203i/1c, ASC 0 (monitoring) |
| `c2-baba-abdo-ar` | Cohort 2 (AEO Loop PR) | `/baba-abdo/` | 2026-12-25 | 1i / 0c (0.0%) | 6i / 0c @4.0 | 11s / 5 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 1i/0c, OV 4i/0c, ASC 5 (monitoring) |
| `c2-baba-abdo-en` | Cohort 2 (AEO Loop PR) | `/baba-abdo/en/` | 2026-12-25 | 11i / 1c (9.1%) | 42i / 1c @9.6 | 11s / 2 ASC | monitoring | 2027-01-08 | 2026-12-28: AI 16i/1c, OV 49i/1c, ASC 2 (monitoring) |
| `c3-pomodoro-guide` | Cohort 3 (Weekly AEO PR) | `/blog/why-pomodoro-technique-works/` | 2027-01-02 | 113i / 1c (0.9%) | 329i / 1c @8.2 | 9s / 0 ASC | monitoring | 2027-01-16 | — |
| `c3-quran-tv-compared-ar` | Cohort 3 (Weekly AEO PR) | `/blog/quran-apps-apple-tv-compared/ar/` | 2027-01-02 | 7i / 1c (14.3%) | 14i / 1c @5.7 | 2s / 0 ASC | monitoring | 2027-01-16 | — |
| `c4-hotspot-qr` | Cohort 4 (CTR & Wi-Fi 2.4 PR) | `/blog/iphone-personal-hotspot-qr-code/` | 2027-01-02 | 222i / 2c (0.9%) | 994i / 3c @6.8 | 9s / 0 ASC | monitoring | 2027-01-16 | — |
| `c4-xcode-deriveddata` | Cohort 4 (CTR & Wi-Fi 2.4 PR) | `/blog/xcode-deriveddata-safe-to-delete/` | 2027-01-02 | 100i / 0c (0.0%) | 828i / 1c @10.8 | 5s / 0 ASC | monitoring | 2027-01-16 | — |
| `c4-git-worktree-remove` | Cohort 4 (CTR & Wi-Fi 2.4 PR) | `/blog/git-worktree-remove-keep-branch/` | 2027-01-02 | 45i / 0c (0.0%) | 626i / 3c @17.4 | 15s / 0 ASC | monitoring | 2027-01-16 | — |
| `c4-wifi-es` | Cohort 4 (CTR & Wi-Fi 2.4 PR) | `/blog/compartir-wifi-qr-iphone/` | 2027-01-02 | 17i / 0c (0.0%) | 130i / 1c @7.8 | 2s / 0 ASC | monitoring | 2027-01-16 | — |
| `c4-wifi-iphone-android` | Cohort 4 (CTR & Wi-Fi 2.4 PR) | `/blog/share-wifi-password-iphone-to-android/` | 2027-01-02 | 1i / 0c (0.0%) | 5i / 0c @5.2 | 15s / 0 ASC | monitoring | 2027-01-16 | — |

## Accumulated Learnings

- **2026-12-25 (baseline)**: Google generative AI (AI Overviews + AI Mode) already accounts for 19.3% of total search impressions (1,629 / 8,433) and 34.7% of total clicks (33 / 95) in the 2026-11-26..2026-12-23 window.
- **2026-12-25 (baseline)**: chatgpt.com / ai-assistant is the #2 discovery source in GA4 (14 sessions, 11 engaged, 78.6% engagement rate), behind only google / organic (88 sessions, 54 engaged).
- **2026-12-25 (baseline)**: Commercial pages lag far behind editorial blog posts in AI visibility: /baba-abdo/ converts at 45.5% (5 ASC/11 sess) with only 1 AI impression while /blog/best-cooking-games-iphone-offline-arabic/ gets 193 AI impressions; /sajda/ generates the #1 app revenue ($40.54/28d) with only 7 AI impressions.
- **2026-12-25 (baseline)**: Calibrate low-click AI threshold to >= 10 AI impressions on yoloabdo.com (only 1 page exceeds 500 AI impressions today: /blog/share-wifi-qr-code-iphone/ at 510i/5c).

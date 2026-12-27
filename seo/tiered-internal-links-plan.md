# Tiered internal links for yoloabdo.com

Audit date 2026-12-27 · Base `origin/gh-pages` at `a2d1b15` · [Strategy](https://x.com/SearchForRyan/status/2136773531077599253)

## 1. Establish the baseline

Requested 2025-08-27 through 2026-12-26 inclusive from Search Console for
`sc-domain:yoloabdo.com`, Web, final data, using read-only access. The only dates
returned were 2026-10-26 through 2026-12-25 (61 days). Earlier demand is unknown.

- Daily property rows total 10,025 impressions and 114 clicks (1.14% CTR).
- 127 page rows total 10,225 impressions and 114 clicks. Multiple URLs can share a search result.
- 628 query × page rows cover 573 queries across 55 URLs, 2,124 impressions and 10 clicks.
  Of these, 399 rows averaged positions 4–20 inclusive (1,471 impressions, 10 clicks).
  Privacy filtering and aggregation make the query sample incomplete. Use the page pull for CTR.
- GA4 web property 529384107 returned 1,262 sessions summed by landing page for the requested
  window. The existing report's filters exclude Weesp, localhost, loopback and generic NL mobile
  simulators. Review-city traffic appeared in 19 city/session counts and may include normal visitors.
  Treat automated traffic as a further limitation. All channels are included.
- Landing-page event counts were 52 `app_store_click`, 10 `guide_app_click`, 3 `home_catalog_click`
  and 3 `wifi_qr_generated`. Sessions starting on the Arabic offline-games guide accounted for
  six guide clicks and four store clicks across 28 sessions. The English iPhone Wi-Fi guide had
  one and two across 61 sessions. These events can repeat or happen later in a session.
  They establish neither unique conversions nor installs. Keep raw exports outside the repository.

## 2. Crawl and measurement

Run from the root with Node and jq. The second command produces the complete route map.
The older snapshots under `seo/` predate this audit.

```sh
SITE=https://yoloabdo.com node scripts/internal-link-graph.mjs > /tmp/yolo-links.json
jq -r '.pages | sort_by(.route)[] | [.tier,.cluster,.route,.contextualInbound,.distinctAnchors] | @tsv' /tmp/yolo-links.json
jq '.downwardLinks, .orphanPages, .blogUpper40' /tmp/yolo-links.json
```

All 164 HTML files were checked. The graph excludes the 404 response, leaving 163 routes.
All 125 sitemap URLs resolve and have a tier. The other 38 are support, privacy, credits,
the daily challenge entry and the embedded hotspot helper. Counts exclude nav and footer.
Each page lists inbound sources and individual outbound targets, anchors and link types.

Both columns use the new definitions on the same base and candidate HTML. To reproduce the
base, export the HTML from `a2d1b15` to an empty directory and run the candidate graph script
by absolute path with that directory as the working directory.

| Measure | Base | Candidate |
|---|---:|---:|
| Distinct internal source → destination pairs, including listings | 1,045 | 976 |
| Tier 3 → Tier 2 editorial pairs | 45 | 68 |
| Tier 3 missing a hub in its topic | 23 | 0 |
| Tier 2 missing a product in its topic | 0 | 0 |
| Tier 2 or 3 cross-topic lateral anchors | 13 | 0 |
| Tier 1 → Tier 3 editorial anchors | 146 | 98 |
| Tier 1 → Tier 2 editorial anchors | 49 | 18 |
| Tier 2 → Tier 3 editorial anchors | 31 | 0 |
| Blog posts with a Tier 1 link in the first 40% | 75/77 | 77/77 |
| Legacy upper-40% failures | 0 | 0 |
| Zero-inbound routes including utilities | 14 | 14 |
| Tier 1 routes below three inbound sources | 12 | 12 |

Fewer total links are expected after removing product-page blog grids. The Egyptian games
and ad-free kids guides each gained five sources (4 to 9). The swing comparison went
from 5 to 6. Watch the 100-swings article (5 to 3) and iPhone Wi-Fi guide (14 to 13)
for loss of discovery. No supporting post dropped below two sources.

## 3. Tier map and GSC overlay

Tier 1 covers product destinations including interactive experiences and localized variants.
Tier 2 covers navigational indexes, tools, station directories, comparisons and high-intent
guides. Tier 3 covers supporting articles, stories and release notes. The print tutorial
serves a task despite its release history. The 100-swings plan supports the counter comparison.
See [route rules](../scripts/link-tiers.mjs) for the full guide list and locale handling.

The old 34 money routes mixed nine hubs with 25 primary destinations. The new 37 primary
routes add nine Sajdah locales, AutoTheorie NL, LugTune and Kashfna. CalmWave (3 sources)
and Autobees Complete (5) remain primary. Autobees had 30 impressions and one click.
AutoTheorie NL and LugTune each had two impressions. No page row appeared for CalmWave or
Kashfna. Their classification follows product purpose, independent of recorded demand.

The table assigns each query-page pair to its landing topic. Page position is impression
weighted. The last column counts disclosed query impressions at positions 4–20.
A dash means no returned row. Indexes include home, apps and blog.

| Topic | T1 / T2 / T3 | Page impressions | Clicks | CTR | Position | Query impressions / in reach |
|---|---|---:|---:|---:|---:|---:|
| Wi-Fi sharing | 2 / 11 / 5 | 3,296 | 13 | 0.39% | 9.85 | 665 / 394 |
| Mac and developer tools | 2 / 6 / 1 | 2,501 | 11 | 0.44% | 14.77 | 319 / 196 |
| Games, coloring and koshary | 8 / 6 / 22 | 2,376 | 64 | 2.69% | 9.25 | 746 / 648 |
| Kettlebell | 2 / 1 / 6 | 635 | 6 | 0.94% | 15.16 | 226 / 102 |
| Quran and radio | 13 / 5 / 13 | 605 | 10 | 1.65% | 8.19 | 67 / 54 |
| Focus | 1 / 1 / 1 | 210 | 2 | 0.95% | 9.01 | 20 / 18 |
| Indexes | 0 / 3 / 0 | 131 | 4 | 3.05% | 8.67 | 18 / 10 |
| Vaccination | 2 / 2 / 0 | 81 | 4 | 4.94% | 8.86 | 19 / 13 |
| Scoring | 1 / 1 / 2 | 80 | 0 | 0% | 9.31 | 2 / 1 |
| Driving | 2 / 1 / 0 | 58 | 0 | 0% | 10.90 | 31 / 29 |
| Surfing | 1 / 0 / 0 | 16 | 0 | 0% | 20.75 | 8 / 3 |
| Drum tuning | 1 / 0 / 0 | 2 | 0 | 0% | 5.00 | — |
| Contractions | 1 / 1 / 0 | — | — | — | — | — |
| Finance | 1 / 0 / 0 | — | — | — | — | — |
| Utilities and unmapped URLs | — | 234 | 0 | 0% | 7.00 | 3 / 3 |

Investigate `/Abdo-codes/` (168 impressions) and `/stampt/` (7) separately.
Neither has a current HTML destination. Confirm intent before considering redirects.

### Watch list

The screen is ≥200 page impressions and CTR below 1%. Counts are impressions / clicks.
Priority goes to results already near page one. Internal links alone cannot predict snippet CTR.

| Page | Impressions / clicks | CTR | Position |
|---|---:|---:|---:|
| iPhone Wi-Fi QR guide | 1,651 / 6 | 0.36% | 6.45 |
| Git worktree removal | 862 / 5 | 0.58% | 19.52 |
| Xcode DerivedData | 850 / 1 | 0.12% | 13.01 |
| 100 swings a day | 538 / 2 | 0.37% | 15.77 |
| iPhone hotspot | 384 / 1 | 0.26% | 6.90 |
| Arabic iPhone Wi-Fi QR | 336 / 3 | 0.89% | 6.04 |
| Keep Mac awake | 267 / 1 | 0.37% | 18.34 |
| Airbnb WiFi card | 248 / 2 | 0.81% | 12.45 |
| Git branch in use | 223 / 1 | 0.45% | 6.98 |
| Spanish Wi-Fi guide | 222 / 0 | 0% | 8.62 |
| Koshary recipe | 209 / 1 | 0.48% | 22.85 |
| Wi-Fi QR generator | 207 / 0 | 0% | 35.73 |

## 4. Demand and page ownership

Use GSC as the demand signal. Each example below names the existing owner and next step.
No third-party volume estimates were substituted.

- **Wi-Fi.** “airbnb wifi card” reached 64 impressions at 17.64 on `/wifi-qr/airbnb-wifi-sign/`
  versus 15 at 40.33 on the app page. Send host queries to the card guide and creation intent
  to `/wifi-qr/generator/`. The iPhone-to-Android hotspot query appeared on the general guide
  (13 at 8.08) and the dedicated hotspot guide (5 at 2). Link to the dedicated answer early.
- **Developer tools.** “cannot delete branch used by worktree” had 20 at 15.4 on the general
  removal guide and 9 at 7.78 on the error guide. Keep the specific error there. Send multiple
  checkouts to `clean-up-codex-claude-worktrees`, Xcode caches to `xcode-deriveddata-safe-to-delete`
  and overnight builds to the awake guide and Nightcap comparison. SwiftUI uses a Settings example.
- **Games.** “ألعاب_بدون نت 2026” had 256 impressions, four clicks and position 9.45.
  Keep the offline comparison as the broad entry. Egyptian dialect, travel, size, cooking and
  parent checks each have their own guide. Recipes lead to the cooking comparison and Baba Abdo.
- **Kettlebell.** “100 kettlebell swings a day for a month results” had 66 at 14.26.
  Keep the results and plan together. “motion sensor vs kettlebell” had 15 at 4.47.
  Send device choice to `/swingcoach/vs-kettlebell-apps/`.
- **Other topics.** Quran TV intent belongs to the bilingual comparison, radio discovery to
  the station directories and Hona guide. Use the Saudi and Gulf schedules, 5-1-1 guide,
  Pomodoro methods guide, Tally scorekeeper guide and Drive Town exam guide for their tasks.
  Keep surfing, tuning and finance on the product until distinct demand emerges.
  Route branded navigation through the existing indexes.

### Proposed pages only

| Candidate | Tier | Evidence and publication condition |
|---|---|---|
| `/wifi-qr/logo-print-check/` | 2 | “wifi qr code generator with logo” had 17 at 56.29. First test a scan-legibility section on the generator. Build a separate print check only if a distinct testing task emerges. |
| `/blog/git-worktree-prune-dry-run/` | 3 | “git worktree prune” had 10 at 27.7. Expand the existing removal section first. Split only if stale metadata questions recur. Link to cleanup and DiskSage. |
| `/blog/kettlebell-swing-volume/` | 3 | “how many kettlebell swings should i do” had 27 at 32.33. Test the existing how-many section first. Require independent fitness review and a distinct audience before publishing. |

## 5. Semantic matching and enforcement

No cached sentence model was available. Ran local scikit-learn TF-IDF and truncated SVD on
the 125 indexed base routes in sorted order. Strip script, style, SVG, nav, noscript and footer.
Combine title ×4, H1–H3 ×2, article or main text and the top 12 disclosed queries by impressions
×3. Use word unigrams and bigrams, sublinear TF, English stop words, minimum document frequency
2, maximum 70%, 48 components, seed 42, then normalize and rank by cosine similarity.

Examples include iPhone QR ↔ missing QR option (0.97), agent cleanup ↔ Git branch error (0.99),
offline games ↔ cooking comparison (0.90), and 100 swings ↔ SwingCoach 1.5 (0.91).
Review suggestions for task and language. The release template alone made Capybara 1.5 and
Wi-Fi QR 1.7 look related (0.58). Replace that recommendation with a game guide. Mark
cross-language links explicitly. The checked-in topic rules preserve those decisions offline.

- Tier 3 links to a same-topic Tier 2 page and can link to peers in that topic.
  Tier 2 links to a same-topic product and can link to peer resources. Avoid forced links
  where no useful peer exists. Every blog article must link directly to Tier 1 by 40%
  of its chrome-stripped HTML length. The previous mixed-target metric remains available.
- Remove downward editorial links. Preserve navigation, footer, legal, author and index links,
  portfolio selectors and functional actions for QR generation, station browsing and in-game help.
  The graph distinguishes listing and tool links. Topic checks apply to guide and article peers.
- `check-seo.mjs` fails on new downward links, missing upward paths, missing topics and
  cross-topic guide/article peers. The temporary per-pair limits in `deferredLimit` reject
  additional copies. Remove each allowance with its corresponding cleanup.

## 6. Product accuracy and collision boundaries

Checked relevant app source at `origin/main`. DiskSage `2c665c0` gates worktrees outside the
Mac App Store build. Name the Homebrew edition. Wi-Fi QR `e1f2b7b` uses SiblingApps in Settings
and a first-run entitlement gate. Avoid a universal free-printing promise. SwingCoach `9d22767f`
supports the camera and watch comparison. No pricing, version or release rollout updates here.
Kashfna had no remote main branch to substantiate new claims. Keep its classification structural.

- **#182** owns `nightcap-awake/*`. Defer two editorial references to the comparison and overnight guide.
- **#189** owns `apps/*`, home, `sajda/*`, ColorTalk English, Tally, Tateemi root, English and support,
  both vaccination articles, the brand reference and both llms files. Defer 101 Sajdah, five ColorTalk,
  six Tally and two Tateemi downward anchors. Recheck all localized versions after landing.
  Add Kashfna to the catalog and home after confirming availability. Review localized Sajdah
  discovery from comparison and catalog pages. Kashfna and nine secondary Sajdah locales have
  zero contextual sources. AutoTheorie NL and LugTune each have two. Avoid unrelated filler links.
- **#190** owns Tally, Tateemi and Wi-Fi QR privacy pages. Keep them outside editorial tiers.
  There are no proposed link changes to these legal pages.

## 7. Tier 2 backlink playbook

| Destination | Relevant editor | Useful material to offer |
|---|---|---|
| Airbnb sign guide and generator | Independent host associations and guest-book template maintainers | Printable guest card, test scan and guest-network privacy checklist |
| Git cleanup guide | Developer newsletters, Git troubleshooting lists and coding-agent workflow maintainers | Reproducible ignored-file and branch safety examples, with dry-run commands |
| Offline Arabic game comparison | Arabic family-tech editors and travel resource curators | Dated airplane-mode test table with ads and purchase distinctions |
| Swing counter comparison | Independent kettlebell coaches and equipment reviewers | Transparent phone, watch and sensor setup comparison with limitations |

Qualify each referring page manually for relevance, currency and editorial independence.
Check for an existing link and verify the example before suggesting a citation. Disclose ownership,
let editors choose anchor text, avoid paid exchange and bulk outreach. Record referring URL,
target, date first seen, live status and referral engagement. No outreach was sent.

## 8. Manual monitoring every 14 days

1. After deployment, record the live SHA and date. Wait for 14 complete post-deploy GSC days.
   Use the latest final date D and compare [D−13, D] with [D−27, D−14]. Mark mixed deployment
   windows and major releases. Repeat the crawl and run both repository checks.
2. With read-only Search Analytics, run separate `date`, `page`, and `query,page` Web requests
   for each interval, `dataState=final`, `rowLimit=25000`. Increment `startRow` by returned rows
   until a short batch. Join by canonical pathname and retain unmatched URLs separately.
   Compute CTR as sum(clicks) / sum(impressions) and weight position by impressions.
3. Repeat GA4 `landingPage` × sessions and engaged sessions, then `landingPage,eventName`
   × eventCount with the same dev filter. Use `pagePath,eventName` separately to locate clicks.
   Compare Google organic sessions separately from all channels. Keep event counts separate
   from engaged sessions and purchases. Track new editorial referring domains per Tier 2 URL.
4. Escalate new orphans, lost primary links, upward gaps or unexpected downward links immediately.
   Review same-query destinations in positions 4–20. Flag CTR under 1% at ≥200 impressions
   or a ≥20% loss of organic landing sessions at ≥50 prior sessions for two consecutive windows.
   Inspect position, device, language, release timing and indexing before changing copy.
   Keep the first two windows as observation. Avoid causal claims from small samples.

No cron or scheduled job is enabled.

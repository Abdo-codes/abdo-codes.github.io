# Citation tracker for yoloabdo.com

Use this manual check alongside the [weekly AEO report](aeo-playbook.md). It samples two APIs.
Consumer apps may give different answers. Search Console impressions, GA4 visits and installs
are separate measurements. No job is scheduled by the tracker.

## Try it offline

From the repository root with Python 3.11 or newer, run the following commands.
There are no third-party dependencies.

```sh
python3 scripts/citation-tracker.py plan
python3 scripts/citation-tracker.py demo
python3 -B scripts/test_citations.py
```

Open the HTML path printed by `demo`. Its two fictional runs use an in-memory database.
The [prompt list](ai-prompts.md) includes the original 30 questions plus 12 informed by
[Search Console topics](tiered-internal-links-plan.md#4-demand-and-page-ownership).
These are candidate questions, with no measured AI search volume.

## Collect a baseline manually

Only `run` calls paid services. Make the relevant key available through the environment
(`OPENAI_API_KEY` or `PERPLEXITY_API_KEY`). Keep keys out of files and command arguments.
A small English and Arabic sample on both APIs costs up to four requests.

```sh
python3 scripts/citation-tracker.py plan --ids 1,27
python3 scripts/citation-tracker.py run --ids 1,27 --max-requests 4
```

For one provider add `--engine openai` or `--engine perplexity` to both commands.
Omitting `--ids` selects all questions. The full panel currently needs 84 requests.
The cap limits outbound requests only. Token and search charges vary within a request.
The tracker checks all keys and the cap before starting. HTTP or transport errors stop
that API for the run, with no automatic retries. An unusable response skips just that sample.
Any gaps cause exit code 1. Check the report before retrying only the affected IDs and API.

Open the printed HTML path or rebuild an existing report offline.

```sh
python3 scripts/citation-tracker.py report
python3 scripts/citation-tracker.py report --run-id 1 --json
```

History and reports live under `~/.local/state/yoloabdo/citations/`. An optional
`--state /private/path` before the command selects another directory outside the site.
Each sample commits independently to SQLite. Reports retain the prompt, UTC time,
configuration, returned model, exact distinct URLs, matched brand names and error status.
Keep reports private. URLs may contain query parameters. The tracker stores no raw answer
text or API keys. Both requests set `store: false`. Provider retention policies still apply.

## Review changes

Repeat the same selection weekly. Start with **Lost**, then expand a row to compare both
sets of exact URLs. A plus sign marks a newly appearing external host. A host may be a
directory, store, publisher or competitor. Co-occurrence alone cannot establish replacement.

- **OpenAI** uses [Responses web search](https://developers.openai.com/api/docs/guides/tools-web-search/)
  with `gpt-5-mini` by default (override with `--model`). Only final answer `url_citation`
  annotations count after a completed search.
- **Perplexity** uses the [Agent API](https://docs.perplexity.ai/docs/agent-api/tools/web-search)
  with `fast` effort. Inline references such as `[3]` or `[web:3]` map to result IDs.
  Unreferenced results never count. Unresolved IDs make the sample unavailable.
- Each usable answer contributes at most one hit for `yoloabdo.com` or a subdomain.
  A searched answer with no citations is uncited. Text matches use conservative brand
  patterns and can miss aliases or match common words. They never increase the hit count.
- **Baseline**, **gained**, **lost** and **same** compare site presence with the latest
  prior usable answer for the same API, prompt ID, text and requested model or effort.
  Unavailable rows are excluded. Both APIs can change the model behind a name.
  Review the returned models in JSON and repeat surprising changes before acting.

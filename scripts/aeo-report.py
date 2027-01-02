#!/opt/homebrew/bin/uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["google-auth", "google-analytics-data", "requests"]
# ///
"""Weekly AEO/SEO + GA4 report & experiment evaluator for yoloabdo.com.

Queries Google Search Console's official MCP endpoint
(https://searchconsole.googleapis.com/mcp) with GENERATIVE_AI and OVERALL scopes
and cross-references dev-filtered GA4 data (properties/529384107 + portfolio).

Read-only by default. Pass --record-checkin to append a dated follow-up snapshot
to seo/aeo-experiments.json and regenerate seo/aeo-experiments.md.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
from collections import defaultdict
from pathlib import Path
from typing import Any

import requests
from google.analytics.data_v1beta import BetaAnalyticsDataClient
from google.analytics.data_v1beta.types import (
    DateRange,
    Dimension,
    Filter,
    FilterExpression,
    FilterExpressionList,
    Metric,
    RunReportRequest,
)
from google.auth.transport.requests import Request
from google.oauth2 import service_account

MCP_ENDPOINT = "https://searchconsole.googleapis.com/mcp"
DEFAULT_CREDS = "~/.config/gcloud/sajda-ga4.json"
DEFAULT_PROPS = "~/.gemini/config/skills/ga4-portfolio-audit/references/properties.json"
DEFAULT_EXPERIMENTS = "seo/aeo-experiments.json"
DEFAULT_EXPERIMENTS_MD = "seo/aeo-experiments.md"
SITE_URL = "https://yoloabdo.com"
GSC_SITE = "sc-domain:yoloabdo.com"
GA4_SITE_PROPERTY = "properties/529384107"
CONV_EVENTS = [
    "app_store_click",
    "guide_app_click",
    "github_app_click",
    "brew_install_copy",
    "testflight_click",
    "home_catalog_click",
    "wifi_qr_generated",
]
APP_ROUTE_MAP = {
    "Sajdah (QuraanTV)": ["/sajda/", "/sajda/ar/", "/blog/quran-apps-apple-tv-compared/"],
    "SwingCoach": ["/swingcoach/", "/swingcoach/ar/", "/swingcoach/vs-kettlebell-apps/"],
    "Wi-Fi QR": ["/wifi-qr/", "/wifi-qr/ar/", "/wifi-qr/airbnb-wifi-sign/", "/wifi-qr/generator/", "/wifi-qr/vs-canva-etsy/"],
    "Baba Abdo": ["/baba-abdo/", "/baba-abdo/en/"],
    "Tateemi": ["/tateemi/", "/tateemi/en/", "/blog/gulf-vaccination-schedules-2026/"],
    "Hona Elqahra": ["/hona-elqahra/", "/hona-elqahra/ar/"],
    "Hourglass Pomo": ["/hourglass/"],
    "CalmWave": ["/calmwave/"],
    "ColorTalk": ["/colortalk/"],
    "Tally": ["/tally/"],
    "Angry Nona": ["/angry-nona/", "/angry-nona/ar/"],
    "Autobees Complete": ["/autobees-complete/"],
}


class GscMcpClient:
    def __init__(self, creds_path: str) -> None:
        creds = service_account.Credentials.from_service_account_file(
            os.path.expanduser(creds_path),
            scopes=["https://www.googleapis.com/auth/webmasters.readonly"],
        )
        creds.refresh(Request())
        self._headers = {
            "Authorization": f"Bearer {creds.token}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
        }
        self._session = requests.Session()
        self._next_id = 1

    @staticmethod
    def _parse_response_payload(resp: requests.Response) -> dict[str, Any]:
        content_type = (resp.headers.get("content-type") or "").lower()
        if "text/event-stream" in content_type:
            data_lines: list[str] = []
            last_obj: dict[str, Any] | None = None
            for raw_line in resp.text.splitlines():
                line = raw_line.strip()
                if line.startswith("data:"):
                    data_lines.append(line[5:].strip())
                elif line == "" and data_lines:
                    payload = "\n".join(data_lines)
                    data_lines.clear()
                    if payload and payload != "[DONE]":
                        last_obj = json.loads(payload)
            if data_lines:
                payload = "\n".join(data_lines)
                if payload and payload != "[DONE]":
                    last_obj = json.loads(payload)
            if last_obj is None:
                raise ValueError("Empty SSE response from GSC MCP endpoint")
            return last_obj
        return resp.json()

    def call_tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        req_id = self._next_id
        self._next_id += 1
        resp = self._session.post(
            MCP_ENDPOINT,
            json={
                "jsonrpc": "2.0",
                "id": req_id,
                "method": "tools/call",
                "params": {"name": name, "arguments": arguments},
            },
            headers=self._headers,
            timeout=30,
        )
        resp.raise_for_status()
        body = self._parse_response_payload(resp)
        if not isinstance(body, dict):
            raise RuntimeError(f"Unexpected non-object GSC MCP response: {type(body).__name__}")
        if "error" in body:
            raise RuntimeError(f"GSC MCP error: {body['error']}")
        result = body.get("result", {})
        if result.get("isError"):
            raise RuntimeError(f"GSC MCP tool error ({name}): {result.get('content')}")
        sc = result.get("structuredContent")
        if isinstance(sc, dict):
            return sc
        for item in result.get("content", []):
            if item.get("type") == "text" and item.get("text"):
                return json.loads(item["text"])
        return {}

    def query_rows(self, **kwargs: Any) -> list[dict[str, Any]]:
        args = {"siteUrl": GSC_SITE, **kwargs}
        return self.call_tool("query", args).get("rows", [])


def norm_path(url: str) -> str:
    if url.startswith(SITE_URL):
        return url[len(SITE_URL):] or "/"
    return url


def index_by_page(rows: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for r in rows:
        p = norm_path(r["keys"][0])
        out[p] = r
    return out


def make_filter(field: str, *vals: str) -> FilterExpression:
    if len(vals) > 1:
        flt = Filter(field_name=field, in_list_filter=Filter.InListFilter(values=list(vals)))
    else:
        flt = Filter(field_name=field, string_filter=Filter.StringFilter(value=vals[0]))
    return FilterExpression(filter=flt)


def build_dev_filter() -> FilterExpression:
    sim_flt = FilterExpression(
        and_group=FilterExpressionList(
            expressions=[
                make_filter("mobileDeviceModel", "iPhone", "iPad", "TV"),
                make_filter("country", "Netherlands"),
                make_filter("platform", "iOS", "Android"),
            ]
        )
    )
    return FilterExpression(
        not_expression=FilterExpression(
            or_group=FilterExpressionList(
                expressions=[
                    sim_flt,
                    make_filter("city", "Weesp"),
                    make_filter("hostName", "localhost", "127.0.0.1"),
                ]
            )
        )
    )


def ga_query(
    client: BetaAnalyticsDataClient,
    prop: str,
    start: str,
    end: str,
    dims: list[str],
    mets: list[str],
    flt: FilterExpression,
    limit: int = 10000,
) -> list[list[str]]:
    req = RunReportRequest(
        property=prop,
        date_ranges=[DateRange(start_date=start, end_date=end)],
        dimensions=[Dimension(name=d) for d in dims],
        metrics=[Metric(name=m) for m in mets],
        limit=limit,
        dimension_filter=flt,
    )
    resp = client.run_report(req)
    return [
        [v.value for v in row.dimension_values] + [v.value for v in row.metric_values]
        for row in resp.rows
    ]


def pct_delta(cur: float, prev: float) -> str:
    if prev == 0:
        return "new" if cur > 0 else "0%"
    return f"{(cur - prev) / prev * 100:+.0f}%"


def classify_verdict(exp: dict[str, Any], cur_metrics: dict[str, Any]) -> str:
    b = exp.get("baseline", {})
    b_ai_i = b.get("ai_impr", 0)
    b_ai_c = b.get("ai_clicks", 0)
    b_ov_c = b.get("ov_clicks", 0)
    b_asc = b.get("ga_app_store_clicks", 0)

    c_ai_i = cur_metrics["ai_impr"]
    c_ai_c = cur_metrics["ai_clicks"]
    c_ov_c = cur_metrics["ov_clicks"]
    c_asc = cur_metrics["ga_app_store_clicks"]

    if c_ov_c >= b_ov_c and (c_ai_c > b_ai_c or c_asc > b_asc or (c_ai_i >= max(b_ai_i + 10, b_ai_i * 1.25))):
        return "trending_win"
    if c_ai_i < b_ai_i * 0.7 and c_ov_c <= b_ov_c and c_asc <= b_asc:
        return "trending_loss"
    return "flat"


def render_experiments_md(data: dict[str, Any]) -> str:
    lines = [
        "# AEO Experiment Log (`yoloabdo.com`)",
        "",
        f"Source of truth: [aeo-experiments.json](aeo-experiments.json) · Schema v{data.get('schema_version', 1)} · "
        f"Baseline window: `{data['baseline_window']['start']}..{data['baseline_window']['end']}`",
        "",
        "## Verdict Rubric",
        "- **win**: Follow-up 28d shows higher AI clicks, higher GA4 `app_store_click`, or `>= +25%` (min `+10`) AI impressions without losing overall clicks.",
        "- **flat**: Noise-level movement inside the expected band after 28d.",
        "- **loss**: Follow-up 28d drops `>= 30%` AI impressions with flat/lower clicks or conversions.",
        "- **monitoring**: Fewer than 14 days elapsed since ship date (do not declare a verdict early).",
        "",
        "## Experiments",
        "",
        "| ID | Cohort | Route | Shipped | Baseline AI (28d) | Baseline OV (28d) | Baseline GA4 (28d) | Status | Next Check | Latest Follow-up |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for exp in data.get("experiments", []):
        b = exp["baseline"]
        pos = f"@{b['ov_pos']:.1f}" if b.get("ov_pos") else ""
        fu = exp.get("followups", [])
        latest = "—"
        if fu:
            last = fu[-1]
            latest = (
                f"{last['date']}: AI {last['ai_impr']}i/{last['ai_clicks']}c, "
                f"OV {last['ov_impr']}i/{last['ov_clicks']}c, ASC {last['ga_app_store_clicks']} ({last['verdict']})"
            )
        lines.append(
            f"| `{exp['id']}` | {exp['cohort']} | `{exp['route']}` | {exp['shipped_date']} | "
            f"{b['ai_impr']}i / {b['ai_clicks']}c ({b['ai_ctr']*100:.1f}%) | "
            f"{b['ov_impr']}i / {b['ov_clicks']}c {pos} | "
            f"{b['ga_sessions']}s / {b['ga_app_store_clicks']} ASC | "
            f"{exp['status']} | {exp.get('next_checkin_14d', '—')} | {latest} |"
        )

    lines.extend(["", "## Accumulated Learnings", ""])
    for item in data.get("learnings", []):
        lines.append(f"- **{item['date']} ({item['confidence']})**: {item['finding']}")
    lines.append("")
    return "\n".join(lines)


def build_markdown(report: dict[str, Any]) -> str:
    w = report["windows"]
    s = report["summary"]
    lines = [
        f"# yoloabdo.com AEO & SEO Baseline ({report['generated_date']})",
        "",
        f"- **GSC Property:** `{GSC_SITE}` via `{MCP_ENDPOINT}` (`sites_list`: verified `{report['site_permission']}`)",
        f"- **Current 28d:** `{w['cur_start']}..{w['cur_end']}` vs **Prev 28d:** `{w['prev_start']}..{w['prev_end']}`",
        f"- **GA4 Property:** `{GA4_SITE_PROPERTY}` (dev-filtered: excludes Weesp, localhost, NL generic simulators)",
        f"- **Calibrated Low-Click AI Threshold:** `>= {report['thresholds']['min_ai_impr']}` AI impressions with `0` clicks or CTR `< {report['thresholds']['max_ai_ctr']*100:.1f}%`",
        "",
        "## 1. Executive Summary (AI Overviews / AI Mode vs Overall)",
        "",
        f"- **Generative AI (28d, Web):** **{s['ai_cur_impr']:,} impr / {s['ai_cur_clicks']} clicks** ({s['ai_cur_ctr']*100:.2f}% CTR, {s['ai_cur_pages']} pages) vs prev 28d {s['ai_prev_impr']:,}i / {s['ai_prev_clicks']}c ({pct_delta(s['ai_cur_impr'], s['ai_prev_impr'])} impr, {pct_delta(s['ai_cur_clicks'], s['ai_prev_clicks'])} clicks).",
        f"- **Overall Search (28d, Web):** **{s['ov_cur_impr']:,} impr / {s['ov_cur_clicks']} clicks** ({s['ov_cur_ctr']*100:.2f}% CTR, {s['ov_cur_pages']} pages) vs prev 28d {s['ov_prev_impr']:,}i / {s['ov_prev_clicks']}c.",
        f"- **AI Share of Google Search:** **{s['ai_share_impr']*100:.1f}% of impressions**, **{s['ai_share_clicks']*100:.1f}% of clicks**.",
        f"- **7-Month AI Window (`2026-05-18..{w['cur_end']}`):** {s['ai_7mo_impr']:,} impr / {s['ai_7mo_clicks']} clicks (first recorded day: `{s['ai_first_date']}`; `WEB_MULTIMODAL` 7mo: {s['mm_7mo_impr']}i / {s['mm_7mo_clicks']}c).",
        "",
        "### Monthly Generative AI Trend",
        "",
        "| Month | AI Impressions | AI Clicks | CTR |",
        "| --- | ---: | ---: | ---: |",
    ]
    for m in report["ai_monthly"]:
        ctr = (m["clicks"] / m["impressions"] * 100) if m["impressions"] else 0.0
        lines.append(f"| {m['month']} | {m['impressions']:,} | {m['clicks']} | {ctr:.2f}% |")

    lines.extend([
        "",
        "## 2. Top Visible Pages in Google AI Answers (28d)",
        "",
        "| Page | AI 28d | AI Prev 28d | AI 7mo | Overall 28d | Avg Pos |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
    ])
    for r in report["top_ai_pages"][:25]:
        lines.append(
            f"| `{r['page']}` | {r['ai_impr']}i / {r['ai_clicks']}c ({r['ai_ctr']*100:.1f}%) | "
            f"{r['ai_prev_impr']}i / {r['ai_prev_clicks']}c | {r['ai_7mo_impr']}i / {r['ai_7mo_clicks']}c | "
            f"{r['ov_impr']}i / {r['ov_clicks']}c | {r['ov_pos']:.1f} |"
        )

    lines.extend([
        "",
        f"## 3. High-Impression AI Pages with Zero Clicks / Low CTR (>= {report['thresholds']['min_ai_impr']}i)",
        "",
        "| Page | AI 28d | Overall 28d | GA4 Sess | GA4 ASC |",
        "| --- | ---: | ---: | ---: | ---: |",
    ])
    for r in report["high_ai_low_ctr"]:
        lines.append(
            f"| `{r['page']}` | {r['ai_impr']}i / {r['ai_clicks']}c ({r['ai_ctr']*100:.1f}%) | "
            f"{r['ov_impr']}i / {r['ov_clicks']}c @{r['ov_pos']:.1f} | {r['ga_sessions']} | {r['ga_app_store_clicks']} |"
        )

    lines.extend([
        "",
        "## 4. Losing Pages (AI or Overall 28d < Prev 28d)",
        "",
        "| Page | AI Prev -> Cur | OV Prev -> Cur | GA4 ASC 28d |",
        "| --- | ---: | ---: | ---: |",
    ])
    for r in report["losers"]:
        lines.append(
            f"| `{r['page']}` | {r['ai_prev_impr']}i/{r['ai_prev_clicks']}c -> {r['ai_impr']}i/{r['ai_clicks']}c | "
            f"{r['ov_prev_impr']}i/{r['ov_prev_clicks']}c -> {r['ov_impr']}i/{r['ov_clicks']}c | {r['ga_app_store_clicks']} |"
        )

    lines.extend([
        "",
        "## 5. GA4 Discovery Sources (28d, dev-filtered)",
        "",
        "| Source / Medium | Users | Sessions | Engaged | Eng Rate |",
        "| --- | ---: | ---: | ---: | ---: |",
    ])
    for src in report["ga_sources"][:12]:
        rate = (src["engaged"] / src["sessions"] * 100) if src["sessions"] else 0.0
        lines.append(f"| `{src['source']} / {src['medium']}` | {src['users']} | {src['sessions']} | {src['engaged']} | {rate:.1f}% |")

    lines.extend([
        "",
        "## 6. Commercial-Value Cross-Reference (Portfolio Revenue x Site Conversions x AI Exposure)",
        "",
        "| App | 28d Users | 28d Rev (USD) | Priority Pages (AI 28d / OV 28d / ASC 28d) |",
        "| --- | ---: | ---: | --- |",
    ])
    for p in report["portfolio_cross_ref"]:
        p_txt = "; ".join(
            f"`{x['page']}` ({x['ai_impr']}i/{x['ai_clicks']}c AI, {x['ov_impr']}i/{x['ov_clicks']}c OV, {x['ga_app_store_clicks']} ASC)"
            for x in p["pages"]
        )
        lines.append(f"| {p['app']} | {p['users']} | ${p['revenue']:.2f} | {p_txt} |")

    lines.extend([
        "",
        "## 7. Experiment Check-In Status",
        "",
    ])
    if report["experiments"]:
        lines.append("| ID | Route | Days Elapsed | Baseline AI | Live AI 28d | Live OV 28d | Live ASC 28d | Signal |")
        lines.append("| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |")
        for e in report["experiments"]:
            b = e["baseline"]
            c = e["current"]
            lines.append(
                f"| `{e['id']}` | `{e['route']}` | {e['days_elapsed']}d | "
                f"{b['ai_impr']}i/{b['ai_clicks']}c | {c['ai_impr']}i/{c['ai_clicks']}c | "
                f"{c['ov_impr']}i/{c['ov_clicks']}c | {c['ga_app_store_clicks']} | {e['signal']} |"
            )
    else:
        lines.append("_No experiments found._")

    exp_list = report["experiments"]
    monitoring_cnt = sum(1 for e in exp_list if e["signal"] == "monitoring")
    due_list = [e for e in exp_list if e["signal"] != "monitoring"]
    wins = [e for e in due_list if e["signal"] in ("win", "trending_win")]
    losses = [e for e in due_list if e["signal"] in ("loss", "trending_loss")]
    top_low_ctr = report["high_ai_low_ctr"][:5]
    top_losers = report["losers"][:5]
    lines.extend([
        "",
        "## 8. Prioritized Action Notes",
        "",
        f"- **Experiments status ({len(exp_list)} tracked):** {monitoring_cnt} monitoring (<14d), {len(due_list)} evaluated (>=14d: {len(wins)} winning, {len(losses)} losing, {len(due_list) - len(wins) - len(losses)} flat).",
        "- **Top low-CTR AI opportunities:** " + (
            ", ".join(f"`{r['page']}` ({r['ai_impr']}i/{r['ai_clicks']}c)" for r in top_low_ctr)
            if top_low_ctr else "none above threshold."
        ),
        "- **Top declining pages (28d vs prev 28d):** " + (
            ", ".join(f"`{r['page']}` ({r['ov_prev_impr']}i->{r['ov_impr']}i OV, {r['ai_prev_impr']}i->{r['ai_impr']}i AI)" for r in top_losers)
            if top_losers else "none."
        ),
        "",
    ])
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Pull GSC MCP AI+overall and GA4 baseline for yoloabdo.com")
    parser.add_argument("--creds", default=DEFAULT_CREDS)
    parser.add_argument("--props", default=DEFAULT_PROPS)
    parser.add_argument("--experiments", default=DEFAULT_EXPERIMENTS)
    parser.add_argument("--experiments-md", default=DEFAULT_EXPERIMENTS_MD)
    parser.add_argument("--min-ai-impr", type=int, default=10)
    parser.add_argument("--max-ai-ctr", type=float, default=0.02)
    parser.add_argument("--md-out", default="")
    parser.add_argument("--json-out", default="")
    parser.add_argument("--record-checkin", action="store_true", help="Append dated snapshot to experiments JSON/MD")
    args = parser.parse_args()

    mcp = GscMcpClient(args.creds)
    sites = mcp.call_tool("sites_list", {}).get("siteEntry", [])
    perm = next((s.get("permissionLevel", "unknown") for s in sites if s.get("siteUrl") == GSC_SITE), "missing")
    if perm == "missing":
        raise RuntimeError(f"{GSC_SITE} not returned by GSC MCP sites_list: {sites}")

    today = dt.date.today()
    daily_all = mcp.query_rows(
        startDate=(today - dt.timedelta(days=90)).isoformat(),
        endDate=today.isoformat(),
        dimensions=["DATE"],
        rowLimit=120,
    )
    if not daily_all:
        raise RuntimeError("No OVERALL daily GSC rows returned")
    end_d = dt.date.fromisoformat(max(r["keys"][0] for r in daily_all))
    cur_start = end_d - dt.timedelta(days=27)
    prev_end = cur_start - dt.timedelta(days=1)
    prev_start = prev_end - dt.timedelta(days=27)

    daily_ai = mcp.query_rows(
        startDate="2026-05-18",
        endDate=end_d.isoformat(),
        type="WEB",
        scope="GENERATIVE_AI",
        dimensions=["DATE"],
        rowLimit=2000,
    )
    ai_7mo = index_by_page(
        mcp.query_rows(
            startDate="2026-05-18",
            endDate=end_d.isoformat(),
            type="WEB",
            scope="GENERATIVE_AI",
            dimensions=["PAGE"],
            rowLimit=500,
        )
    )
    mm_7mo = mcp.query_rows(
        startDate="2026-05-18",
        endDate=end_d.isoformat(),
        type="WEB_MULTIMODAL",
        scope="GENERATIVE_AI",
        dimensions=["PAGE"],
        rowLimit=500,
    )
    ai_cur = index_by_page(
        mcp.query_rows(
            startDate=cur_start.isoformat(),
            endDate=end_d.isoformat(),
            type="WEB",
            scope="GENERATIVE_AI",
            dimensions=["PAGE"],
            rowLimit=500,
        )
    )
    ai_prev = index_by_page(
        mcp.query_rows(
            startDate=prev_start.isoformat(),
            endDate=prev_end.isoformat(),
            type="WEB",
            scope="GENERATIVE_AI",
            dimensions=["PAGE"],
            rowLimit=500,
        )
    )
    ov_cur = index_by_page(
        mcp.query_rows(
            startDate=cur_start.isoformat(),
            endDate=end_d.isoformat(),
            type="WEB",
            scope="OVERALL",
            dimensions=["PAGE"],
            rowLimit=500,
        )
    )
    ov_prev = index_by_page(
        mcp.query_rows(
            startDate=prev_start.isoformat(),
            endDate=prev_end.isoformat(),
            type="WEB",
            scope="OVERALL",
            dimensions=["PAGE"],
            rowLimit=500,
        )
    )

    by_month: dict[str, dict[str, int]] = defaultdict(lambda: {"impressions": 0, "clicks": 0})
    for r in daily_ai:
        mo = r["keys"][0][:7]
        by_month[mo]["impressions"] += int(r["impressions"])
        by_month[mo]["clicks"] += int(r["clicks"])

    # GA4 dev-filtered data
    ga_creds = service_account.Credentials.from_service_account_file(
        os.path.expanduser(args.creds),
        scopes=["https://www.googleapis.com/auth/analytics.readonly"],
    )
    ga_client = BetaAnalyticsDataClient(credentials=ga_creds)
    dev_flt = build_dev_filter()
    conv_flt = FilterExpression(
        and_group=FilterExpressionList(
            expressions=[dev_flt, make_filter("eventName", *CONV_EVENTS)]
        )
    )

    ga_pages: dict[str, dict[str, Any]] = {}
    for row in ga_query(
        ga_client,
        GA4_SITE_PROPERTY,
        cur_start.isoformat(),
        end_d.isoformat(),
        ["pagePath"],
        ["activeUsers", "sessions", "engagedSessions", "screenPageViews"],
        dev_flt,
    ):
        ga_pages[row[0]] = {
            "users": int(row[1]),
            "sessions": int(row[2]),
            "engaged": int(row[3]),
            "pageviews": int(row[4]),
        }

    ga_conv: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    for p, ev, cnt in ga_query(
        ga_client,
        GA4_SITE_PROPERTY,
        cur_start.isoformat(),
        end_d.isoformat(),
        ["pagePath", "eventName"],
        ["eventCount"],
        conv_flt,
    ):
        ga_conv[p][ev] += int(cnt)

    ga_sources = sorted(
        [
            {
                "source": r[0],
                "medium": r[1],
                "users": int(r[2]),
                "sessions": int(r[3]),
                "engaged": int(r[4]),
            }
            for r in ga_query(
                ga_client,
                GA4_SITE_PROPERTY,
                cur_start.isoformat(),
                end_d.isoformat(),
                ["sessionSource", "sessionMedium"],
                ["activeUsers", "sessions", "engagedSessions"],
                dev_flt,
            )
        ],
        key=lambda x: -x["sessions"],
    )

    props_cfg = json.loads(Path(os.path.expanduser(args.props)).read_text(encoding="utf-8"))
    portfolio_rows = []
    for prop in props_cfg.get("properties", []):
        app_name = prop["app"]
        if app_name not in APP_ROUTE_MAP:
            continue
        rows = ga_query(
            ga_client,
            prop["property"],
            cur_start.isoformat(),
            end_d.isoformat(),
            [],
            ["activeUsers", "sessions", "totalRevenue"],
            dev_flt,
        )
        users = int(rows[0][0]) if rows else 0
        rev = float(rows[0][2]) if rows else 0.0
        pages_info = []
        for route in APP_ROUTE_MAP[app_name]:
            ac = ai_cur.get(route, {})
            oc = ov_cur.get(route, {})
            pages_info.append(
                {
                    "page": route,
                    "ai_impr": int(ac.get("impressions", 0)),
                    "ai_clicks": int(ac.get("clicks", 0)),
                    "ov_impr": int(oc.get("impressions", 0)),
                    "ov_clicks": int(oc.get("clicks", 0)),
                    "ga_app_store_clicks": ga_conv[route].get("app_store_click", 0),
                }
            )
        portfolio_rows.append({"app": app_name, "users": users, "revenue": rev, "pages": pages_info})
    portfolio_rows.sort(key=lambda x: (-x["revenue"], -x["users"]))

    def page_metrics(route: str) -> dict[str, Any]:
        ac = ai_cur.get(route, {})
        ap = ai_prev.get(route, {})
        a7 = ai_7mo.get(route, {})
        oc = ov_cur.get(route, {})
        op = ov_prev.get(route, {})
        gp = ga_pages.get(route, {})
        return {
            "page": route,
            "ai_impr": int(ac.get("impressions", 0)),
            "ai_clicks": int(ac.get("clicks", 0)),
            "ai_ctr": float(ac.get("ctr", 0.0)),
            "ai_prev_impr": int(ap.get("impressions", 0)),
            "ai_prev_clicks": int(ap.get("clicks", 0)),
            "ai_7mo_impr": int(a7.get("impressions", 0)),
            "ai_7mo_clicks": int(a7.get("clicks", 0)),
            "ov_impr": int(oc.get("impressions", 0)),
            "ov_clicks": int(oc.get("clicks", 0)),
            "ov_pos": float(oc.get("position", 0.0)),
            "ov_prev_impr": int(op.get("impressions", 0)),
            "ov_prev_clicks": int(op.get("clicks", 0)),
            "ga_sessions": int(gp.get("sessions", 0)),
            "ga_app_store_clicks": int(ga_conv[route].get("app_store_click", 0)),
        }

    all_ai_pages = sorted(
        [page_metrics(p) for p in set(ai_cur) | set(ai_prev) | set(ai_7mo)],
        key=lambda x: (-x["ai_impr"], -x["ai_clicks"], x["page"]),
    )
    high_ai_low_ctr = [
        r for r in all_ai_pages
        if r["ai_impr"] >= args.min_ai_impr and (r["ai_clicks"] == 0 or r["ai_ctr"] < args.max_ai_ctr)
    ]
    losers = sorted(
        [
            page_metrics(p)
            for p in set(ai_prev) | set(ov_prev)
            if (
                int(ai_cur.get(p, {}).get("impressions", 0)) < int(ai_prev.get(p, {}).get("impressions", 0))
                or int(ai_cur.get(p, {}).get("clicks", 0)) < int(ai_prev.get(p, {}).get("clicks", 0))
                or int(ov_cur.get(p, {}).get("impressions", 0)) < int(ov_prev.get(p, {}).get("impressions", 0))
                or int(ov_cur.get(p, {}).get("clicks", 0)) < int(ov_prev.get(p, {}).get("clicks", 0))
            )
        ],
        key=lambda x: (-(x["ai_prev_impr"] + x["ov_prev_impr"]), x["page"]),
    )

    ai_cur_impr = sum(int(r["impressions"]) for r in ai_cur.values())
    ai_cur_clicks = sum(int(r["clicks"]) for r in ai_cur.values())
    ai_prev_impr = sum(int(r["impressions"]) for r in ai_prev.values())
    ai_prev_clicks = sum(int(r["clicks"]) for r in ai_prev.values())
    ov_cur_impr = sum(int(r["impressions"]) for r in ov_cur.values())
    ov_cur_clicks = sum(int(r["clicks"]) for r in ov_cur.values())
    ov_prev_impr = sum(int(r["impressions"]) for r in ov_prev.values())
    ov_prev_clicks = sum(int(r["clicks"]) for r in ov_prev.values())

    exp_path = Path(args.experiments)
    exp_results = []
    if exp_path.is_file():
        exp_data = json.loads(exp_path.read_text(encoding="utf-8"))
        changed = False
        for exp in exp_data.get("experiments", []):
            cur_m = page_metrics(exp["route"])
            shipped = dt.date.fromisoformat(exp["shipped_date"])
            elapsed = (today - shipped).days
            signal = "monitoring" if elapsed < 14 else classify_verdict(exp, cur_m)
            exp_results.append(
                {
                    "id": exp["id"],
                    "route": exp["route"],
                    "days_elapsed": elapsed,
                    "baseline": exp["baseline"],
                    "current": cur_m,
                    "signal": signal,
                }
            )
            if args.record_checkin:
                entry = {
                    "date": today.isoformat(),
                    "window": f"{cur_start.isoformat()}..{end_d.isoformat()}",
                    "days_elapsed": elapsed,
                    "ai_impr": cur_m["ai_impr"],
                    "ai_clicks": cur_m["ai_clicks"],
                    "ai_ctr": round(cur_m["ai_ctr"], 4),
                    "ov_impr": cur_m["ov_impr"],
                    "ov_clicks": cur_m["ov_clicks"],
                    "ov_pos": round(cur_m["ov_pos"], 2),
                    "ga_sessions": cur_m["ga_sessions"],
                    "ga_app_store_clicks": cur_m["ga_app_store_clicks"],
                    "verdict": signal,
                }
                exp.setdefault("followups", [])
                if not exp["followups"] or exp["followups"][-1].get("date") != entry["date"]:
                    exp["followups"].append(entry)
                    if elapsed >= 28:
                        exp["status"] = signal.replace("trending_", "")
                    changed = True
        if args.record_checkin and changed:
            exp_path.write_text(json.dumps(exp_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            Path(args.experiments_md).write_text(render_experiments_md(exp_data), encoding="utf-8")

    report = {
        "generated_date": today.isoformat(),
        "site_permission": perm,
        "windows": {
            "cur_start": cur_start.isoformat(),
            "cur_end": end_d.isoformat(),
            "prev_start": prev_start.isoformat(),
            "prev_end": prev_end.isoformat(),
        },
        "thresholds": {"min_ai_impr": args.min_ai_impr, "max_ai_ctr": args.max_ai_ctr},
        "summary": {
            "ai_cur_impr": ai_cur_impr,
            "ai_cur_clicks": ai_cur_clicks,
            "ai_cur_ctr": (ai_cur_clicks / ai_cur_impr) if ai_cur_impr else 0.0,
            "ai_cur_pages": len(ai_cur),
            "ai_prev_impr": ai_prev_impr,
            "ai_prev_clicks": ai_prev_clicks,
            "ov_cur_impr": ov_cur_impr,
            "ov_cur_clicks": ov_cur_clicks,
            "ov_cur_ctr": (ov_cur_clicks / ov_cur_impr) if ov_cur_impr else 0.0,
            "ov_cur_pages": len(ov_cur),
            "ov_prev_impr": ov_prev_impr,
            "ov_prev_clicks": ov_prev_clicks,
            "ai_share_impr": (ai_cur_impr / ov_cur_impr) if ov_cur_impr else 0.0,
            "ai_share_clicks": (ai_cur_clicks / ov_cur_clicks) if ov_cur_clicks else 0.0,
            "ai_7mo_impr": sum(int(r["impressions"]) for r in daily_ai),
            "ai_7mo_clicks": sum(int(r["clicks"]) for r in daily_ai),
            "ai_first_date": min((r["keys"][0] for r in daily_ai), default="none"),
            "mm_7mo_impr": sum(int(r["impressions"]) for r in mm_7mo),
            "mm_7mo_clicks": sum(int(r["clicks"]) for r in mm_7mo),
        },
        "ai_monthly": [{"month": mo, **by_month[mo]} for mo in sorted(by_month)],
        "top_ai_pages": all_ai_pages,
        "high_ai_low_ctr": high_ai_low_ctr,
        "losers": losers,
        "ga_sources": ga_sources,
        "portfolio_cross_ref": portfolio_rows,
        "experiments": exp_results,
    }

    md = build_markdown(report)
    if args.md_out:
        out = Path(args.md_out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(md, encoding="utf-8")
    if args.json_out:
        out = Path(args.json_out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if not args.md_out:
        print(md)
    else:
        print(f"Wrote {args.md_out} | AI 28d: {ai_cur_impr}i/{ai_cur_clicks}c ({report['summary']['ai_share_clicks']*100:.1f}% of Google clicks) | OV 28d: {ov_cur_impr}i/{ov_cur_clicks}c | High-AI low-CTR: {len(high_ai_low_ctr)} | Losers: {len(losers)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

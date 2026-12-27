"""Small adapters for web-grounded answers. Never persist keys or raw answers."""
import http.client
import json
import re
from urllib.parse import urlsplit

ENGINES = {
    "openai": ("api.openai.com", "/v1/responses", "OPENAI_API_KEY"),
    "perplexity": ("api.perplexity.ai", "/v1/agent", "PERPLEXITY_API_KEY"),
}
DOMAIN = "yoloabdo.com"
BRANDS = {
    "yoloabdo": r"yoloabdo",
    "Sajdah": r"sajdah?|سجدة",
    "Tateemi": r"tateemi|تطعيمي",
    "Hona Elqahra": r"hona elqahra|هنا القاهرة",
    "Baba Abdo": r"baba abdo|بابا عبده",
    "Angry Nona": r"angry nona|نونا الغاضبة",
    "Autobees Complete": r"autobees complete|أتوبيس كومبليت",
    "Wi-Fi QR": r"wi[-‑ ]?fi qr(?: by (?:abdelrahman|yoloabdo)|: guest wi[-‑ ]?fi)",
    "Tally": r"tally(?: app| scoreboard| score keeper|: score)",
    "Hourglass": r"hourglass: simple sand timer",
    **{name: name for name in ("Nightcap Awake", "SwingCoach", "ColorTalk", "Drive Town",
                                "DiskSage", "Capybara Rush", "CalmWave", "LugTune", "Kashfna")},
}


class Unavailable(Exception):
    """Safe diagnostic for the report. Never include a response body."""


def request_body(engine, question, model):
    if engine == "openai":
        return {"model": model, "input": question, "store": False,
                "tools": [{"type": "web_search"}], "tool_choice": "required"}
    return {"effort": "fast", "input": question, "store": False}


def fetch(engine, body, key):
    host, path, _ = ENGINES[engine]
    connection = http.client.HTTPSConnection(host, timeout=90)
    try:
        connection.request("POST", path, json.dumps(body).encode(), {
            "Content-Type": "application/json", "Authorization": f"Bearer {key}"})
        response = connection.getresponse()
        if response.status != 200:
            raise Unavailable(f"HTTP {response.status}")
        return json.loads(response.read())
    except (OSError, http.client.HTTPException, ValueError) as error:
        raise Unavailable(type(error).__name__) from None
    finally:
        connection.close()


def hostname(url):
    if not isinstance(url, str) or re.search(r"[\s\\\x00-\x1f]", url):
        raise Unavailable("invalid citation URL")
    try:
        parts = urlsplit(url)
        if (parts.scheme in ("https", "http") and parts.hostname and
                parts.username is None and parts.port != 0):
            return parts.hostname.lower().rstrip(".")
    except ValueError:
        pass
    raise Unavailable("invalid citation URL")


def owned(url):
    host = hostname(url)
    return host == DOMAIN or host.endswith("." + DOMAIN)


def perplexity_urls(output, text):
    results = {}
    for item in output:
        if item["type"] == "search_results":
            for entry in item["results"]:
                index = entry["id"]
                if type(index) is not int:
                    raise Unavailable("invalid source ID")
                if results.setdefault(index, entry["url"]) != entry["url"]:
                    raise Unavailable("conflicting source IDs")
    if not results:
        raise Unavailable("no web results")
    urls = []
    for group in re.findall(r"\[((?:web:)?\d+(?:,\s*(?:web:)?\d+)*)\]", text):
        for number in re.findall(r"\d+", group):
            if int(number) not in results:
                raise Unavailable("unresolved source ID")
            urls.append(results[int(number)])
    return urls


def parse(engine, payload):
    try:
        if payload["status"] != "completed" or payload.get("error"):
            raise Unavailable("incomplete response")
        output = payload["output"]
        messages = [item for item in output if item["type"] == "message"
                    and item.get("role", "assistant") == "assistant"]
        # Earlier messages can be progress updates or intermediate answers.
        final = messages[-1]
        parts = final["content"]
        if (final.get("status", "completed") != "completed" or
                any(part["type"] != "output_text" for part in parts)):
            raise Unavailable("no complete text answer")
        text = "\n".join(part["text"] for part in parts)
        if not text.strip():
            raise Unavailable("empty answer")
        if engine == "openai":
            if not any(item["type"] == "web_search_call" and item["status"] == "completed"
                       for item in output):
                raise Unavailable("no completed web search")
            urls = [a["url"] for part in parts for a in part["annotations"]
                    if a["type"] == "url_citation"]
        else:
            urls = perplexity_urls(output, text)
        for url in urls:
            hostname(url)
        # A link destination alone is not a textual mention.
        prose = re.sub(r"https?://\S+|\b(?:[\w-]+\.)*yoloabdo\.com\S*", "", text, flags=re.I)
        mentions = [name for name, pattern in BRANDS.items()
                    if re.search(rf"(?<!\w)(?:{pattern})(?!\w)", prose, re.I)]
        return {"urls": list(dict.fromkeys(urls)), "mentions": mentions,
                "model": payload.get("model") or "undisclosed"}
    except (KeyError, TypeError, IndexError, ValueError, AttributeError):
        raise Unavailable("unexpected response format") from None

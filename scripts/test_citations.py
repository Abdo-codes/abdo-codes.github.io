"""Offline regression tests. All API payloads are synthetic."""
from contextlib import redirect_stderr, redirect_stdout
import io
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import unittest
from unittest.mock import patch

from citations import history, providers
from citations.dashboard import render

cli = runpy.run_path(str(Path(__file__).with_name("citation-tracker.py")))
SITE = "https://YoLoAbdo.com/wifi-qr/?x=1&x=2#top"
OTHER = "https://yoloabdo.com.example.com/"
SEARCH = {"type": "web_search_call", "status": "completed", "action": {"sources": [{"url": SITE}]}}
RESULTS = {"type": "search_results", "results": [{"id": 8, "url": OTHER}, {"id": 3, "url": SITE}]}


def answer(text, *urls):
    return {"type": "message", "role": "assistant", "content": [{
        "type": "output_text", "text": text,
        "annotations": [{"type": "url_citation", "url": url} for url in urls],
    }]}


def response(*items):
    return {"status": "completed", "output": list(items), "model": "fixture"}


class Parsing(unittest.TestCase):
    def test_only_final_answer_annotations_count(self):
        payload = response(SEARCH, answer("progress", SITE), answer(f"Try SwingCoach. {SITE}", OTHER))
        result = providers.parse("openai", payload)
        self.assertEqual(result["urls"], [OTHER])
        self.assertEqual(result["mentions"], ["SwingCoach"])

    def test_exact_urls_and_ownership(self):
        result = providers.parse("openai", response(SEARCH, answer("Results", SITE, OTHER, SITE)))
        self.assertEqual(result["urls"], [SITE, OTHER])
        for url in (SITE, "https://www.yoloabdo.com./test"):
            self.assertTrue(providers.owned(url))
        for url in (OTHER, "https://notyoloabdo.com/?next=yoloabdo.com"):
            self.assertFalse(providers.owned(url))

    def test_unsafe_links_are_unavailable(self):
        for url in ("javascript:alert(1)", "https://example.com@YoloAbdo.com/", "http://[", "bad url"):
            with self.assertRaises(providers.Unavailable):
                providers.parse("openai", response(SEARCH, answer("text", url)))

    def test_perplexity_references_use_ids_not_offsets(self):
        for text in ("One[3][8]", "One[web:3][web:8]", "Two[3, 8]"):
            result = providers.parse("perplexity", response(RESULTS, answer(text)))
            self.assertEqual(result["urls"], [SITE, OTHER])
        self.assertEqual(providers.parse("perplexity", response(RESULTS, answer("No refs")))["urls"], [])

    def test_unused_results_do_not_count(self):
        result = providers.parse("perplexity", response(RESULTS, answer("هنا القاهرة [8]")))
        self.assertEqual(result["urls"], [OTHER])
        self.assertEqual(result["mentions"], ["Hona Elqahra"])

    def test_unavailable_is_distinct_from_uncited(self):
        for payload in (response(), response(SEARCH, answer("")), response(answer("no search")),
                        dict(response(SEARCH, answer("hello")), status="incomplete"),
                        response(dict(SEARCH, status="failed"), answer("failed"))):
            with self.assertRaises(providers.Unavailable):
                providers.parse("openai", payload)
        with self.assertRaises(providers.Unavailable):
            providers.parse("perplexity", response(RESULTS, answer("unknown reference [4]")))

    def test_http_diagnostics_do_not_echo_keys_or_body(self):
        with patch("http.client.HTTPSConnection") as connection:
            connection.return_value.getresponse.return_value.status = 401
            with self.assertRaisesRegex(providers.Unavailable, "^HTTP 401$"):
                providers.fetch("openai", {}, "secret")
            connection.return_value.getresponse.return_value.read.assert_not_called()


class History(unittest.TestCase):
    def setUp(self):
        self.db = history.database(":memory:")
        self.addCleanup(self.db.close)

    def observe(self, urls, question="How?", model="a"):
        run = history.start(self.db, [("openai", "5b", question, model)])
        if urls is not None:
            history.save(self.db, run, "openai", "5b", {"urls": urls, "mentions": [], "model": model})
        return history.report(self.db)["rows"][0]

    def test_losses_skip_outages_and_partial_runs(self):
        self.assertEqual(self.observe([SITE])["change"], "baseline")
        self.assertEqual(self.observe(None)["change"], "unavailable")
        self.assertEqual(self.observe([SITE], question="Changed")["change"], "baseline")
        self.assertEqual(self.observe([], model="b")["change"], "baseline")
        loss = self.observe([OTHER])
        self.assertEqual(loss["change"], "lost")
        self.assertEqual(loss["previous"]["run"], 1)
        self.assertEqual(loss["new_hosts"], ["yoloabdo.com.example.com"])
        self.assertEqual(self.observe([OTHER])["change"], "same")
        self.assertEqual(self.observe([SITE])["change"], "gained")
        self.assertEqual(history.report(self.db, 1)["rows"][0]["change"], "baseline")

    def test_escaped_report(self):
        self.observe([SITE + '"><script>evil()</script>'], question="</summary><img>")
        page = render(history.report(self.db))
        self.assertNotIn("<script>evil", page)
        self.assertNotIn("<img>", page)
        self.assertIn("x=1&amp;x=2", page)

    def test_partial_failure_does_not_stop_other_provider(self):
        jobs = [(engine, p, "How?", "test") for p in ("1", "2") for engine in providers.ENGINES]
        good = response(RESULTS, answer("Private answer [3]"))
        with patch.object(providers, "fetch", side_effect=[providers.Unavailable("HTTP 429"), good, good]):
            with redirect_stderr(io.StringIO()):
                data = cli["collect"](self.db, jobs, dict.fromkeys(providers.ENGINES, "secret"))
        self.assertEqual([r["error"] for r in data["rows"]], ["HTTP 429", None, "not attempted", None])
        self.assertNotIn("Private answer", json.dumps(data))
        self.assertNotIn("secret", json.dumps(data))
        self.assertIn("2 / 2", render(data))


class Commands(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()

    def invoke(self, *args):
        with patch.object(sys, "argv", ["tracker", "--state", str(self.root), *args]):
            with redirect_stdout(io.StringIO()) as out, redirect_stderr(io.StringIO()):
                self.assertEqual(cli["main"](), 0)
                return out.getvalue()

    def test_plan_and_demo_never_collect(self):
        with patch.object(providers, "fetch") as fetch:
            self.assertIn("2 potential requests", self.invoke("plan", "--ids", "5c"))
            path = Path(self.invoke("demo").strip())
            self.assertIn("Synthetic demo", path.read_text())
            self.assertEqual(list(self.root.iterdir()), [path])
            fetch.assert_not_called()

    def test_no_partial_spend_on_preflight_failure(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test"}, clear=True), patch.object(providers, "fetch") as fetch:
            for args in (("--max-requests", "2"), ("--max-requests", "0", "--engine", "openai")):
                with self.assertRaises(SystemExit):
                    self.invoke("run", "--ids", "1", *args)
            fetch.assert_not_called()
            self.assertEqual(list(self.root.iterdir()), [])

    def test_round_trip(self):
        keys = {"OPENAI_API_KEY": "foo", "PERPLEXITY_API_KEY": "bar"}
        for url in (SITE, OTHER):
            replies = [response(SEARCH, answer("Answer", url)), response(RESULTS, answer("Answer [8]"))]
            with patch.dict(os.environ, keys), patch.object(providers, "fetch", side_effect=replies) as fetch:
                self.invoke("run", "--ids", "5c", "--max-requests", "2")
                self.assertFalse(fetch.call_args_list[0].args[1]["store"])
                self.assertEqual(fetch.call_args_list[1].args[1]["effort"], "fast")
        rows = json.loads(self.invoke("report", "--json"))["rows"]
        self.assertEqual([row["change"] for row in rows], ["lost", "same"])
        self.assertIn("للقرآن", rows[0]["question"])
        self.assertEqual(rows[0]["previous"]["site"], [SITE])


if __name__ == "__main__":
    unittest.main()

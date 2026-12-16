"""Offline checks: python3 -m unittest discover -s tests"""
import json
from pathlib import Path
import sys
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1] / "skill" / "auto-wiki-cn"
sys.path.insert(0, str(SKILL / "references"))
import schema
from store import WikiStore


class ReportTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.domain = Path(tmp.name) / "领域 示例"
        self.domain.mkdir()
        self.assets = self.domain / "_report"

    def render(self):
        page = schema.generate_report(self.domain)
        self.assertEqual(page, self.domain / "_report.html")
        html = page.read_text(encoding="utf-8")
        self.assertEqual(html, (SKILL / "assets/report/index.html").read_text(encoding="utf-8"))
        self.assertNotIn("https://", html)
        for name in ("report.css", "report.js", "graph.js", "data.json"):
            self.assertIn("./_report/" + name, html)
            self.assertTrue((self.assets / name).is_file())
        raw = (self.assets / "data.json").read_text(encoding="utf-8")
        bridge = (self.assets / "data.local.js").read_text(encoding="utf-8")
        self.assertEqual(bridge, "window.autoWikiData=" + raw + ";\n")
        return json.loads(raw)

    def source(self):
        folder = self.domain / "来源"
        folder.mkdir()
        file = SKILL / "examples/payrolls/round-1/2024-08-02-BLS.md"
        copy = folder / file.name
        copy.write_bytes(file.read_bytes())
        return copy

    def test_empty_and_repeated_build(self):
        self.assertEqual(self.render()["nodes"], [])
        self.assertEqual(schema.validate_wiki(self.domain), [])
        note = self.source()
        data = self.render()
        self.assertEqual(len(schema.validate_wiki(self.domain)), 1)
        self.assertEqual(data["nodes"][0]["source_date"], "2024-08-02")
        self.assertIn("11.4 万人", data["nodes"][0]["excerpt"])

        def stamps():
            return {p.name: (p.stat().st_ino, p.stat().st_mtime_ns)
                    for p in [self.domain / "_report.html", *self.assets.iterdir()]}

        first = stamps()
        self.assertEqual(self.render(), data)
        self.assertEqual(first, stamps())
        note.write_text(note.read_text(encoding="utf-8").replace("首次公布", "初报"), encoding="utf-8")
        self.assertNotEqual(self.render(), data)
        changed = {name for name, stamp in stamps().items() if stamp != first[name]}
        self.assertEqual(changed, {"data.json", "data.local.js"})

    def test_observations_edges_and_coordinates(self):
        source = self.source()
        db = WikiStore(self.domain)
        db.init_db()
        db.upsert_page(source.stem, "7 月就业报告", "source")
        db.record_data(source.stem, "月增量", 114000, "人", "2024-07", source.stem,
                       recorded_at="2024-11-01", confidence="contested")
        db.add_relation("待建页", source.stem, "derived_from")
        db.close()
        pos = self.domain / "_positions.json"
        pos.write_text(json.dumps({"positions": {source.stem: {"x": 2, "y": 7, "pe": [1, 2]}}}))
        data = self.render()
        self.assertEqual(data["positions"][source.stem], {"x": 2, "y": 7})
        self.assertEqual(data["contested_pages"], ["来源/" + source.name])
        self.assertEqual(data["data_rows"][0]["recorded_at"], "2024-11-01")
        self.assertEqual(data["edges"][0]["to"], source.stem)
        self.assertEqual(data["data_rows"][0]["value"], 114000)

    def test_text_is_not_baked_into_markup(self):
        raw = self.source()
        untrusted = "</script><em> & 引号"
        raw.write_text(raw.read_text(encoding="utf-8").replace("首次公布", untrusted), encoding="utf-8")
        self.assertIn(untrusted, self.render()["nodes"][0]["label"])
        self.assertNotIn(untrusted, (self.domain / "_report.html").read_text(encoding="utf-8"))

"""scripts/map_diff.py: what changed since a kept map, found by the robot with no model."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "scripts" / "android"))
sys.path.insert(0, str(ROOT / "tests"))
import crawl  # noqa: E402
import map_diff  # noqa: E402
from test_crawl import APP, FakeShop  # noqa: E402


class NextVersion(FakeShop):
    """The same app, one version later: Settings has a new Language screen, Help lost its Notes,
    the contact form's Send became "Send message"."""
    SCREENS = dict(FakeShop.SCREENS,
                   settings=("Settings", [], ["Help", "Language", "Log out"]),
                   help=("Help", [], ["Contact us"]),
                   contact=("Write to us", ["Message"], ["Send message"]),
                   language=("Language", [], ["English", "Français", "Deutsch"]))

    def tap(self, x, y):
        fields, controls = self.layout()
        hit = next((name for name, (x1, y1, x2, y2) in fields + controls if x1 <= x <= x2 and y1 <= y <= y2), None)
        if hit == "Language":
            self.taps.append(hit)
            self.stack.append("language")
        elif hit in ("English", "Français", "Deutsch"):
            self.taps.append(hit)
        elif hit == "Send message":
            self.taps.append(hit)
            self.said["contact"] = "Something went wrong"
        else:
            super().tap(x, y)


def robot_map(app):
    folder = Path(tempfile.mkdtemp())
    crawler = crawl.Crawler(app, folder, APP)
    crawler.run()
    crawler.report("anna")
    return folder


class MapDiffTest(unittest.TestCase):
    def test_the_same_app_has_no_change(self):
        kept = Path(tempfile.mkdtemp()) / "traces" / "shop" / "map.json"
        map_diff.save(robot_map(FakeShop()), APP, kept)
        saved = json.loads(kept.read_text())
        self.assertEqual(saved["app_id"], APP)
        self.assertEqual(len(saved["screens"]), 7)
        again = robot_map(FakeShop())
        changes = map_diff.compare(saved["screens"], map_diff.robot_screens(again))
        self.assertEqual(changes, {"new": [], "changed": [], "not_reached": [], "same": 7})

    def test_new_changed_and_not_reached_screens_of_the_next_version(self):
        kept = Path(tempfile.mkdtemp()) / "map.json"
        map_diff.save(robot_map(FakeShop()), APP, kept)
        now = robot_map(NextVersion())
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            map_diff.main(["compare", str(kept), str(now)])
        changes = json.loads((now / "changes.json").read_text())
        self.assertEqual([s["name"] for s in changes["new"]], ["Language"])
        self.assertEqual(changes["new"][0]["path"], "Create your account > Your tasks > Settings")
        changed = {s["name"]: s for s in changes["changed"]}
        self.assertEqual(set(changed), {"Settings", "Help", "Write to us"})
        self.assertEqual(changed["Settings"]["added"], ["label:Language"])
        self.assertEqual(changed["Help"]["gone"], ["label:Notes"])
        self.assertEqual(changed["Write to us"]["added"], ["label:Send message"])
        self.assertEqual(changed["Write to us"]["gone"], ["label:Send"])
        self.assertEqual([s["name"] for s in changes["not_reached"]], ["Your notes"])
        self.assertEqual(changes["same"], 3)
        words = (now / "changes.md").read_text()
        self.assertIn('**Settings** (from Create your account > Your tasks): added "Language"', words)
        # the public line counts, it never names a screen
        line = printed.getvalue()
        self.assertEqual(line.strip(), "changes: 1 new screens, 3 changed, 3 unchanged, 1 not reached")
        for name in ("Language", "Settings", "notes"):
            self.assertNotIn(name, line)

    def test_an_unreadable_kept_map_never_fails_the_run(self):
        bad = Path(tempfile.mkdtemp()) / "map.json"
        bad.write_text("not json")
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            self.assertEqual(map_diff.main(["compare", str(bad), str(robot_map(FakeShop()))]), 0)
        self.assertIn("could not be read", printed.getvalue())

    def test_find_the_kept_map_of_this_app_only(self):
        traces = Path(tempfile.mkdtemp())
        (traces / "other").mkdir()
        (traces / "other" / "map.json").write_text(json.dumps({"app_id": "org.other", "screens": []}))
        self.assertIsNone(map_diff.find(APP, traces))
        map_diff.save(robot_map(FakeShop()), APP, traces / "shop" / "map.json")
        self.assertEqual(map_diff.find(APP, traces), traces / "shop" / "map.json")
        self.assertEqual(map_diff.find(APP, traces / "shop"), traces / "shop" / "map.json")   # replay_traces=traces/shop

    def test_the_runner_checks_changes_before_the_replays_and_calls_no_agent(self):
        text = (ROOT / "scripts/android/run_agent.sh").read_text()
        block = text[text.index('if [ "${MAP:-none}" = changes ]'):text.index('if [ -n "${REPLAY_TRACES:-}" ]; then')]
        self.assertIn("map_diff.py compare", block)
        self.assertIn("REPLAY_TIMES=1", block)
        self.assertLess(block.index("export ECR_REAL_ADB"), block.index("crawl.py"))   # the shim needs the real adb
        self.assertNotIn("claude", block)


if __name__ == "__main__":
    unittest.main()

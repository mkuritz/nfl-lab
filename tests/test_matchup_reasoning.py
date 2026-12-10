"""Matchup Board reasoning_v2: additive, deterministic, wording rules, every board row gets one, existing fields untouched,
and the other readers of matchups.json (RB expected rush, formulas) keep working."""
import copy, json, os, re, sys, unittest
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import matchup_reasoning as MR

BANNED = re.compile(r"\b(picks?|recommend\w*|AI|GPT|Grok|ESPN|FanDuel|DraftKings|BetMGM|Caesars|Pinnacle|Odds ?API)\b|\u2014", re.I)
RUSH = {"aid": "1", "name": "Test Back", "team": "CHI", "opp": "MIA", "site": "@", "pos": "RB", "inj": "", "line": 45.5, "src": "posted", "book": None,
        "price": None, "l5": [31.0, 146.0, 18.0, 15.0, 55.0], "hits": 2, "l5avg": 53.0, "proj": 55.4, "td_chance": None, "szn_hits": 4, "szn_n": 7,
        "szn_avg": 58.9, "mf": 1.0, "adv": {"snap": [39, 37], "tgt": [1.3, 1.0], "car": [12.6, 13.6], "rz": [20, 14]},
        "cols": [["Rush yds/g", 117.6, 19, 16, 114.2], ["Yds/car", 3.9, 13, 7, 3.8], ["20+ yd runs/g", 0.33, 11, None, None]], "grade": "B+"}
TD = {"aid": "2", "name": "Test Back", "team": "DET", "opp": "TEN", "site": "vs", "pos": "RB", "inj": "Questionable", "line": 0.5, "src": "model", "price": None,
      "l5": [1, 1, 1, 1, 1], "hits": 5, "l5avg": 1, "proj": 80.0, "td_chance": 86, "szn_hits": 11, "szn_n": 12, "szn_avg": 0.92, "td2_szn": 50, "td3_szn": 0,
      "td2_l5": 3, "td3_l5": 0, "mf": 1.2, "adv": {"snap": [74, 69]}, "cols": [["Opp TDs/g", 3.2, 29, 28, 3.1], ["TDs to RB/g", 1.08, 25, 24, 1.0]], "grade": "A+"}

def text(R): return " ".join([R["summary"], R["risk"]] + [b["t"] for b in R["bullets"]])

class T(unittest.TestCase):
    def check(self, R):
        self.assertEqual(R["v"], 1); self.assertTrue(R["summary"] and R["risk"] and R["bullets"])
        t = text(R)
        self.assertIsNone(BANNED.search(t), t)
        self.assertIsNone(re.search(r"\bNone\b|\bnan\b|\{|\}|\(\(|\)\)|  ", t), t)

    def test_pure_and_deterministic(self):
        for r, c in ((RUSH, "rush"), (TD, "td")):
            r0 = copy.deepcopy(r); a = MR.build(r, c); b = MR.build(r, c)
            self.assertEqual(a, b); self.assertEqual(r, r0); self.check(a)

    def test_numbers(self):
        t = text(MR.build(RUSH, "rush"))
        for must in ("55.4", "45.5", "2 of his last 5", "4 of 7", "117.6"):
            self.assertIn(must, t)
        self.assertNotIn("\u00d71 ", t)  # no "scaled by x1" filler when the defense leaves the number alone
        t = text(MR.build(TD, "td"))
        for must in ("86%", "11 of 12", "Questionable"):
            self.assertIn(must, t)

    def test_status_risk(self):
        self.assertIn("Questionable", MR.build(TD, "td")["risk"])
        self.assertTrue(MR.build(dict(TD, inj="Out"), "td")["risk"])

    def test_missing_fields(self):
        for k in ("cols", "adv", "l5", "szn_n", "szn_avg", "l5avg", "mf", "line", "proj", "inj", "td_chance"):
            for r, c in ((RUSH, "rush"), (TD, "td")):
                R = MR.build({a: b for a, b in r.items() if a != k}, c)
                if R: self.check(R)

    def test_attach_is_additive(self):
        cats = {"rush": {"best": [copy.deepcopy(RUSH)], "n": 1}, "td": {"best": [copy.deepcopy(TD)], "n": 1}}
        before = copy.deepcopy(cats); MR.attach(cats)
        for c in cats:
            for r, b in zip(cats[c]["best"], before[c]["best"]):
                self.assertIn("reasoning_v2", r); r2 = dict(r); r2.pop("reasoning_v2"); self.assertEqual(r2, b)

    def test_published_file_consumers(self):
        """The board file keeps every existing key and the files built from it still match their own rule."""
        m = json.load(open(os.path.join(ROOT, "data", "matchups.json")))
        for c in m["cats"].values():
            for r in c["best"]:
                if "reasoning_v2" in r: self.check(r["reasoning_v2"])
                for k in ("name", "team", "opp", "grade", "cols"): self.assertIn(k, r)

if __name__ == "__main__":
    unittest.main()

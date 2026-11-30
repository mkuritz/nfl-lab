"""Bet Lab official_game_status / gold holds upgrade ESPN Doubtful/Q on Hub profiles
(Watson, Nov 30 2026). IR still supersedes; expiry / non-official gold is a no-op."""
import json, os, sys, tempfile, unittest
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import betlab_hub_status as B


def _bl_dir():
    d = Path(tempfile.mkdtemp(prefix="bl-hub-"))
    injuries = {
        "CLE": [{
            "aid": "3122840", "name": "Deshaun Watson", "pos": "QB", "status": "Out",
            "note": "Official game status: Out. Left knee – feared season-ending, pending tests",
            "season": False, "ret": "2026-12-06", "part": "Knee",
        }],
        "CIN": [{
            "aid": "4368003", "name": "Andrei Iosivas", "pos": "WR", "status": "Questionable",
            "note": "Official game status: Questionable. Friday official game status (thumb).",
        }],
    }
    status = {"updated": "2026-11-30T18:24+00:00",
              "players": [["Deshaun Watson", "CLE", "Out"],
                          ["Arden Key", "IND", "Injured Reserve"]]}
    (d / "injuries_nfl.json").write_text(json.dumps(injuries))
    (d / "nfl_status.json").write_text(json.dumps(status))
    return d


class ApplyHoldToInj(unittest.TestCase):
    def test_official_out_beats_espn_doubtful(self):
        bl = {"name": "Deshaun Watson", "team": "CLE", "aid": "3122840", "status": "Out",
              "note": "Official game status: Out. Left knee – feared season-ending, pending tests",
              "official": True, "part": "Knee"}
        cur = {"status": "Doubtful", "note": "ESPN doubtful", "date": "2026-11-30T12:29:00.000+00:00",
               "detail": "Knee", "reserve": False, "ret": "2026-12-06T00:00:00.000+00:00", "current": False}
        out = B.apply_hold_to_inj(cur, bl)
        self.assertIsNotNone(out)
        self.assertEqual(out["status"], "Out")
        self.assertIn("Left knee", out["note"])
        self.assertFalse(out.get("reserve"))
        self.assertFalse(out.get("season"))
        self.assertEqual(out["ret"], cur["ret"])
        self.assertEqual(out["detail"], "Knee")

    def test_official_out_beats_questionable(self):
        bl = {"status": "Out", "official": True, "note": "Official game status: Out. x"}
        self.assertEqual(B.apply_hold_to_inj({"status": "Questionable"}, bl)["status"], "Out")

    def test_ir_in_profile_is_not_downgraded_to_out(self):
        bl = {"status": "Out", "official": True, "note": "Official game status: Out. x"}
        self.assertIsNone(B.apply_hold_to_inj({"status": "Injured Reserve", "season": True}, bl))

    def test_non_official_gold_out_is_not_applied(self):
        # Gold-only Out without the official hold marker must not rewrite the profile.
        bl = {"status": "Out", "official": False, "note": "Just gold Out"}
        self.assertIsNone(B.apply_hold_to_inj({"status": "Doubtful"}, bl))

    def test_same_or_lesser_status_is_noop(self):
        bl = {"status": "Out", "official": True, "note": "Official game status: Out. x"}
        self.assertIsNone(B.apply_hold_to_inj({"status": "Out"}, bl))
        self.assertIsNone(B.apply_hold_to_inj({"status": "Injured Reserve"}, bl))


class ApplyToPlayersDir(unittest.TestCase):
    def test_patches_watson_profile_only(self):
        bl = _bl_dir()
        hub = Path(tempfile.mkdtemp(prefix="hub-"))
        pdir = hub / "players"
        pdir.mkdir()
        watson = {"id": "3122840", "name": "Deshaun Watson", "team": "CLE", "pos": "QB",
                  "inj": {"status": "Doubtful", "note": "ESPN", "reserve": False,
                          "ret": "2026-12-06T00:00:00.000+00:00", "current": False, "detail": "Knee"}}
        key = {"id": "456", "name": "Arden Key", "team": "IND", "pos": "DE",
               "inj": {"status": "Questionable", "note": "ankle"}}
        iosivas = {"id": "4368003", "name": "Andrei Iosivas", "team": "CIN", "pos": "WR",
                   "inj": {"status": "Questionable"}}
        (pdir / "3122840.json").write_text(json.dumps(watson))
        (pdir / "456.json").write_text(json.dumps(key))
        (pdir / "4368003.json").write_text(json.dumps(iosivas))
        n, changes, used = B.apply_to_players_dir(str(hub), betlab_data=str(bl), local_dir=str(bl))
        self.assertEqual(used, str(bl))
        self.assertEqual(n, 1)
        self.assertEqual(changes[0]["name"], "Deshaun Watson")
        self.assertEqual(changes[0]["from"], "Doubtful")
        self.assertEqual(changes[0]["to"], "Out")
        w = json.loads((pdir / "3122840.json").read_text())
        self.assertEqual(w["inj"]["status"], "Out")
        self.assertIn("Left knee", w["inj"]["note"])
        self.assertFalse(w["inj"].get("season"))
        # Gold IR for Arden Key has no official hold marker — must not change the profile.
        k = json.loads((pdir / "456.json").read_text())
        self.assertEqual(k["inj"]["status"], "Questionable")
        # Official Q hold on a profile already Q — no change.
        i = json.loads((pdir / "4368003.json").read_text())
        self.assertEqual(i["inj"]["status"], "Questionable")

    def test_enrich_hub_status(self):
        bl = _bl_dir()
        hub = {
            "3122840": {"aid": "3122840", "player": "Deshaun Watson", "team": "CLE",
                        "status": "Doubtful", "note": "ESPN", "src": "player"},
        }
        out, n, used = B.enrich_hub_status(hub, betlab_data=str(bl), local_dir=str(bl))
        self.assertGreaterEqual(n, 1)
        self.assertEqual(out["3122840"]["status"], "Out")
        self.assertIn("Left knee", out["3122840"].get("note") or "")
        self.assertEqual(out["3122840"]["src"], "betlab_official")


if __name__ == "__main__":
    unittest.main()

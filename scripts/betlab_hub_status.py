"""Honor Bet Lab official_game_status / gold holds on NFL Hub player profiles (display only).

Unexpired official holds (and the already-applied gold status they produce) that are more
restrictive than the ESPN injury stamp on a profile win — e.g. official Out over a later
ESPN Doubtful or Questionable (Watson, Nov 30 2026). A more-restrictive official status
(IR / PUP / NFI / Suspended) still supersedes. After the hold expires, Bet Lab gold
returns to the live feed and this pass is a no-op. Never invents IR or season-ending flags.
"""
from __future__ import annotations

import json
import os
import urllib.request
from pathlib import Path

UA = {"User-Agent": "SportsLabs-NFLHub/1.0"}
BL_DEFAULT = os.environ.get("BETLAB_DATA", "https://betlab.sportslabshq.com/data").rstrip("/")
LOCAL_BL = Path(os.environ.get("BETLAB_ENGINE_DATA", "/workspace/bet-lab-engine/data"))

RANK = {
    "Injured Reserve": 6, "Physically Unable to Perform": 6, "Non-Football Injury": 6,
    "Suspended": 6, "Reserve/PUP": 6, "Reserve/NFI": 6, "Out for season": 6,
    "Out": 5, "Inactive": 5, "Doubtful": 4, "Questionable": 2, "Probable": 1, "Active": 0,
}
LONG = {
    "Injured Reserve", "Physically Unable to Perform", "Non-Football Injury",
    "Suspended", "Reserve/PUP", "Reserve/NFI",
}


def canon(s):
    s = (s or "").strip()
    l = s.lower()
    if not l or l in ("active", "na", "none", "healthy"):
        return "Active"
    if l in ("ir", "injured reserve") or l.startswith("injured reserve"):
        return "Injured Reserve"
    if "pup" in l or "physically unable" in l:
        return "Physically Unable to Perform"
    if "nfi" in l or "non-football" in l:
        return "Non-Football Injury"
    if l.startswith("sus"):
        return "Suspended"
    if l in ("out for season", "out for the season"):
        return "Out"
    if l in ("out", "inactive"):
        return "Out"
    if l.startswith("doubt"):
        return "Doubtful"
    if l.startswith("quest") or l == "day-to-day":
        return "Questionable"
    if l.startswith("prob"):
        return "Probable"
    return s


def _rank(s):
    return RANK.get(canon(s), 0)


def _load_json(url_or_path):
    p = Path(str(url_or_path))
    if p.exists():
        return json.loads(p.read_text())
    if str(url_or_path).startswith("http"):
        req = urllib.request.Request(url_or_path, headers=UA)
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode())
    raise FileNotFoundError(url_or_path)


def _index_row(row, team=None):
    name = row.get("name") or row.get("player") or row.get("n")
    tm = (team or row.get("team") or row.get("t") or "").upper()
    aid = str(row.get("aid") or row.get("id") or "")
    status = row.get("status") or row.get("st") or ""
    note = row.get("note") or row.get("why") or ""
    official = bool(row.get("official_game_status")) or str(note).startswith("Official game status:")
    return {
        "name": name, "team": tm, "aid": aid, "status": canon(status) if status else "",
        "note": note, "official": official,
        "part": row.get("part") or row.get("detail") or "",
        "ret": row.get("ret"),
    }


def load_betlab_status(betlab_data=None, local_dir=None):
    """{aid: row} and {(norm name, team): row} from public/local Bet Lab gold + injuries."""
    def _join(root, name):
        root = str(root).rstrip("/")
        if root.startswith("http"):
            return root + "/" + name
        return str(Path(root) / name)

    dirs = []
    for root in (betlab_data, local_dir, LOCAL_BL, BL_DEFAULT):
        if root:
            dirs.append(str(root).rstrip("/"))
    inj, status, used = None, None, None
    for root in dirs:
        got_inj = got_st = None
        try:
            got_inj = _load_json(_join(root, "injuries_nfl.json"))
        except Exception:
            pass
        try:
            got_st = _load_json(_join(root, "nfl_status.json"))
        except Exception:
            pass
        if got_inj is not None or got_st is not None:
            inj, status, used = got_inj, got_st, root
            break
    by_aid, by_nt = {}, {}
    if not inj and not status:
        return by_aid, by_nt, used

    def put(row):
        if not row.get("status"):
            return
        if row.get("aid"):
            prev = by_aid.get(row["aid"])
            # official hold or more-restrictive status wins when merging gold + injuries
            if not prev or (row.get("official") and not prev.get("official")) or _rank(row["status"]) > _rank(prev.get("status")):
                if prev and prev.get("note") and not row.get("note"):
                    row = dict(row, note=prev["note"])
                if prev and prev.get("official"):
                    row = dict(row, official=True, note=row.get("note") or prev.get("note"))
                by_aid[row["aid"]] = row
        if row.get("name") and row.get("team"):
            key = ((row["name"] or "").lower(), row["team"])
            prev = by_nt.get(key)
            if not prev or (row.get("official") and not prev.get("official")) or _rank(row["status"]) > _rank(prev.get("status")):
                if prev and prev.get("official"):
                    row = dict(row, official=True, note=row.get("note") or prev.get("note"))
                by_nt[key] = row

    if isinstance(inj, dict):
        for team, rows in inj.items():
            if not isinstance(rows, list):
                continue
            for r in rows:
                if isinstance(r, dict):
                    put(_index_row(r, team))
    for p in (status or {}).get("players") or []:
        if isinstance(p, (list, tuple)) and len(p) >= 3:
            put({"name": p[0], "team": p[1], "status": p[2], "note": "", "aid": ""})
        elif isinstance(p, dict):
            put(_index_row(p))
    return by_aid, by_nt, used


def lookup(by_aid, by_nt, aid=None, name=None, team=None):
    aid = str(aid or "")
    if aid and aid in by_aid:
        return by_aid[aid]
    if name and team:
        return by_nt.get(((name or "").lower(), (team or "").upper()))
    return None


def apply_hold_to_inj(current, betlab_row):
    """Return updated inj dict if an unexpired official/gold hold is more restrictive, else None.

    Only upgrades ESPN Doubtful / Questionable / Probable / Active / missing to a more
    restrictive Bet Lab official hold (Out) or official/gold long-term status (IR, etc.).
    Preserves existing ret / reserve / season flags; does not invent season-ending or IR
    when Bet Lab only says Out.
    """
    if not betlab_row or not betlab_row.get("status"):
        return None
    # Only apply official holds, or gold that matches an official hold already merged in.
    if not betlab_row.get("official"):
        return None
    cur = current or {}
    cur_st = canon(cur.get("status") or "Active")
    new_st = canon(betlab_row["status"])
    if _rank(new_st) <= _rank(cur_st):
        return None
    out = dict(cur)
    out["status"] = new_st
    if betlab_row.get("note"):
        out["note"] = betlab_row["note"]
    if betlab_row.get("part") and not out.get("detail"):
        out["detail"] = betlab_row["part"]
    # Keep ESPN return date / reserve / season flags; never invent them here.
    return out


def apply_to_players_dir(data_dir, betlab_data=None, local_dir=None):
    """Patch data/players/*.json inj in place. Returns (n_patched, changes)."""
    by_aid, by_nt, used = load_betlab_status(betlab_data, local_dir)
    pdir = Path(data_dir) / "players"
    if not pdir.exists() or not by_aid and not by_nt:
        return 0, [], used
    changes = []
    n = 0
    for fp in pdir.glob("*.json"):
        try:
            p = json.loads(fp.read_text())
        except Exception:
            continue
        row = lookup(by_aid, by_nt, p.get("id") or fp.stem, p.get("name"), p.get("team"))
        new = apply_hold_to_inj(p.get("inj"), row)
        if not new:
            continue
        old = (p.get("inj") or {}).get("status")
        p["inj"] = new
        fp.write_text(json.dumps(p, separators=(",", ":")))
        n += 1
        changes.append({"id": str(p.get("id") or fp.stem), "name": p.get("name"), "team": p.get("team"),
                        "from": old, "to": new.get("status")})
        print("betlab hub status:", p.get("name"), p.get("team"), old, "->", new.get("status"))
    return n, changes, used


def enrich_hub_status(hub, betlab_data=None, local_dir=None):
    """Upgrade a load_hub_status map with more-restrictive official Bet Lab holds.

    Used by the status overlay so a lagging ESPN profile still counts as official Out
    when Bet Lab gold/manual says Out. Returns (hub, n_upgraded, source).
    """
    by_aid, by_nt, used = load_betlab_status(betlab_data, local_dir)
    n = 0
    hub = dict(hub or {})
    seen = set(hub)
    # upgrade existing hub rows
    for aid, h in list(hub.items()):
        row = lookup(by_aid, by_nt, aid, h.get("player"), h.get("team"))
        if not row or not row.get("official"):
            continue
        if _rank(row["status"]) <= _rank(h.get("status")):
            continue
        h = dict(h)
        h["status"] = row["status"]
        if row.get("note"):
            h["note"] = row["note"]
        h["src"] = "betlab_official"
        hub[aid] = h
        n += 1
    # add official holds missing from hub (profile still ESPN-less or skipped)
    for aid, row in by_aid.items():
        if not row.get("official") or aid in seen:
            continue
        if aid not in hub:
            hub[aid] = {
                "aid": aid, "player": row.get("name"), "team": row.get("team"),
                "status": row["status"], "note": row.get("note") or "",
                "src": "betlab_official",
            }
            n += 1
        else:
            # already considered above
            pass
    return hub, n, used

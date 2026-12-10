#!/usr/bin/env python3
"""Matchup Board reasoning (reasoning_v2). Display only, deterministic, template-built.

Reads only fields already on each board row (projection, line, last 5, season, matchup rank columns,
role numbers, status, QB note, posted price). Never invents a number and never changes an existing field.
Adds   row["reasoning_v2"] = {"v": 1, "summary": str, "bullets": [{"k","t"}...], "risk": str}
"""
UNIT = {"td": "TDs", "rush": "rushing yards", "rec": "receiving yards", "pass": "passing yards"}
CAT_NAME = {"td": "an anytime TD", "rush": "rushing yards", "rec": "receiving yards", "pass": "passing yards"}


def _n(x, d=1):
    if x is None:
        return None
    s = ("%." + str(d) + "f") % x
    return s.rstrip("0").rstrip(".") if "." in s else s


def _sg(x):
    return ("%+g" % round(x, 1)) if x is not None else None


def _soft(rk):
    if rk is None:
        return ""
    return "soft" if rk >= 27 else "tough" if rk <= 5 else ""


def _cols(r, k=2):
    """Matchup columns with a rank, strongest signal (farthest from the middle) first."""
    out = []
    for x in r.get("cols") or []:
        if len(x) >= 3 and x[2]:
            out.append(x)
    out.sort(key=lambda x: -abs(x[2] - 16.5))
    return out[:k]


def _col_txt(x, opp):
    label, val, rk = x[0], x[1], x[2]
    raw = x[3] if len(x) > 3 else None
    lab = label
    for pz in ("QB", "RB", "WR", "TE"):
        lab = lab.replace(" to %s/" % pz, " to %ss/" % pz)
    s = "%s: %s %s (#%d" % (opp, lab, _n(val, 2 if val is not None and abs(val) < 10 else 1), rk)
    s += ("; #%d before adjusting for opponents faced and who played)" % raw) if (raw and raw != rk) else ")"
    return s


def _an(n):
    return "an" if str(n).startswith(("8", "11", "18")) else "a"


def build(r, cat):
    if not r or not r.get("name"):
        return None
    name, opp, pos = r["name"], r.get("opp"), r.get("pos")
    td = cat == "td"
    if (td and r.get("td_chance") is None) or (not td and (r.get("proj") is None or r.get("line") is None)):
        return None  # nothing to explain without the number the row is ranked on
    n5 = len(r.get("l5") or [])
    B = []
    adv = r.get("adv") or {}
    allc = [x for x in (r.get("cols") or []) if len(x) >= 3 and x[2]]
    cols = allc[:1] + [x for x in _cols(r, 2) if x not in allc[:1]][:1]
    # ---- projection / chance
    if td:
        if r.get("td_chance") is not None:
            B.append({"k": "Chance", "t": "Our chance to score at least once is %d%%." % r["td_chance"]
                      + (" Season: a TD in %d of %d games (%d%%); 2+ TDs in %d%% of games." % (r["szn_hits"], r["szn_n"], round(100 * r["szn_hits"] / r["szn_n"]), r["td2_szn"]) if r.get("szn_n") and r.get("td2_szn") is not None else "")})
    elif r.get("proj") is not None and r.get("line") is not None:
        diff = r["proj"] - r["line"]
        t = "Projection %s %s against a %s line (%s)." % (_n(r["proj"]), UNIT[cat], _n(r["line"]), _sg(diff))
        if r.get("l5avg") is not None and r.get("szn_avg") is not None and r.get("mf"):
            base = 0.6 * r["l5avg"] + 0.4 * r["szn_avg"]
            if abs(r["mf"] - 1) < 0.005:
                t += " That is his last-5 average (60%) and season average (40%) blended; this defense does not change it."
            else:
                t += " That is %s from his last-5 average (60%%) and season average (40%%), then scaled by \u00d7%s for this defense." % (_n(base), _n(r["mf"], 2))
        B.append({"k": "Projection", "t": t})
    # ---- form
    if n5:
        l5 = r["l5"]
        if td:
            t = "Scored in %d of his last %d games (TDs per game: %s)." % (sum(1 for v in l5 if v > 0), n5, ", ".join(_n(v, 0) for v in l5))
            if r.get("td2_l5") is not None:
                t += " Two or more TDs in %d of the last %d." % (r["td2_l5"], n5)
        else:
            t = ("Cleared %s in %d of his last %d (%s)" % (_n(r["line"]), r.get("hits", 0), n5, ", ".join(_n(v, 0) for v in l5)) if r.get("line") is not None
                 else "Last %d games: %s" % (n5, ", ".join(_n(v, 0) for v in l5))) + ("; last-5 average %s." % _n(r["l5avg"]) if r.get("l5avg") is not None else ".")
            if r.get("szn_n"):
                t += " Season: %d of %d games (%d%%)%s." % (r["szn_hits"], r["szn_n"], round(100 * r["szn_hits"] / r["szn_n"]), ", average %s" % _n(r["szn_avg"]) if r.get("szn_avg") is not None else "")
        B.append({"k": "Recent form", "t": t})
    # ---- opponent
    if cols:
        B.append({"k": "Opponent", "t": "; ".join(_col_txt(x, opp) for x in cols) + ". Ranks run 1 to 32; 32 = allows the most."})
    # ---- role
    role = []
    if adv.get("snap"):
        role.append("%s%% of snaps this season, %s%% over the last 3" % (_n(adv["snap"][0], 0), _n(adv["snap"][1], 0)))
    if cat in ("rush",) and adv.get("car"):
        role.append("%s carries per game (%s over the last 5)" % (_n(adv["car"][0]), _n(adv["car"][1])))
    elif cat in ("rec", "td") and adv.get("tgt") and (adv["tgt"][0] or adv["tgt"][1]):
        role.append("%s targets per game (%s over the last 5)" % (_n(adv["tgt"][0]), _n(adv["tgt"][1])))
    if cat == "td" and adv.get("car") and pos == "RB":
        role.append("%s carries per game" % _n(adv["car"][0]))
    if cat == "pass" and adv.get("ypa") is not None:
        role.append("%s yards per attempt" % _n(adv["ypa"]))
    if adv.get("rz") and adv["rz"][0]:
        role.append("%d red-zone opportunities%s" % (adv["rz"][0], (", %d%% of his team's" % adv["rz"][1]) if adv["rz"][1] is not None else ""))
    if role:
        t = "; ".join(role)
        B.append({"k": "Role", "t": t[0].upper() + t[1:] + "."})
    # ---- availability / price
    if r.get("inj"):
        B.append({"k": "Status", "t": "Listed %s." % r["inj"]})
    if r.get("price") is not None:
        B.append({"k": "Price", "t": "%s %s at %s." % ("Yes" if td else "Over %s" % _n(r["line"]), "%+d" % r["price"], r.get("book") or "the best book")})
    # ---- risk (first that applies)
    risk = None
    base = (0.6 * r["l5avg"] + 0.4 * r["szn_avg"]) if (not td and r.get("l5avg") is not None and r.get("szn_avg") is not None) else None
    if r.get("inj") in ("Doubtful", "Out"):
        risk = "He is listed %s; the numbers only apply if he plays." % r["inj"]
    elif r.get("inj"):
        risk = "He is listed %s. Check his status before kickoff." % r["inj"]
    elif r.get("qb"):
        risk = r["qb"].replace("\u26a0 ", "")
    elif base is not None and base > 0 and r.get("line") is not None and r["line"] < 0.5 * base:
        risk = "The posted line (%s) is far below his recent numbers (blend %s). Confirm the line is current before relying on the gap." % (_n(r["line"]), _n(base))
    elif base is not None and r.get("mf") and r.get("proj") is not None and r["mf"] >= 1.25 and r["proj"] - base > 0.5 * max(r["proj"] - r["line"], 0.1) and r["proj"] > r["line"]:
        risk = "Much of the gap to the line comes from the matchup scaling (\u00d7%s). Without it the blend is %s against %s." % (_n(r["mf"], 2), _n(base), _n(r["line"]))
    elif not td and r.get("szn_n") and r["szn_n"] < 6:
        risk = "Only %d games this season, so the season numbers are a small sample." % r["szn_n"]
    elif not td and n5 >= 4 and r.get("hits", 0) <= 1:
        risk = "He has cleared the line in only %d of his last %d." % (r.get("hits", 0), n5)
    elif td and r.get("td_chance") is not None:
        risk = "Even at %d%%, he fails to score in about %d of 100 games." % (r["td_chance"], 100 - r["td_chance"])
    elif not td and r.get("szn_n") and r["szn_hits"] / r["szn_n"] < 0.5:
        risk = "He has cleared this line in only %d of %d games this season." % (r["szn_hits"], r["szn_n"])
    elif not td and r.get("szn_n"):
        risk = "He missed this line in %d of %d games this season, so a miss is normal." % (r["szn_n"] - r["szn_hits"], r["szn_n"])
    else:
        risk = "One game is a small sample."
    # ---- summary
    soft = [(x[2], x) for x in cols[:1] if _soft(x[2])]
    if soft:
        mu = "a %s matchup (%s, #%d of 32)" % (_soft(soft[0][0]), soft[0][1][0], soft[0][0])
    else:
        mu = "an average matchup" if cols else "this week's matchup"
    if td:
        s = "%s has %s %d%% chance to score against %s, %s; grade %s." % (name, _an(r.get("td_chance") or 0), r.get("td_chance") or 0, opp, mu, r.get("grade"))
    else:
        s = "%s projects %s %s against a %s line (%s) in %s; grade %s." % (name, _n(r.get("proj")), UNIT[cat], _n(r.get("line")), _sg((r.get("proj") or 0) - (r.get("line") or 0)), mu, r.get("grade"))
    return {"v": 1, "summary": s, "bullets": B, "risk": risk}


def attach(cats):
    """cats: {cat: {"best": [rows], ...}}. Adds reasoning_v2 in place; never raises into the caller."""
    n = 0
    for c, v in (cats or {}).items():
        for r in v.get("best", []):
            try:
                x = build(r, c)
                if x:
                    r["reasoning_v2"] = x
                    n += 1
            except Exception as e:
                print("reasoning_v2 skipped for", r.get("name"), e)
    return n

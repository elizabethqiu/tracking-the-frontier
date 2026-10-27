#!/usr/bin/env python3
"""Pull public datasets and write data/series.js for the trend charts.

Sources (see SOURCES.md):
  - Epoch AI, Notable AI Models (CC BY 4.0): training compute and cost per model
  - METR, Time Horizon 1.1 benchmark results: 50% task-completion horizon per model

Usage:  python3 scripts/pull.py          (from the repo root; stdlib only)
Output: data/series.js  ->  window.TTF_SERIES = {...}
"""
import csv, io, json, os, re, sys, urllib.request
from datetime import date

EPOCH_URL = "https://epoch.ai/data/notable_ai_models.csv"
METR_URL = "https://metr.org/assets/benchmark_results_1_1.yaml"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "series.js")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "trackingthefrontier.com data pull"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8")


def num(s):
    try:
        return float(s)
    except (TypeError, ValueError):
        return None


def epoch_models(text):
    rows = []
    for r in csv.DictReader(io.StringIO(text)):
        flop, d = num(r.get("Training compute (FLOP)")), (r.get("Publication date") or "").strip()
        if not flop or not re.match(r"^\d{4}-\d{2}-\d{2}$", d):
            continue
        rows.append({
            "m": r["Model"].strip(),
            "org": (r.get("Organization") or "").strip(),
            "d": d,
            "flop": float(f"{flop:.3g}"),
            "usd": (lambda c: round(c) if c else None)(num(r.get("Training compute cost (2023 USD)"))),
            "conf": (r.get("Confidence") or "").strip(),
            "frontier": (r.get("Frontier model") or "").strip() == "True",
            "domain": (r.get("Domain") or "").split(",")[0].strip(),
        })
    rows.sort(key=lambda x: x["d"])
    return rows


def metr_horizons(text):
    """Minimal parser for METR's results YAML (fixed, shallow structure; avoids a PyYAML dependency)."""
    out, cur, section = [], None, None
    m = re.search(r"from_2023_on:\s*\n(?:\s+\w+:.*\n)*?\s+point_estimate:\s*([\d.]+)", text)
    doubling_2023 = float(m.group(1)) if m else None
    m = re.search(r"all_time_stitched:\s*\n\s+point_estimate:\s*([\d.]+)", text)
    doubling_all = float(m.group(1)) if m else None
    for line in text.splitlines():
        if re.match(r"^  [A-Za-z0-9_.\-]+:\s*$", line):  # a model key under results:
            if cur and cur.get("p50") is not None:
                out.append(cur)
            cur, section = {"id": line.strip()[:-1]}, None
            continue
        if cur is None:
            continue
        s = line.strip()
        if s.startswith("p50_horizon_length:"):
            section = "p50"
        elif s.endswith(":") and not s.startswith("-"):
            if section == "p50" and s not in ("ci_high:", "ci_low:", "estimate:"):
                section = None
            if s.startswith("p80_horizon_length"):
                section = None
        kv = re.match(r"^(\w+):\s*(.+)$", s)
        if not kv:
            continue
        k, v = kv.groups()
        if section == "p50" and k in ("estimate", "ci_low", "ci_high"):
            cur[{"estimate": "p50", "ci_low": "lo", "ci_high": "hi"}[k]] = round(float(v), 2)
        elif k == "is_sota":
            cur["sota"] = v.strip() == "true"
        elif k == "release_date":
            cur["d"] = v.strip()
    if cur and cur.get("p50") is not None:
        out.append(cur)
    for r in out:
        r["m"] = pretty_model(r.pop("id"))
    out = [r for r in out if r.get("d")]
    out.sort(key=lambda x: x["d"])
    return out, {"doubling_days_2023_on": doubling_2023, "doubling_days_all": doubling_all}


def pretty_model(model_id):
    """claude_3_5_sonnet_20241022_inspect -> Claude 3.5 Sonnet; gpt_5_3_codex -> GPT-5.3 Codex."""
    s = re.sub(r"_(inspect|triframe|modular|flock|scaffold\w*)$", "", model_id)
    s = re.sub(r"_(\d{8}|\d{4}_\d{2}_\d{2})$", "", s)  # dated snapshot suffix
    while re.search(r"(?<![a-z])(\d+)_(\d)(?!\d{2})", s):
        s = re.sub(r"(?<![a-z])(\d+)_(\d)(?!\d{2})", r"\1.\2", s, count=1)
    words = []
    for w in s.split("_"):
        if re.match(r"^o\d", w) or re.match(r"^[\d.]+$", w) or w.isdigit():
            words.append(w)
        elif w == "gpt":
            words.append("GPT")
        elif w.startswith("gpt"):
            words.append("GPT-" + w[3:])
        elif w == "early":
            words.append("(early)")
        else:
            words.append(w[:1].upper() + w[1:])
    out = " ".join(words)
    out = re.sub(r"GPT ([\d.]+)", r"GPT-\1", out)
    out = re.sub(r"^(o\d) Preview", r"\1-preview", out)
    return out


def main():
    epoch = epoch_models(fetch(EPOCH_URL))
    horizon, meta = metr_horizons(fetch(METR_URL))
    # Sanity check: refuse to overwrite good data if a source changed format or returned junk.
    if len(epoch) < 300 or len(horizon) < 10:
        print(f"refusing to write: only {len(epoch)} compute rows / {len(horizon)} horizon rows", file=sys.stderr)
        return 1
    payload = {"compute": epoch, "horizon": horizon, "horizonMeta": meta,
               "sources": {"compute": "epoch_models", "horizon": "metr_th11_data"}}
    # Only rewrite (and bump the date) when the data itself changed, so scheduled runs don't commit noise.
    if os.path.exists(OUT):
        m = re.search(r"window\.TTF_SERIES = (\{.*\});\s*$", open(OUT).read(), re.S)
        if m:
            old = json.loads(m.group(1)); old.pop("generated", None)
            if old == payload:
                print("no change")
                return 0
    data = {"generated": date.today().isoformat(), **payload}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        f.write("/* Generated by scripts/pull.py on %s. Do not edit by hand. */\n" % data["generated"])
        f.write("window.TTF_SERIES = " + json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ";\n")
    print(f"compute: {len(epoch)} models · horizon: {len(horizon)} models · wrote {os.path.relpath(OUT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

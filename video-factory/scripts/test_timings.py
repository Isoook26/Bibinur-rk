#!/usr/bin/env python3
"""Проверки timings.json: python3 scripts/test_timings.py <slug>"""
import json, re, sys
from pathlib import Path

slug = sys.argv[1]
root = Path(__file__).resolve().parent.parent
t = json.loads((root / "public" / slug / "timings.json").read_text())
ep = json.loads((root / "episodes" / slug / "episode.json").read_text())
ep["lines"] = [l for l in ep["lines"] if not l.get("cut")]  # вырезанные фразы в ролик не входят
norm = lambda w: re.sub(r"[^\wёЁ]", "", w.lower())

assert len(t["lines"]) == len(ep["lines"]), "потеряны строки"
prev = 0.0
for i, l in enumerate(t["lines"]):
    ws = [w for w in t["words"] if w["line"] == i]
    # все слова строки на месте (тире приклеено к соседу)
    assert " ".join(w["w"] for w in ws).replace(" —", " —") == " ".join(l["text"].split()), (i, ws)
    assert l["start"] >= prev - 1e-6, f"строки не по порядку: {i}"
    for w in ws:
        assert l["start"] - 1e-3 <= w["start"] < w["end"] <= l["end"] + 1e-3, (i, w)
        assert w["start"] >= prev - 1e-3, ("слова не монотонны", w)
        prev = w["start"]
    # каждое ключевое слово подсвечено
    for h in l.get("hl", []):
        assert any(w["hl"] and norm(w["w"]) == norm(h) for w in ws), f"не подсвечено '{h}' в строке {i + 1}"
assert t["duration"] >= t["lines"][-1]["end"] + 1.5, "финал обрезан"
assert t["lines"][0]["start"] <= 0.2, "хук начинается не сразу"
print(f"OK: {slug}, {t['duration']:.1f} с")

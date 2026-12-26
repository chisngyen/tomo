#!/usr/bin/env python3
"""Validate all unit data, merge audio timings, and compile docs/data/content.json."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UNITS_DIR = ROOT / "data" / "units"
NATO_PATH = ROOT / "data" / "nato.json"
TIMINGS_PATH = ROOT / "data" / "audio_timings.json"
AUDIO_DIR = ROOT / "docs" / "audio"
IMG_DIR = ROOT / "docs" / "img"
OUT_PATH = ROOT / "docs" / "data" / "content.json"

ROUNDS = [
    {"id": 1, "name": "Đợt 1", "title": "Giao tiếp quầy cơ bản", "level": "A2", "ids": ["u01-d1", "u02-d1", "u03-d1", "u04-d1"]},
    {"id": 2, "name": "Đợt 2", "title": "Phục vụ và trả phòng", "level": "A2", "ids": ["u05-d1", "u06-d1", "u07-d1", "u08-d1"]},
    {"id": 3, "name": "Đợt 3", "title": "Ca trực thực chiến", "level": "B1", "ids": ["u01-d2", "u02-d2", "u03-d2", "u04-d2"]},
    {"id": 4, "name": "Đợt 4", "title": "Xử lý tình huống khó", "level": "B1", "ids": ["u05-d2", "u06-d2", "u07-d2", "u08-d2"]},
]
ROUND_BY_ID = {did: r["id"] for r in ROUNDS for did in r["ids"]}


def check_img(rel: str, errors: list[str]) -> str:
    full = IMG_DIR / rel
    if not full.exists() or full.stat().st_size < 1000:
        errors.append(f"Missing or tiny image file: docs/img/{rel}")
    return f"img/{rel}"


def scan_forbidden_chars(obj: object, where: str, errors: list[str]) -> None:
    if isinstance(obj, str):
        if "\u2014" in obj or "\u2013" in obj:
            errors.append(f"{where}: contains em-dash or en-dash: {obj[:60]!r}")
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            scan_forbidden_chars(item, f"{where}[{idx}]", errors)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            scan_forbidden_chars(v, f"{where}.{k}", errors)


def check_audio(rel: str, errors: list[str]) -> str:
    full = AUDIO_DIR / rel
    if not full.exists() or full.stat().st_size < 400:
        errors.append(f"Missing or tiny audio file: docs/audio/{rel}")
    return f"audio/{rel}"


def main() -> int:
    errors: list[str] = []
    timings = json.loads(TIMINGS_PATH.read_text(encoding="utf-8")) if TIMINGS_PATH.exists() else {}
    nato = json.loads(NATO_PATH.read_text(encoding="utf-8"))
    scan_forbidden_chars(nato, "nato", errors)

    for item in nato["items"]:
        item["audio"] = check_audio(f"nato/{item['letter'].lower()}.mp3", errors)

    units = []
    seen_ids: set[str] = set()
    unit_files = sorted(UNITS_DIR.glob("unit-*.json"))
    if not unit_files:
        errors.append("No unit-*.json files found in data/units/")

    totals = {"vocab": 0, "collocations": 0, "dialogues": 0, "roleplays": 0}

    for uf in unit_files:
        u = json.loads(uf.read_text(encoding="utf-8"))
        scan_forbidden_chars(u, uf.name, errors)

        for v in u["vocab"]:
            if v["id"] in seen_ids:
                errors.append(f"Duplicate id: {v['id']}")
            seen_ids.add(v["id"])
            v["audio"] = check_audio(f"vocab/{v['id']}.mp3", errors)
            v["ex_audio"] = check_audio(f"vocab/{v['id']}-ex.mp3", errors)
            totals["vocab"] += 1

        for c in u["collocations"]:
            if c["id"] in seen_ids:
                errors.append(f"Duplicate id: {c['id']}")
            seen_ids.add(c["id"])
            if "___" not in c["gap_sentence"]:
                errors.append(f"{c['id']}: gap_sentence missing '___'")
            if c["answer"] not in c["options"]:
                errors.append(f"{c['id']}: answer {c['answer']!r} not in options")
            c["audio"] = check_audio(f"collocs/{c['id']}.mp3", errors)
            c["ex_audio"] = check_audio(f"collocs/{c['id']}-ex.mp3", errors)
            totals["collocations"] += 1

        for d in u["dialogues"]:
            did = d["id"]
            if did in seen_ids:
                errors.append(f"Duplicate id: {did}")
            seen_ids.add(did)
            d["audio"] = check_audio(f"dialogues/{did}.mp3", errors)
            d["img"] = check_img(f"{did}.webp", errors)
            d["round"] = ROUND_BY_ID.get(did, 1)
            t_info = timings.get(did)
            if not t_info:
                errors.append(f"{did}: missing timing entry in data/audio_timings.json")
            elif len(t_info["lines"]) != len(d["lines"]):
                errors.append(f"{did}: timing count {len(t_info['lines'])} != lines {len(d['lines'])}")
            else:
                d["duration"] = t_info["duration"]
                for line, span in zip(d["lines"], t_info["lines"]):
                    line["s"] = span["s"]
                    line["e"] = span["e"]
            for qi, q in enumerate(d["quiz"]):
                if not (0 <= q["ans"] < len(q["options"])):
                    errors.append(f"{did}.quiz[{qi}]: ans out of range")
                if not (0 <= q["line_idx"] < len(d["lines"])):
                    errors.append(f"{did}.quiz[{qi}]: line_idx out of range")
            totals["dialogues"] += 1

        u["thumb"] = f"img/{u['id']}-d1.webp"

        for r in u["roleplays"]:
            if r["id"] in seen_ids:
                errors.append(f"Duplicate id: {r['id']}")
            seen_ids.add(r["id"])
            ok_count = sum(1 for ch in r["choices"] if ch.get("ok"))
            if ok_count != 1:
                errors.append(f"{r['id']}: expected 1 ok choice, got {ok_count}")
            r["guest_audio"] = check_audio(f"roleplay/{r['id']}-g.mp3", errors)
            r["model_audio"] = check_audio(f"roleplay/{r['id']}-r.mp3", errors)
            totals["roleplays"] += 1

        units.append(u)

    avatars = {
        "R": check_img("ava-receptionist.webp", errors),
        "G": check_img("ava-guest.webp", errors),
    }

    if errors:
        print("VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    payload = {
        "version": 2,
        "meta": {
            "app_name": "Front Desk English",
            "tagline": "Tiếng Anh lễ tân khách sạn A2-B1",
            "units_count": len(units),
            **totals,
        },
        "avatars": avatars,
        "rounds": ROUNDS,
        "nato": nato,
        "units": units,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = OUT_PATH.stat().st_size / 1024
    print(
        f"Built {OUT_PATH.relative_to(ROOT)} ({size_kb:.1f} KB) | "
        f"units={len(units)}, vocab={totals['vocab']}, collocations={totals['collocations']}, "
        f"dialogues={totals['dialogues']}, roleplays={totals['roleplays']}, nato={len(nato['items'])}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

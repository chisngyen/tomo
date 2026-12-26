#!/usr/bin/env python3
"""Generate neural MP3 audio assets and exact dialogue timestamps for Tomo."""

from __future__ import annotations

import asyncio
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
UNITS_DIR = ROOT / "data" / "units"
NATO_PATH = ROOT / "data" / "nato.json"
CACHE_PATH = ROOT / "data" / ".audio_cache.json"
TIMINGS_PATH = ROOT / "data" / "audio_timings.json"
AUDIO_OUT = ROOT / "docs" / "audio"

VOICE_WORD = "en-US-AndrewNeural"
VOICE_COLLOC = "en-US-JennyNeural"
VOICE_NATO = "en-GB-RyanNeural"
TURN_GAP_SEC = 0.45
MAX_CONCURRENCY = 5


def sha(obj: object) -> str:
    raw = json.dumps(obj, ensure_ascii=False, sort_keys=True).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()[:16]


def ffprobe_duration(path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


def run_ffmpeg(args: list[str]) -> None:
    res = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {res.stderr.strip()}")


async def synth_raw_mp3(text: str, voice: str, rate: str, dest: Path, sem: asyncio.Semaphore) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    last_err: Exception | None = None
    for attempt in range(5):
        try:
            async with sem:
                comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                await comm.save(str(dest))
            if dest.exists() and dest.stat().st_size > 200:
                return
            raise RuntimeError(f"Empty audio for {dest.name}")
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            await asyncio.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"Failed TTS after 5 tries ({voice}): {text[:40]!r}: {last_err}")


async def synth_compact_clip(
    rel_out: str,
    text: str,
    voice: str,
    rate: str,
    cache: dict[str, str],
    sem: asyncio.Semaphore,
    stats: dict[str, int],
) -> None:
    out_path = AUDIO_OUT / rel_out
    sig = sha({"text": text, "voice": voice, "rate": rate, "v": 1})
    if cache.get(rel_out) == sig and out_path.exists() and out_path.stat().st_size > 400:
        stats["cached"] += 1
        return
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / "raw.mp3"
        await synth_raw_mp3(text, voice, rate, raw, sem)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        run_ffmpeg(
            [
                "-i",
                str(raw),
                "-ar",
                "24000",
                "-ac",
                "1",
                "-b:a",
                "48k",
                "-af",
                "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB",
                str(out_path),
            ]
        )
    cache[rel_out] = sig
    stats["generated"] += 1


async def synth_dialogue(
    dialogue: dict,
    cache: dict[str, str],
    timings: dict[str, dict],
    sem: asyncio.Semaphore,
    stats: dict[str, int],
) -> None:
    did = dialogue["id"]
    rel_out = f"dialogues/{did}.mp3"
    out_path = AUDIO_OUT / rel_out
    sig = sha(
        {
            "voices": dialogue["voices"],
            "rate": dialogue.get("rate", "+0%"),
            "lines": [{"sp": x["sp"], "en": x["en"]} for x in dialogue["lines"]],
            "gap": TURN_GAP_SEC,
            "v": 1,
        }
    )
    if (
        cache.get(rel_out) == sig
        and did in timings
        and out_path.exists()
        and out_path.stat().st_size > 2000
    ):
        stats["cached"] += 1
        return

    rate = dialogue.get("rate", "+0%")
    voices = dialogue["voices"]
    lines = dialogue["lines"]

    with tempfile.TemporaryDirectory() as td:
        td_path = Path(td)
        raw_files: list[Path] = []
        tasks = []
        for idx, line in enumerate(lines):
            raw = td_path / f"line_{idx:02d}.mp3"
            raw_files.append(raw)
            tasks.append(synth_raw_mp3(line["en"], voices[line["sp"]], rate, raw, sem))
        await asyncio.gather(*tasks)

        # Normalize each turn to 24kHz mono WAV and trim trailing/leading excessive silence
        wav_files: list[Path] = []
        durations: list[float] = []
        for idx, raw in enumerate(raw_files):
            wav = td_path / f"line_{idx:02d}.wav"
            run_ffmpeg(
                [
                    "-i",
                    str(raw),
                    "-ar",
                    "24000",
                    "-ac",
                    "1",
                    "-af",
                    "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB:stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB",
                    str(wav),
                ]
            )
            dur = ffprobe_duration(wav)
            wav_files.append(wav)
            durations.append(dur)

        # Build silence gap WAV
        gap_wav = td_path / "gap.wav"
        run_ffmpeg(
            [
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=24000:cl=mono",
                "-t",
                f"{TURN_GAP_SEC:.3f}",
                str(gap_wav),
            ]
        )

        # Concatenate all turns with gap between them
        concat_list = td_path / "list.txt"
        entries: list[str] = []
        line_spans: list[dict[str, float]] = []
        cursor = 0.0
        for idx, (wav, dur) in enumerate(zip(wav_files, durations)):
            s = round(cursor, 2)
            e = round(cursor + dur, 2)
            line_spans.append({"s": s, "e": e})
            entries.append(f"file '{wav.as_posix()}'")
            cursor += dur
            if idx + 1 < len(wav_files):
                entries.append(f"file '{gap_wav.as_posix()}'")
                cursor += TURN_GAP_SEC

        concat_list.write_text("\n".join(entries), encoding="utf-8")
        out_path.parent.mkdir(parents=True, exist_ok=True)
        run_ffmpeg(
            [
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-ar",
                "24000",
                "-ac",
                "1",
                "-b:a",
                "48k",
                str(out_path),
            ]
        )
        total_dur = round(ffprobe_duration(out_path), 2)

    timings[did] = {"duration": total_dur, "lines": line_spans}
    cache[rel_out] = sig
    stats["generated"] += 1


async def main() -> int:
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        print("ERROR: ffmpeg/ffprobe not found on PATH", file=sys.stderr)
        return 1

    t0 = time.time()
    cache = json.loads(CACHE_PATH.read_text(encoding="utf-8")) if CACHE_PATH.exists() else {}
    timings = json.loads(TIMINGS_PATH.read_text(encoding="utf-8")) if TIMINGS_PATH.exists() else {}
    sem = asyncio.Semaphore(MAX_CONCURRENCY)
    stats = {"generated": 0, "cached": 0}

    unit_files = sorted(UNITS_DIR.glob("unit-*.json"))
    nato = json.loads(NATO_PATH.read_text(encoding="utf-8")) if NATO_PATH.exists() else {"items": []}

    clip_jobs: list[tuple[str, str, str, str]] = []
    dialogue_jobs: list[dict] = []

    for uf in unit_files:
        unit = json.loads(uf.read_text(encoding="utf-8"))
        for v in unit["vocab"]:
            clip_jobs.append((f"vocab/{v['id']}.mp3", v["w"], VOICE_WORD, "-8%"))
            clip_jobs.append((f"vocab/{v['id']}-ex.mp3", v["ex"], VOICE_WORD, "-4%"))
        for c in unit["collocations"]:
            spoken_phrase = c["phrase"].replace("...", " ")
            clip_jobs.append((f"collocs/{c['id']}.mp3", spoken_phrase, VOICE_COLLOC, "-6%"))
            clip_jobs.append((f"collocs/{c['id']}-ex.mp3", c["ex"], VOICE_COLLOC, "-4%"))
        for d in unit["dialogues"]:
            dialogue_jobs.append(d)
        for r in unit["roleplays"]:
            clip_jobs.append((f"roleplay/{r['id']}-g.mp3", r["guest_en"], r["guest_voice"], "-4%"))
            clip_jobs.append((f"roleplay/{r['id']}-r.mp3", r["model_en"], r["rec_voice"], "-4%"))

    for item in nato["items"]:
        clip_jobs.append((f"nato/{item['letter'].lower()}.mp3", item["sample"], VOICE_NATO, "-6%"))

    print(f"Syncing {len(clip_jobs)} single clips + {len(dialogue_jobs)} dialogues...")

    # Run clip batches and dialogues concurrently, saving cache even on partial failure
    try:
        await asyncio.gather(
            *(synth_compact_clip(rel, txt, vc, rt, cache, sem, stats) for rel, txt, vc, rt in clip_jobs),
            *(synth_dialogue(d, cache, timings, sem, stats) for d in dialogue_jobs),
        )
    finally:
        CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
        TIMINGS_PATH.write_text(json.dumps(timings, ensure_ascii=False, indent=2), encoding="utf-8")

    total_bytes = sum(p.stat().st_size for p in AUDIO_OUT.rglob("*.mp3"))
    dt = time.time() - t0
    print(
        f"Done in {dt:.1f}s: generated={stats['generated']}, cached={stats['cached']}, "
        f"audio_total={total_bytes / (1024 * 1024):.2f} MB"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))

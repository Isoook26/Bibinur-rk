#!/usr/bin/env python3
"""episode.json -> public/<slug>/{voice.wav, sfx.wav, timings.json}

Голос: ElevenLabs ("tts": "elevenlabs" в episode.json) — тайминги слов из API;
       иначе RHVoice — тайминги слов пропорционально слогам.
Каждая строка синтезируется отдельно (точные границы строк).
Атмосфера: только диегетические звуки (гул, удары, треск, шаги, волны, пульс).

Usage: python3 scripts/build_audio.py episodes/<slug>
"""
import base64
import hashlib
import json
import os
import re
import urllib.error
import urllib.request
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
LEAD_IN = 0.12      # тишина перед первой фразой: хук должен звучать сразу
GAP = 0.22          # пауза между фразами
RULE_GAP = 0.45     # пауза после «правила» и вопросов
TAIL = 2.0          # хвост после последней фразы: финальный экран выбора
VOWELS = set("аеёиоуыэюяaeiouy")


def known_scenes(root: Path, scene_set: str) -> set[str]:
    """Ключи карты сцен из src/scenes/<set>.tsx (export const X_SCENES ... = { key: Comp, ... })."""
    f = root / "src" / "scenes" / f"{scene_set}.tsx"
    if not f.exists():
        sys.exit(f"Нет файла сцен {f}")
    block = re.search(r"_SCENES[^=]*=\s*\{(.*?)\};", f.read_text(), re.S)
    return set(re.findall(r"^\s*(\w+)\s*:", block.group(1), re.M)) if block else set()


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path)) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        data = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    if sr != SR:  # линейный ресэмплинг достаточно для речи
        x_old = np.linspace(0, 1, len(data), endpoint=False)
        x_new = np.linspace(0, 1, int(len(data) * SR / sr), endpoint=False)
        data = np.interp(x_new, x_old, data).astype(np.float32)
    return data


def write_wav(path: Path, data: np.ndarray) -> None:
    data = np.clip(data, -1, 1)
    with wave.open(str(path), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((data * 32767).astype(np.int16).tobytes())


def trim(x: np.ndarray, thr: float = 0.012) -> tuple[np.ndarray, float]:
    """Срезает тишину по краям. Возвращает (звук, сколько секунд срезано в начале)."""
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x, 0.0
    a = max(0, idx[0] - int(0.02 * SR))
    b = min(len(x), idx[-1] + int(0.05 * SR))
    return x[a:b], a / SR


VOICE_FX = ("highpass=f=80,equalizer=f=180:t=q:w=1:g=3,equalizer=f=3500:t=q:w=1.5:g=2,"
            "acompressor=threshold=-18dB:ratio=3:attack=5:release=80,aresample=48000")


def to_wav(src: Path, dst: Path, fx: str) -> np.ndarray:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", fx, "-ac", "1", str(dst)], check=True)
    return read_wav(dst)


Alignment = list[tuple[str, float, float]]  # (символ, начало, конец) в секундах


def synth_eleven(text: str, ep: dict, tmp: Path, i: int, cache: Path) -> tuple[np.ndarray, Alignment]:
    """ElevenLabs /with-timestamps: голос + время каждого символа.
    Ключ подставляет сетевой прокси окружения (или ELEVENLABS_API_KEY).
    Ответы кэшируются в episodes/<slug>/tts_cache — повторная сборка не тратит кредиты."""
    voice_id = ep.get("voiceId", "nPczCjzI2devNBz1zQrb")
    body = {
        "text": text,
        "model_id": ep.get("model", "eleven_multilingual_v2"),
        "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True,
                           "speed": ep.get("speed", 1.0)},
    }
    key = hashlib.sha1(json.dumps([voice_id, body], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
    cached = cache / f"{key}.json"
    if cached.exists():
        res = json.loads(cached.read_text())
    else:
        res = eleven_request(voice_id, body)
        cache.mkdir(parents=True, exist_ok=True)
        cached.write_text(json.dumps(res))
    mp3 = tmp / f"l{i}.mp3"
    mp3.write_bytes(base64.b64decode(res["audio_base64"]))
    al = res.get("alignment") or res["normalized_alignment"]
    chars = list(zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]))
    return to_wav(mp3, tmp / f"l{i}.wav", VOICE_FX.replace("equalizer=f=180:t=q:w=1:g=3,", "")), chars


def eleven_whole(spoken: list[str], ep: dict, tmp: Path, cache: Path) -> tuple[np.ndarray, Alignment, str]:
    """Весь сценарий одним запросом: ровная интонация и громкость, без склеек."""
    full = "\n".join(spoken)
    voice_id = ep.get("voiceId", "nPczCjzI2devNBz1zQrb")
    model = ep.get("model", "eleven_multilingual_v2")
    if model == "eleven_v3":  # v3: живая подача, понимает теги [whispers], [tense]…; stability только 0 / 0.5 / 1
        settings = {"stability": ep.get("stability", 0.5)}
    else:
        settings = {"stability": ep.get("stability", 0.4), "similarity_boost": 0.8,
                    "style": ep.get("style", 0.3), "use_speaker_boost": True, "speed": ep.get("speed", 1.0)}
    body = {"text": full, "model_id": model, "voice_settings": settings}
    key = hashlib.sha1(json.dumps([voice_id, body], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
    cached = cache / f"{key}.json"
    if cached.exists():
        res = json.loads(cached.read_text())
    else:
        res = eleven_request(voice_id, body)
        cache.mkdir(parents=True, exist_ok=True)
        cached.write_text(json.dumps(res))
    mp3 = tmp / "full.mp3"
    mp3.write_bytes(base64.b64decode(res["audio_base64"]))
    al = res.get("alignment") or res["normalized_alignment"]
    chars = list(zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]))
    if "".join(c for c, _, _ in chars) != full:
        sys.exit("ElevenLabs вернул тайминги не для того текста — проверь episode.json")
    return to_wav(mp3, tmp / "full.wav", "highpass=f=70,aresample=48000"), chars, full


TAG = re.compile(r"\[[^\]]*\]")


def untag(text: str) -> str:
    """Текст без тегов интонации ElevenLabs v3: «[whispers] Тихо» -> «Тихо»."""
    return re.sub(r"\s+", " ", TAG.sub(" ", text)).strip()


def tag_mask(full: str) -> list[bool]:
    m = [False] * len(full)
    for x in TAG.finditer(full):
        for k in range(x.start(), x.end()):
            m[k] = True
    return m


def span_words(full: str, chars: Alignment, lo: int, hi: int, toks: list[str]) -> list[tuple[float, float]] | None:
    """Время слов toks, идущих по порядку в full[lo:hi]."""
    out, pos = [], lo
    for tok in toks:
        core = tok.replace(" —", "")
        k = full.find(core, pos, hi)
        if k < 0:
            return None
        out.append((chars[k][1], chars[k + len(core) - 1][2]))
        pos = k + len(core)
    return out


def proportional(toks: list[str], start: float, end: float) -> list[tuple[float, float]]:
    ws = [word_weight(w) for w in toks]
    spans, acc = [], start
    for wt in ws:
        d = (end - start) * wt / sum(ws)
        spans.append((acc, acc + d))
        acc += d
    return spans


def atempo(audio: np.ndarray, tempo: float) -> np.ndarray:
    with tempfile.TemporaryDirectory() as td:
        src, dst = Path(td) / "in.wav", Path(td) / "out.wav"
        write_wav(src, audio)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", f"atempo={tempo}", str(dst)], check=True)
        return read_wav(dst)


def pause_after(ep: dict, i: int, l: dict) -> float:
    """Пауза после фразы: поле "pause" у строки, иначе по правилам ролика."""
    if "pause" in l:
        return float(l["pause"])
    base = ep.get("pause", 0.3)
    if i == 0:
        return base + 0.3          # дать хуку «удариться»
    if l.get("rule") or l["text"].rstrip().endswith("?"):
        return base + 0.2
    return base


def insert_pauses(audio: np.ndarray, ep: dict, lines: list[dict], words: list[dict], retakes: dict | None = None) -> np.ndarray:
    """Собирает дубль заново: режет его на фразы в самой тихой точке между ними,
    выкидывает фразы с "cut": true и вставляет паузы между оставшимися.
    lines/words правятся на месте (вырезанные удаляются, время сдвигается)."""
    fade = int(0.012 * SR)
    n = len(lines)
    bounds = [0]
    for i in range(n - 1):
        a = int(lines[i]["end"] * SR)
        b = max(a + 1, int(min(lines[i + 1]["start"], len(audio) / SR) * SR))
        win = np.abs(audio[a:b])
        if len(win) > 64:
            win = np.convolve(win, np.ones(64) / 64, mode="same")
        bounds.append(a + int(np.argmin(win)) if len(win) else a)
    bounds.append(len(audio))

    keep = [i for i in range(n) if not lines[i].get("cut")]
    retakes = retakes or {}
    pieces, offset, redone = [], {}, {}
    pos = 0
    for j, i in enumerate(keep):
        seg = audio[bounds[i]:bounds[i + 1]].copy()
        if i in retakes:  # фраза переозвучена отдельно: та же тишина по краям, громкость как у оригинала
            ra, spans = retakes[i]
            lead = max(0.0, lines[i]["start"] - bounds[i] / SR)
            tail = max(0.0, bounds[i + 1] / SR - lines[i]["end"])
            orig = audio[int(lines[i]["start"] * SR):int(lines[i]["end"] * SR)]
            rms = lambda x: float(np.sqrt(np.mean(x ** 2))) + 1e-9
            ra = ra * (rms(orig) / rms(ra))
            seg = np.concatenate([np.zeros(int(lead * SR), np.float32), ra, np.zeros(int(tail * SR), np.float32)])
            t0 = pos / SR + lead
            redone[i] = (t0, t0 + len(ra) / SR, [(a + t0, b + t0) for a, b in spans])
        if len(seg) > 2 * fade:
            seg[:fade] *= np.linspace(0, 1, fade)
            seg[-fade:] *= np.linspace(1, 0, fade)
        offset[i] = pos / SR - bounds[i] / SR
        pieces.append(seg)
        pos += len(seg)
        if j < len(keep) - 1:
            gap = np.zeros(int(pause_after(ep, i, lines[i]) * SR), dtype=np.float32)
            pieces.append(gap)
            pos += len(gap)

    new_index = {i: k for k, i in enumerate(keep)}
    for i, (a, b, spans) in redone.items():
        ws = [w for w in words if w["line"] == i]
        for w, (ws_a, ws_b) in zip(ws, spans):
            w["start"], w["end"] = ws_a - offset[i], max(ws_b, ws_a + 0.05) - offset[i]
        lines[i]["start"], lines[i]["end"] = a - offset[i], b - offset[i]
    kept_words = []
    for w in words:
        if w["line"] in offset:
            w["start"] += offset[w["line"]]
            w["end"] += offset[w["line"]]
            w["line"] = new_index[w["line"]]
            kept_words.append(w)
    kept_lines = []
    for i in keep:
        l = lines[i]
        l["start"] += offset[i]
        l["end"] += offset[i]
        kept_lines.append(l)
    lines[:] = kept_lines
    words[:] = kept_words
    return np.concatenate(pieces).astype(np.float32)


def eleven_request(voice_id: str, body: dict) -> dict:
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), method="POST",
        headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy-injects-key")})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs {e.code}: {e.read().decode(errors='replace')[:400]}")


def words_from_alignment(toks: list[str], text: str, chars: Alignment, shift: float) -> list[tuple[float, float]] | None:
    """Время каждого слова субтитров по таймингам символов. None, если текст не совпал."""
    spoken = "".join(c for c, _, _ in chars)
    if spoken.strip() != text.strip():
        return None
    out, pos = [], 0
    for tok in toks:
        core = tok.replace(" —", "")
        k = spoken.find(core, pos)
        if k < 0:
            return None
        out.append((chars[k][1] - shift, chars[k + len(core) - 1][2] - shift))
        pos = k + len(core)
    return out


def synth_rhvoice(text: str, ep: dict, tmp: Path, i: int) -> np.ndarray:
    raw = tmp / f"l{i}.wav"
    subprocess.run(["RHVoice-test", "-p", ep.get("voice", "aleksandr-hq"), "-r", str(ep.get("rate", 120)), "-o", str(raw)],
                   input=text.encode(), check=True)
    return to_wav(raw, tmp / f"l{i}fx.wav", VOICE_FX)


def word_weight(w: str) -> float:
    core = re.sub(r"[^\wёЁ]", "", w.lower())
    v = sum(ch in VOWELS for ch in core)
    v += 2 * sum(ch.isdigit() for ch in core)  # «90» читается длинно
    weight = max(1.0, float(v))
    if re.search(r"[.,:;!?—–]$", w) or w in {"—", "–"}:
        weight += 0.8
    return weight


def split_words(text: str) -> list[str]:
    # тире — не отдельное слово в субтитрах, приклеиваем к предыдущему
    out: list[str] = []
    for tok in text.split():
        if tok in {"—", "–"} and out:
            out[-1] += " —"
        else:
            out.append(tok)
    return out


def norm(w: str) -> str:
    return re.sub(r"[^\wёЁ]", "", w.lower())


# ---------------------------------------------------------------- SFX ----
rng = np.random.default_rng(7)


def lp(x, f):
    return sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)


def bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)


def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)


def add(buf, at, sig, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def thump(dur=0.18, f=60, decay=0.05):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t * (1 - 0.3 * t / dur)) * env(n, 0.003, decay)


def boom(dur=2.6):
    n = int(dur * SR)
    noise = lp(rng.standard_normal(n), 140) * 6
    sub = np.sin(2 * np.pi * 38 * np.arange(n) / SR)
    return (noise + sub * 0.9) * env(n, 0.01, 0.7)


def crack(dur=0.9):
    n = int(dur * SR)
    out = np.zeros(n)
    for k in range(7):
        m = int(rng.uniform(0.02, 0.08) * SR)
        burst = bp(rng.standard_normal(m), 900, 5000) * env(m, 0.001, 0.015)
        add(out, rng.uniform(0, dur * 0.7), burst, rng.uniform(0.3, 0.8))
    add(out, 0.15, lp(rng.standard_normal(int(0.7 * SR)), 300) * env(int(0.7 * SR), 0.005, 0.2) * 3, 0.8)
    return out


def step():
    m = int(0.09 * SR)
    return lp(rng.standard_normal(m), 600) * env(m, 0.002, 0.02) * 3 + thump(0.09, 90, 0.02) * 0.5


def waves(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    swell = 0.5 + 0.5 * np.sin(2 * np.pi * 0.25 * t - np.pi / 2)
    return bp(rng.standard_normal(n), 200, 2500) * swell * 0.5


def cough():
    out = np.zeros(int(0.7 * SR))
    for k, at in enumerate((0.0, 0.26)):
        m = int(0.2 * SR)
        burst = bp(rng.standard_normal(m), 250, 2200) * env(m, 0.004, 0.06) * 3
        add(out, at, burst + thump(0.2, 110, 0.05) * 0.4, 1.0 - 0.3 * k)
    return out


def tick():
    m = int(0.03 * SR)
    return bp(rng.standard_normal(m), 2500, 6000) * env(m, 0.0005, 0.006) * 2


def whistle(dur=1.6):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    tone = sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((440, 1), (554, 0.7), (660, 0.5)))
    breath = bp(rng.standard_normal(n), 400, 3000) * 0.3
    return (tone * 0.4 + breath) * np.minimum(1, tt / 0.15) * np.clip((dur - tt) / 0.4, 0, 1) * 0.5


def music_bed(total: float) -> np.ndarray:
    """Тихая подложка: мягкий пэд Am–F–C–G + редкие «капли» арпеджио. Свой синтез, без чужих треков."""
    n = int(total * SR)
    t = np.arange(n) / SR
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    chords = [(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]  # Am F C G
    bar = 4.0
    out = np.zeros(n)
    for k in range(int(total / bar) + 2):
        notes = chords[k % 4]
        a, b = int(max(0, (k * bar - 0.6)) * SR), int(min(total, (k + 1) * bar + 0.6) * SR)
        if a >= n:
            break
        tt = t[a:b] - k * bar
        envl = np.clip((tt + 0.6) / 1.2, 0, 1) * np.clip(((bar + 0.6) - tt) / 1.2, 0, 1)
        sig = sum(np.sin(2 * np.pi * hz(m) * t[a:b]) + 0.25 * np.sin(2 * np.pi * 2 * hz(m) * t[a:b]) for m in notes)
        sig += 0.8 * np.sin(2 * np.pi * hz(notes[0] - 24) * t[a:b])
        out[a:b] += sig * envl * 0.12
        for j in range(8):  # арпеджио восьмыми, очень тихо
            at = k * bar + j * 0.5
            m = notes[j % 3] + 12
            i0 = int(at * SR)
            if i0 >= n:
                break
            seg = int(0.45 * SR)
            ts = np.arange(min(seg, n - i0)) / SR
            out[i0:i0 + len(ts)] += np.sin(2 * np.pi * hz(m) * ts) * np.exp(-ts / 0.18) * 0.05
    out = lp(out, 2500)
    return out * np.clip(t / 1.5, 0, 1)


def build_sfx(lines: list[dict], total: float, ambience: str = "volcano") -> np.ndarray:
    n = int(total * SR)
    buf = np.zeros(n)
    t = np.arange(n) / SR
    rumble = lp(np.cumsum(rng.standard_normal(n)) * 0.002, 90)
    rumble /= np.max(np.abs(rumble)) + 1e-9
    grow = 0.35 + 0.65 * (t / total)
    if ambience == "music":
        buf += music_bed(total)
    elif ambience == "cinema":  # фойе: далёкий гул голосов и вентиляции
        buf += bp(rng.standard_normal(n), 200, 1200) * 0.012 + rumble * 0.05
        film_from = next((l["start"] for l in lines if l.get("sfx") == "film"), None)
        if film_from is not None:  # фильм за дверью: глухая музыка и басы, нарастают
            film = lp(music_bed(total), 500) * 1.6 + rumble * 0.12
            buf += film * np.clip((t - film_from) / 1.5, 0, 1)
    elif ambience == "volcano":  # низкий гул вулкана, нарастает к финалу
        buf += rumble * 0.22 * grow
    else:  # тихий «комнатный» фон: тревожно, но не гудит
        buf += rumble * 0.08 * grow + bp(rng.standard_normal(n), 150, 900) * 0.006
    # шелест падающего пепла с 4-й сцены
    ash_from = next((l["start"] for l in lines if l["scene"] in ("ashfall",)), total)
    hiss = bp(rng.standard_normal(n), 2500, 8000) * 0.025
    buf += hiss * (t > ash_from)
    for l in lines:
        s, e = l["start"], l["end"]
        kind = l.get("sfx")
        if kind == "boom":
            add(buf, 0.0 if s < 0.3 else s, boom(), 0.9)
        elif kind == "cough":
            add(buf, max(0.0, s - 0.05), cough(), 0.6)
            add(buf, e + 0.05, cough(), 0.35)
        elif kind == "tick":
            x = s
            while x < total - 0.5:
                add(buf, x, tick(), 0.18)
                x += 1.0
        elif kind == "drums":
            x = s
            while x < e + 0.4:
                add(buf, x, thump(0.25, 70, 0.08), 0.5)
                add(buf, x + 0.25, thump(0.12, 120, 0.03), 0.3)
                x += 0.5
        elif kind == "whistle":
            add(buf, e - 0.4, whistle(), 0.5)
        elif kind == "crack":
            add(buf, s + 0.3, crack(), 0.7)
        elif kind == "steps":
            x = s
            while x < e + 0.3:
                add(buf, x, step(), 0.35)
                x += 0.28
        elif kind == "rewind":  # перемотка плёнки: свист, уходящий вверх
            d = 1.4
            tt = np.arange(int(d * SR)) / SR
            f = 300 + 2600 * (tt / d) ** 2
            sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + bp(rng.standard_normal(len(tt)), 2000, 6000) * 0.3
            add(buf, s + 0.1, sig * np.sin(np.pi * tt / d), 0.35)
        elif kind == "waves":
            add(buf, s, waves(e - s + 0.5), 0.6)
        elif kind == "heart":
            x = s
            while x < e + 0.3:
                add(buf, x, thump(0.16, 55, 0.05), 0.55)
                add(buf, x + 0.2, thump(0.16, 50, 0.05), 0.4)
                x += 0.85
    # финальный хвост: последний удар сердца и тишина
    fade = np.clip((total - t) / 0.8, 0, 1)
    return buf * fade

def forced_align(mp3: bytes, text: str, cache: Path) -> list[tuple[float, float]]:
    """ElevenLabs Forced Alignment: точное время слов по реальному звуку (кэшируется)."""
    key = hashlib.sha1(mp3 + text.encode()).hexdigest()[:16]
    cached = cache / f"fa_{key}.json"
    if cached.exists():
        res = json.loads(cached.read_text())
    else:
        bnd = "----vf" + key
        body = (f"--{bnd}\r\nContent-Disposition: form-data; name=\"text\"\r\n\r\n{text}\r\n"
                f"--{bnd}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.mp3\"\r\n"
                f"Content-Type: audio/mpeg\r\n\r\n").encode() + mp3 + f"\r\n--{bnd}--\r\n".encode()
        req = urllib.request.Request("https://api.elevenlabs.io/v1/forced-alignment", data=body, method="POST",
            headers={"Content-Type": f"multipart/form-data; boundary={bnd}",
                     "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy-injects-key")})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                res = json.loads(r.read())
        except urllib.error.HTTPError as e:
            sys.exit(f"ElevenLabs forced-alignment {e.code}: {e.read().decode(errors='replace')[:400]}")
        cache.mkdir(parents=True, exist_ok=True)
        cached.write_text(json.dumps(res, ensure_ascii=False))
    return [(w["start"], w["end"]) for w in res["words"] if w["text"].strip()]


def speech_bounds(a: np.ndarray) -> tuple[float, float]:
    """Где в дубле реально звучит голос (включая вздохи/смех от тегов)."""
    fr = int(0.01 * SR)
    e = np.array([np.sqrt(np.mean(a[j:j + fr] ** 2)) for j in range(0, len(a) - fr, fr)])
    act = np.where(e > 0.06 * e.max())[0]
    return act[0] * 0.01, act[-1] * 0.01 + 0.01


def dialogue(ep: dict, ep_path: Path, slug: str, out: Path, scene_set: str) -> None:
    """Диалог: каждая реплика — своим голосом (ep.voices[who]), отдельным запросом с кэшем.
    Громкость реплик выравнивается, между ними — паузы (pause у строки или ep.pause)."""
    voices = ep["voices"]
    target = 0.08  # RMS реплики
    pieces, lines, words = [np.zeros(int(LEAD_IN * SR), np.float32)], [], []
    pos = LEAD_IN
    for i, l in enumerate(ep["lines"]):
        say = l.get("say", l["text"])
        with tempfile.TemporaryDirectory() as td:
            a, chars, full = eleven_whole([say], {**ep, "voiceId": voices[l["who"]]}, Path(td), ep_path / "tts_cache")
            mp3 = (Path(td) / "full.mp3").read_bytes()
        toks = split_words(l["text"])
        spans = forced_align(mp3, untag(say).strip(), ep_path / "tts_cache")
        if len(spans) != len(toks):
            sys.exit(f"Строка {i + 1}: forced alignment дал {len(spans)} слов, в тексте {len(toks)}")
        s0, s1 = speech_bounds(a)
        a0 = max(0.0, min(s0, spans[0][0]) - 0.04)
        a1 = min(len(a) / SR, max(s1, spans[-1][1]) + 0.08)
        seg = a[int(a0 * SR):int(a1 * SR)].copy()
        rms = float(np.sqrt(np.mean(seg ** 2))) + 1e-9
        seg *= target / rms
        f = int(0.01 * SR)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        hl = {norm(h) for h in l.get("hl", [])}
        for w, (x, y) in zip(toks, spans):
            words.append({"w": w, "start": round(pos + x - a0, 3), "end": round(pos + max(y, x + 0.05) - a0, 3), "line": i, "hl": norm(w) in hl})
        line = {k: v for k, v in l.items() if k not in ("say",)}
        line["start"] = round(pos + spans[0][0] - a0, 3)
        line["end"] = round(pos + spans[-1][1] - a0, 3)
        if l.get("tagWord"):  # момент появления плашки — по слову
            w = next((w for w in words if w["line"] == i and w["w"] == l["tagWord"]), None)
            line["tagAt"] = round(w["start"] - line["start"], 3) if w else 0.0
        lines.append(line)
        pieces.append(seg)
        pos += len(seg) / SR
        if i < len(ep["lines"]) - 1:
            gap = float(l.get("pause", ep.get("pause", 0.25)))
            pieces.append(np.zeros(int(gap * SR), np.float32))
            pos += gap
    audio = np.concatenate(pieces)
    tempo = float(ep.get("tempo", 1.0))
    if tempo != 1.0:  # ускорение без смены высоты голоса
        audio = atempo(audio, tempo)
        for x in lines + words:
            x["start"], x["end"] = round(x["start"] / tempo, 3), round(x["end"] / tempo, 3)
        for x in lines:
            if "tagAt" in x:
                x["tagAt"] = round(x["tagAt"] / tempo, 3)
    total = len(audio) / SR + TAIL + (2.5 if ep.get("outro") else 0)
    voice = np.concatenate([audio, np.zeros(int(total * SR) - len(audio), np.float32)])
    finish(ep, slug, out, voice, lines, words, total, scene_set)


# --------------------------------------------------------------- main ----
def main(ep_dir: str) -> None:
    ep_path = Path(ep_dir)
    slug = ep_path.name
    ep = json.loads((ep_path / "episode.json").read_text())
    root = Path(__file__).resolve().parent.parent
    out = root / "public" / slug
    out.mkdir(parents=True, exist_ok=True)

    scene_set = ep.get("sceneSet", slug)
    known = known_scenes(root, scene_set)
    for i, l in enumerate(ep["lines"]):
        if l["scene"] not in known:
            sys.exit(f"Строка {i + 1}: неизвестная сцена '{l['scene']}'. В {scene_set}.tsx есть: {sorted(known)}")

    if ep.get("tts") == "elevenlabs" and ep.get("ttsMode") == "dialogue":
        dialogue(ep, ep_path, slug, out, scene_set)
        return

    if ep.get("tts") == "elevenlabs" and ep.get("ttsMode") != "perLine":
        with tempfile.TemporaryDirectory() as td:
            spoken = [l.get("say", l["text"]) for l in ep["lines"]]
            audio, chars, full = eleven_whole(spoken, ep, Path(td), ep_path / "tts_cache")
        lines, words, pos = [], [], 0
        tagged = tag_mask(full)
        for i, (l, sp) in enumerate(zip(ep["lines"], spoken)):
            lo, hi = pos, pos + len(sp)
            pos = hi + 1
            nz = [k for k in range(lo, hi) if not full[k].isspace() and not tagged[k]]
            start, end = chars[nz[0]][1], chars[nz[-1]][2]
            toks = split_words(l["text"])
            spans = span_words(full, chars, lo, hi, split_words(untag(sp)))
            if not spans or len(spans) != len(toks):
                spans = proportional(toks, start, end)
            hl = {norm(h) for h in l.get("hl", [])}
            for w, (a, b) in zip(toks, spans):
                words.append({"w": w, "start": a, "end": max(b, a + 0.05), "line": i, "hl": norm(w) in hl})
            lines.append({**{k: v for k, v in l.items() if k not in ("say", "retake")}, "start": start, "end": end})
        retakes = {}
        for i, l in enumerate(ep["lines"]):
            if l.get("retake"):  # точечная правка одной фразы без переозвучки всего ролика
                with tempfile.TemporaryDirectory() as td:
                    ra, rchars, rfull = eleven_whole([l["retake"]], ep, Path(td), ep_path / "tts_cache")
                rmask = tag_mask(rfull)
                nz = [k for k in range(len(rfull)) if not rfull[k].isspace() and not rmask[k] and rfull[k] != "\u0301"]
                a0, b0 = max(0.0, rchars[nz[0]][1] - 0.03), rchars[nz[-1]][2] + 0.08
                toks = split_words(l["text"])
                sp = span_words(rfull, rchars, 0, len(rfull), split_words(untag(l["retake"])))
                if not sp or len(sp) != len(toks):
                    sp = proportional(toks, rchars[nz[0]][1], rchars[nz[-1]][2])
                retakes[i] = (ra[int(a0 * SR):int(b0 * SR)], [(x - a0, y - a0) for x, y in sp])
        audio = insert_pauses(audio, ep, lines, words, retakes)
        tempo = float(ep.get("tempo", 1.0))
        if tempo != 1.0:  # ускорение без смены высоты голоса; бесплатно, без повторной озвучки
            audio = atempo(audio, tempo)
            for x in lines + words:
                x["start"], x["end"] = x["start"] / tempo, x["end"] / tempo
        # хук звучит сразу: срезаем тишину в начале, оставляем LEAD_IN
        shift = max(0.0, lines[0]["start"] - LEAD_IN)
        audio = audio[int(shift * SR):]
        for x in lines + words:
            x["start"] = round(x["start"] - shift, 3)
            x["end"] = round(x["end"] - shift, 3)
        tail = TAIL + (2.5 if ep.get("outro") else 0)
        total = max(len(audio) / SR, lines[-1]["end"]) + tail
        voice = np.concatenate([audio, np.zeros(int(total * SR) - len(audio), dtype=np.float32)])
        finish(ep, slug, out, voice, lines, words, total, scene_set)
        return

    voice = np.zeros(int(LEAD_IN * SR), dtype=np.float32)
    lines, words = [], []
    with tempfile.TemporaryDirectory() as td:
        for i, l in enumerate(ep["lines"]):
            spoken = l.get("say", l["text"])
            chars: Alignment | None = None
            if ep.get("tts") == "elevenlabs":
                clip, chars = synth_eleven(spoken, ep, Path(td), i, ep_path / "tts_cache")
            else:
                clip = synth_rhvoice(spoken, ep, Path(td), i)
            clip, cut = trim(clip)
            start = len(voice) / SR
            voice = np.concatenate([voice, clip])
            end = len(voice) / SR
            gap = RULE_GAP if (l.get("rule") or l["text"].rstrip().endswith("?")) else GAP
            voice = np.concatenate([voice, np.zeros(int(gap * SR), dtype=np.float32)])

            toks = split_words(l["text"])
            hl = {norm(h) for h in l.get("hl", [])}
            # точные тайминги: по произносимым словам; если их столько же, сколько в субтитре, — сопоставляем по порядку
            exact = words_from_alignment(split_words(spoken), spoken, chars, cut) if chars else None
            if exact and len(exact) != len(toks):
                exact = None
            if exact:
                spans = [(start + max(0.0, a), min(end, start + max(a + 0.05, b))) for a, b in exact]
            else:  # пропорционально слогам
                ws = [word_weight(w) for w in toks]
                spans, acc = [], start
                for wt in ws:
                    dur = (end - start) * wt / sum(ws)
                    spans.append((acc, acc + dur))
                    acc += dur
            for w, (a, b) in zip(toks, spans):
                words.append({"w": w, "start": round(a, 3), "end": round(b, 3), "line": i, "hl": norm(w) in hl})
            lines.append({**{k: v for k, v in l.items() if k != "say"},
                          "start": round(start, 3), "end": round(end, 3)})

    tail = TAIL + (2.5 if ep.get("outro") else 0)
    total = len(voice) / SR + tail
    voice = np.concatenate([voice, np.zeros(int(tail * SR), dtype=np.float32)])
    finish(ep, slug, out, voice, lines, words, total, scene_set)


def finish(ep, slug, out, voice, lines, words, total, scene_set) -> None:
    voice = voice / (np.max(np.abs(voice)) + 1e-9) * 0.9
    write_wav(out / "voice.wav", voice)
    sfx = build_sfx(lines, total, ep.get("ambience", "volcano" if slug == "pompeii" else "room"))
    sfx = sfx / (np.max(np.abs(sfx)) + 1e-9) * 0.8
    write_wav(out / "sfx.wav", sfx)

    # огибающая голоса 30 к/с — для движения губ
    fr = SR // 30
    env = np.array([np.sqrt(np.mean(voice[j:j + fr] ** 2)) for j in range(0, len(voice) - fr, fr)])
    env = np.clip(env / (np.percentile(env[env > 0.01], 90) + 1e-9 if (env > 0.01).any() else 1), 0, 1)
    timings = {
        "env": [round(float(v), 2) for v in env],
        "slug": slug,
        "title": ep.get("title", ""),
        "handle": ep.get("handle", ""),
        "sceneSet": scene_set,
        "style": ep.get("style", "survival"),
        "kicker": ep.get("kicker", ""),
        "sfxVolume": ep.get("sfxVolume", 0.55),
        "gaugeLabel": ep.get("gaugeLabel", ""),
        "gaugeType": ep.get("gaugeType", "dial"),
        "gaugeRange": ep.get("gaugeRange"),
        "timerFormat": ep.get("timerFormat", "seconds"),
        "outro": ep.get("outro", ""),
        "duration": round(total, 3),
        "lines": lines,
        "words": words,
    }
    (out / "timings.json").write_text(json.dumps(timings, ensure_ascii=False, indent=1))
    print(f"{slug}: {len(lines)} фраз, {len(words)} слов, {total:.1f} с -> {out}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])

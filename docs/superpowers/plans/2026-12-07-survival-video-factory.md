# Survival Video Factory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use `- [ ]`.

**Goal:** `episodes/<slug>/episode.json` → `out/<slug>.mp4` одной командой.
**Architecture:** Python-скрипт делает голос+тайминги+атмосферу в `public/<slug>/`; Remotion-композиция
`Episode` читает `timings.json` и рисует сцены SVG; `make.sh` связывает всё и рендерит.
**Tech Stack:** Remotion 4, React 18, TypeScript, RHVoice, Python3+numpy, ffmpeg.
**Spec:** docs/superpowers/specs/2026-12-07-survival-video-factory-design.md

## Global Constraints
- 1080×1920, 30 fps; шрифт Montserrat 800/900 (кириллица) из @fontsource.
- Браузер рендера: /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
- Никаких «мемных» звуков.

## Review Focus
- Строка с числами/дефисами («79-й», «90») — слова в субтитрах не теряются и не склеиваются.
- Очень короткая строка (1 слово) — субтитр всё равно виден ≥0.6 с.
- Ключевое слово с пунктуацией («Помпеи.») подсвечивается.
- Неизвестный `scene` в episode.json — понятная ошибка, а не пустой кадр.
- Длина ролика = длине голоса + хвост 1.5 с (финальный экран выбора не обрезается).

### Task 1: Голос и тайминги — `scripts/build_audio.py`
- [ ] `python3 scripts/build_audio.py episodes/pompeii` → `public/pompeii/{voice.wav,sfx.wav,timings.json}`
- [ ] Проверка: `test_timings.py` — слова монотонны, внутри границ строк, все слова на месте, хвост ≥1.5 с.
### Task 2: Композиция и графика — `src/`
- [ ] Episode, Captions, TimerPill, Gauge, SceneCounter, Hero (позы), сцены Помпей, ChoiceCard.
- [ ] Проверка: `npx tsc --noEmit`; стопкадры ключевых моментов `remotion still`.
### Task 3: Сборка — `make.sh` + README
- [ ] `./make.sh pompeii preview` (5 с) и `./make.sh pompeii` (полный) → `out/pompeii.mp4`.
- [ ] Коммит и пуш.

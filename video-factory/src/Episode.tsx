import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "./fonts";
import { SCENE_SETS } from "./scenes";
import { H, Timings, W } from "./types";
import { Captions, Gauge, Handle, keyed, NoirCaptions, Outro, RuleCard, SceneCounter, Thermo, TimerPill, TitleHeader } from "./ui/Overlays";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Episode: React.FC<{ timings: Timings }> = ({ timings }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { lines, words } = timings;

  // текущая фраза держится до начала следующей
  let idx = 0;
  lines.forEach((l, i) => { if (l.start <= t) idx = i; });
  const line = lines[idx];
  const lt = t - line.start;

  // сцена = подряд идущие фразы с одним scene
  let sceneStart = idx;
  while (sceneStart > 0 && lines[sceneStart - 1].scene === line.scene) sceneStart--;
  const st = t - lines[sceneStart].start;
  const sceneOrder: number[] = [];
  lines.forEach((l, i) => { if (i === 0 || lines[i - 1].scene !== l.scene) sceneOrder.push(i); });
  const sceneNo = sceneOrder.indexOf(sceneStart) + 1;

  const SCENES = SCENE_SETS[timings.sceneSet ?? timings.slug] ?? {};
  const Scene = SCENES[line.scene];
  if (!Scene) throw new Error(`Неизвестная сцена "${line.scene}". Есть: ${Object.keys(SCENES).join(", ")}`);
  const lastEnd = lines[lines.length - 1].end;
  const showOutro = !!timings.outro && t > lastEnd + 0.3;

  // камера: «удар» на смене сцены, медленный наезд, тряска на взрывах/треске
  const punch = interpolate(st, [0, 0.22], [1.07, 1], clamp);
  const push = 1 + Math.min(st, 8) * 0.006;
  const shakeAmp = line.sfx === "boom" ? interpolate(lt, [0, 1.6], [26, 3], clamp)
    : line.sfx === "crack" ? interpolate(lt, [0.3, 0.5, 1.3], [0, 18, 0], clamp) : 2;
  const sx = Math.sin(t * 47) * shakeAmp;
  const sy = Math.cos(t * 53) * shakeAmp;

  const ruleNo = lines.slice(0, idx + 1).filter((l) => l.rule).length;
  const captionY = line.scene === "choice" ? 1420 : line.scene === "mouth" ? 1560 : line.scene === "bluelips" ? 1660 : 1440;

  const sfxVolume = timings.sfxVolume ?? 0.55;

  // noir: плавная камера живёт внутри сцены, без таймеров/правил, тихие субтитры, заголовок-хук
  if (timings.style === "noir") {
    return (
      <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <Scene line={line} lt={lt} st={st} t={t} lineInScene={idx - sceneStart}
            talk={t >= line.start - 0.03 && t <= line.end + 0.05 ? timings.env?.[frame] ?? 0 : 0} />
        </svg>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.7) 100%)" }} />
        <TitleHeader kicker={timings.kicker ?? ""} title={timings.title} t={t} until={lines[Math.min(1, lines.length - 1)].end} fps={fps} />
        <NoirCaptions words={words} lineIdx={idx} t={t} fps={fps} y={1560} who={line.who} />
        <Audio src={staticFile(`${timings.slug}/voice.wav`)} />
        <Audio src={staticFile(`${timings.slug}/sfx.wav`)} volume={sfxVolume} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${punch * push})` }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <Scene line={line} lt={lt} st={st} t={t} lineInScene={idx - sceneStart} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
      <TimerPill value={keyed(lines, "timer", t)} t={t} format={timings.timerFormat ?? "seconds"} />
      {timings.gaugeType === "thermo"
        ? <Thermo value={keyed(lines, "gauge", t)} label={timings.gaugeLabel} range={timings.gaugeRange ?? [36.6, 40.5]} t={t} />
        : <Gauge value={keyed(lines, "gauge", t)} label={timings.gaugeLabel} t={t} />}
      <SceneCounter n={sceneNo} total={sceneOrder.length} />
      {line.rule && <RuleCard n={ruleNo} text={line.rule} lt={lt} fps={fps} />}
      {showOutro
        ? <Outro text={timings.outro!} lt={t - lastEnd - 0.3} fps={fps} />
        : <Captions words={words} lineIdx={idx} t={t} fps={fps} y={captionY} />}
      <Handle text={timings.handle} />
      <Audio src={staticFile(`${timings.slug}/voice.wav`)} />
      <Audio src={staticFile(`${timings.slug}/sfx.wav`)} volume={sfxVolume} />
    </AbsoluteFill>
  );
};

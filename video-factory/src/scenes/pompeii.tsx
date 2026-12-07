import React from "react";
import { interpolate, random } from "remotion";
import { Hero } from "../art/Hero";
import { Amphora, Boat, Fallout, Houses, INK, Person, Sky, Street, Vesuvius } from "../art/World";
import { H, SceneProps, W } from "../types";

const FEET = 1640;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Хук: гора взрывается в первом же кадре. */
const Eruption: React.FC<SceneProps> = ({ st }) => (
  <g>
    <Sky id="er" top="#2a0c08" bottom="#ff7a2a" />
    <defs>
      <radialGradient id="erglow">
        <stop offset="0" stopColor="#ffd27a" stopOpacity={0.95} />
        <stop offset="0.45" stopColor="#ff5a14" stopOpacity={0.6} />
        <stop offset="1" stopColor="#ff5a14" stopOpacity={0} />
      </radialGradient>
    </defs>
    <circle cx={W / 2} cy={930} r={620 + 40 * Math.sin(st * 6)} fill="url(#erglow)" />
    <Vesuvius x={W / 2} y={1350} s={1.25} power={1} t={st + 2} />
    {Array.from({ length: 40 }, (_, i) => {
      const p = (st * 0.8 + random(`lf${i}`)) % 1;
      const vx = (random(`lv${i}`) - 0.5) * 700;
      return <circle key={i} cx={W / 2 + vx * p} cy={930 - 900 * p + 1100 * p * p} r={8 + random(`lr${i}`) * 10} fill={i % 2 ? "#ffb02e" : "#ff4d12"} />;
    })}
    <rect x={0} y={0} width={W} height={H} fill="#ff7a2a" opacity={0.18 + 0.1 * Math.sin(st * 20)} />
    <Houses y={1560} dark={0.82} seed="er" />
    <rect x={0} y={1555} width={W} height={H} fill="#140d0a" />
    <rect x={0} y={0} width={W} height={H} fill="#fff" opacity={interpolate(st, [0, 0.35], [0.85, 0], clamp)} />
  </g>
);

const StreetScene: React.FC<SceneProps> = ({ line, st, t }) => (
  <g>
    <Sky id="st" top="#7c5a45" bottom="#e2b98c" />
    <Vesuvius x={W * 0.62} y={1090} s={0.75} power={0.75} t={st + 3} />
    <Houses y={1300} seed="st" />
    <Street y={1300} />
    <Person x={190} y={1580} s={0.85} color="#5C7F9B" t={t} phase={1} run={false} />
    <Person x={900} y={1600} s={0.85} color="#8E4E8A" t={t} phase={2} run={false} flip />
    <Hero x={W / 2} y={FEET} scale={1.15} pose={line.pose ?? "idle"} t={t} />
  </g>
);

const AshFall: React.FC<SceneProps> = ({ line, st, t }) => (
  <g>
    <Sky id="af" top="#2c2520" bottom="#6f6152" />
    <Vesuvius x={W * 0.3} y={1080} s={0.7} power={0.9} t={st + 5} />
    <Houses y={1300} dark={0.35} seed="af" />
    <Street y={1300} ash={0.4 + st * 0.08} />
    <Hero x={W / 2} y={FEET} scale={1.15} pose={line.pose ?? "scared"} t={t} />
    <Fallout t={t} density={0.8} />
  </g>
);

/** Дом, крыша которого не выдерживает пемзу. */
const Roof: React.FC<SceneProps> = ({ line, lt, st, t }) => {
  const collapsing = line.sfx === "crack";
  const fall = collapsing ? interpolate(lt, [0.4, 1.4], [0, 1], clamp) : 0;
  const pile = 40 + st * 22;
  return (
    <g>
      <Sky id="rf" top="#241e1a" bottom="#5c4f43" />
      <Street y={1500} ash={0.6} />
      <g transform="translate(140 0)">
        <rect x={0} y={900} width={700} height={600} fill="#D98C4F" stroke={INK} strokeWidth={9} />
        <path d="M 330 1500 L 330 1300 Q 400 1220 470 1300 L 470 1500 Z" fill="#2b1e18" stroke={INK} strokeWidth={8} />
        <g transform={`translate(${fall * 40} ${fall * 420}) rotate(${fall * 14} 350 880)`}>
          <path d="M -40 900 L 350 760 L 740 900 Z" fill="#A8402A" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
          <path d={`M 40 880 Q 350 ${760 - pile} 660 880 Z`} fill="#d9d2c2" stroke={INK} strokeWidth={6} />
          {Array.from({ length: 16 }, (_, i) => (
            <circle key={i} cx={90 + random(`pl${i}`) * 520} cy={860 - random(`pp${i}`) * pile * 0.8} r={9 + random(`pr${i}`) * 9} fill="#eee8da" stroke={INK} strokeWidth={3} />
          ))}
        </g>
        {collapsing && lt > 0.3 && (
          <path d="M 120 900 L 180 1010 L 150 1100 M 560 900 L 520 1030 L 590 1120" stroke={INK} strokeWidth={7} fill="none" />
        )}
      </g>
      <Hero x={230} y={1720} scale={0.9} pose={collapsing ? "scared" : "idle"} t={t} flip />
      {!collapsing && (
        <g transform="translate(560 1330)" opacity={interpolate(lt, [0.6, 0.9], [0, 1], clamp)}>
          <line x1={-90} y1={-90} x2={90} y2={90} stroke="#ff3b30" strokeWidth={26} strokeLinecap="round" />
          <line x1={90} y1={-90} x2={-90} y2={90} stroke="#ff3b30" strokeWidth={26} strokeLinecap="round" />
        </g>
      )}
      <Fallout t={t} density={0.9} />
    </g>
  );
};

/** Крупный план: рот закрыт мокрой тканью; на второй фразе — линза со «стеклом». */
const Mouth: React.FC<SceneProps> = ({ line, lt, t }) => {
  const lens = line.inset === "glass" ? interpolate(lt, [0.15, 0.45], [0, 1], clamp) : 0;
  return (
    <g>
      <Sky id="mo" top="#1f1a17" bottom="#4c4239" />
      <Houses y={1250} dark={0.6} seed="mo" />
      <Street y={1250} ash={0.8} />
      <Hero x={W / 2} y={2420} scale={2.2} pose="mouth" t={t} />
      <Fallout t={t} density={1} pumice={false} />
      {lens > 0 && (
        <g transform={`translate(800 560) scale(${lens})`}>
          <circle r={220} fill="#2a2f36" stroke="#f2f2f2" strokeWidth={14} />
          <clipPath id="lensclip"><circle r={212} /></clipPath>
          <g clipPath="url(#lensclip)">
            {Array.from({ length: 14 }, (_, i) => {
              const x = (random(`gx${i}`) - 0.5) * 360;
              const y = (random(`gy${i}`) - 0.5) * 360;
              const s = 30 + random(`gs${i}`) * 50;
              return (
                <path key={i} transform={`translate(${x} ${y}) rotate(${random(`gr${i}`) * 360 + t * 10})`}
                  d={`M 0 ${-s} L ${s * 0.35} ${s * 0.2} L ${-s * 0.1} ${s} L ${-s * 0.4} 0 Z`}
                  fill="#cfe6f2" fillOpacity={0.75} stroke="#ffffff" strokeWidth={4} />
              );
            })}
          </g>
          <rect x={150} y={150} width={150} height={44} rx={22} transform="rotate(45 150 150)" fill="#f2f2f2" stroke={INK} strokeWidth={6} />
        </g>
      )}
    </g>
  );
};

const Crowd: React.FC<SceneProps> = ({ st, t }) => {
  const colors = ["#5C7F9B", "#8E4E8A", "#6E8B4E", "#B5653A", "#4F5F8E", "#9A3E3E"];
  return (
    <g>
      <Sky id="cr" top="#241d19" bottom="#6a5848" />
      <Vesuvius x={140} y={1040} s={0.65} power={1} t={st + 7} />
      <Houses y={1240} dark={0.4} seed="cr" xShift={-st * 160} />
      <Street y={1240} ash={0.5} />
      {Array.from({ length: 7 }, (_, i) => (
        <Person key={i} x={((i * 190 + st * 260) % 1400) - 160} y={1430 + (i % 3) * 40} s={0.7}
          color={colors[i % colors.length]} t={t} phase={i * 1.3} />
      ))}
      <Hero x={W / 2 + Math.sin(st * 1.5) * 30} y={FEET} scale={1.1} pose="run" t={t} />
      {Array.from({ length: 5 }, (_, i) => (
        <Person key={`f${i}`} x={((i * 300 + 100 + st * 420) % 1500) - 200} y={1820} s={0.95}
          color={colors[(i + 3) % colors.length]} t={t} phase={i * 0.9 + 2} />
      ))}
      <Fallout t={t} density={0.6} />
    </g>
  );
};

/** Берег: море уходит, рыбы на мокром песке, лодки не подойти. */
const Sea: React.FC<SceneProps> = ({ line, st, t }) => {
  const recede = interpolate(st, [0, 3.5], [0, 1], clamp);
  const shore = 1250 - recede * 260;
  return (
    <g>
      <Sky id="se" top="#251e1a" bottom="#77685a" />
      <Vesuvius x={170} y={980} s={0.6} power={1} t={st + 9} />
      <rect x={0} y={980} width={W} height={H} fill="#2f5d7c" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M 0 ${1010 + i * 40} Q ${W / 4} ${1000 + i * 40 + Math.sin(t * 2 + i) * 10} ${W / 2} ${1010 + i * 40} T ${W} ${1010 + i * 40}`}
          stroke="#4b7fa3" strokeWidth={5} fill="none" />
      ))}
      {/* мокрый песок, который появляется, когда вода уходит */}
      <path d={`M 0 ${shore} Q ${W / 2} ${shore - 40} ${W} ${shore} L ${W} ${H} L 0 ${H} Z`} fill="#8a7458" />
      <path d={`M 0 1260 Q ${W / 2} 1220 ${W} 1260 L ${W} ${H} L 0 ${H} Z`} fill="#c8ad82" />
      <path d={`M 0 1260 Q ${W / 2} 1220 ${W} 1260`} stroke={INK} strokeWidth={6} fill="none" />
      {recede > 0.3 && Array.from({ length: 5 }, (_, i) => (
        <g key={i} transform={`translate(${160 + i * 180} ${shore + 80 + (i % 2) * 40}) rotate(${Math.sin(t * 9 + i) * 25})`}>
          <ellipse rx={36} ry={14} fill="#9fb3bf" stroke={INK} strokeWidth={4} />
          <path d="M 34 0 L 56 -14 L 56 14 Z" fill="#9fb3bf" stroke={INK} strokeWidth={4} />
        </g>
      ))}
      {line.boats && (
        <>
          <Boat x={330} y={1010} s={0.55} t={t} phase={0} />
          <Boat x={800} y={1030} s={0.45} t={t} phase={2} />
          {Array.from({ length: 40 }, (_, i) => (
            <circle key={i} cx={random(`fp${i}`) * W} cy={1040 + random(`fy${i}`) * 90} r={6 + random(`fr${i}`) * 6} fill="#d9d2c2" stroke={INK} strokeWidth={2} />
          ))}
        </>
      )}
      <Hero x={W / 2} y={FEET} scale={1.1} pose={line.boats ? "scared" : "idle"} t={t} />
      <Fallout t={t} density={0.6} />
    </g>
  );
};

const Run: React.FC<SceneProps> = ({ st, t }) => (
  <g>
    <Sky id="ru" top="#1b1512" bottom="#5a493c" />
    <Vesuvius x={W * 0.75} y={1040} s={0.7} power={1} t={st + 11} />
    <Houses y={1300} dark={0.55} seed="ru" xShift={-st * 900} />
    <Street y={1300} ash={0.9} />
    {Array.from({ length: 6 }, (_, i) => (
      <line key={i} x1={((-st * 1600 + i * 260) % 1300) + 1100} y1={1100 + i * 90} x2={((-st * 1600 + i * 260) % 1300) + 1300} y2={1100 + i * 90}
        stroke="#e8dfd0" strokeWidth={6} strokeLinecap="round" opacity={0.5} />
    ))}
    <Hero x={W / 2} y={FEET} scale={1.25} pose="run" t={t} />
    <Fallout t={t} density={1} />
  </g>
);

/** Финальный выбор А/Б. focus подсвечивает один вариант, final — оба + призыв. */
const Choice: React.FC<SceneProps> = ({ line, st, t }) => {
  const dimA = line.focus === "B" ? 0.55 : 0;
  const dimB = line.focus === "A" ? 0.55 : 0;
  const pulse = 1 + 0.03 * Math.sin(st * 8);
  const box = (x: number, label: string, color: string, focus: boolean) => (
    <g transform={`translate(${x} 420) scale(${focus ? pulse : 1})`}>
      <rect x={-120} y={-80} width={240} height={160} rx={26} fill="#111" stroke={color} strokeWidth={12} />
      <text x={0} y={50} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={140} fill={color}>{label}</text>
    </g>
  );
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#141017" />
      {/* А: подвал */}
      <g>
        <clipPath id="ca"><rect x={20} y={540} width={510} height={840} rx={30} /></clipPath>
        <g clipPath="url(#ca)">
          <rect x={20} y={540} width={510} height={840} fill="#2d2622" />
          {Array.from({ length: 9 }, (_, r) => Array.from({ length: 4 }, (_, c) => (
            <rect key={`${r}-${c}`} x={20 + c * 140 - (r % 2) * 70} y={540 + r * 100} width={136} height={96} fill="#3a312b" stroke="#221c18" strokeWidth={5} />
          )))}
          <path d="M 80 1380 L 80 820 Q 275 620 470 820 L 470 1380 Z" fill="#17120f" stroke={INK} strokeWidth={8} />
          <Hero x={275} y={1330} scale={0.6} pose="scared" t={t} />
          <Amphora x={110} y={1360} s={0.8} />
          <Amphora x={445} y={1360} s={0.75} />
          <rect x={20} y={540} width={510} height={840} fill="#000" opacity={dimA} />
        </g>
        <rect x={20} y={540} width={510} height={840} rx={30} fill="none" stroke="#3E8BFF" strokeWidth={10} />
      </g>
      {/* Б: бежать вдоль моря */}
      <g>
        <clipPath id="cb"><rect x={550} y={540} width={510} height={840} rx={30} /></clipPath>
        <g clipPath="url(#cb)">
          <rect x={550} y={540} width={510} height={840} fill="#3d342d" />
          <rect x={550} y={900} width={510} height={480} fill="#2f5d7c" />
          <path d="M 550 1120 L 1060 1000 L 1060 1380 L 550 1380 Z" fill="#c8ad82" />
          <Vesuvius x={640} y={900} s={0.35} power={1} t={st + 13} />
          <Hero x={800} y={1300} scale={0.5} pose="run" t={t} />
          <Fallout t={t} density={0.3} pumice={false} />
          <rect x={550} y={540} width={510} height={840} fill="#000" opacity={dimB} />
        </g>
        <rect x={550} y={540} width={510} height={840} rx={30} fill="none" stroke="#FF9F1C" strokeWidth={10} />
      </g>
      {box(275, "А", "#3E8BFF", line.focus === "A" || !!line.final)}
      {box(805, "Б", "#FF9F1C", line.focus === "B" || !!line.final)}
      {line.final && (
        <g transform={`translate(${W / 2} 1760) scale(${interpolate(st, [0, 0.25], [0.6, 1], clamp)})`}>
          <rect x={-420} y={-70} width={840} height={140} rx={70} fill="#FFD21F" stroke={INK} strokeWidth={8} />
          <text x={0} y={22} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={64} fill="#111">ПИШИ В КОММЕНТАХ</text>
        </g>
      )}
    </g>
  );
};

export const POMPEII_SCENES: Record<string, React.FC<SceneProps>> = {
  eruption: Eruption,
  street: StreetScene,
  ashfall: AshFall,
  roof: Roof,
  mouth: Mouth,
  crowd: Crowd,
  sea: Sea,
  run: Run,
  choice: Choice,
};

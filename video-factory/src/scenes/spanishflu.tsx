import React from "react";
import { interpolate, interpolateColors, random } from "remotion";
import { Hero } from "../art/Hero";
import { INK, Sky } from "../art/World";
import { H, SceneProps, W } from "../types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FEET = 1640;
const SKIN = "#E9C4A0";
const HELIO = "#8C83C4"; // гелиотропный цианоз
const BRICK = "#8E4433";

/* ------------------------------------------------------------ персонажи 1918 ---- */

/** Горожанин 1918 года: пальто, кепка/шляпа, иногда марлевая маска. */
const Citizen: React.FC<{ x: number; y: number; s: number; coat: string; t: number; phase: number; hat?: "cap" | "bowler"; mask?: boolean; walk?: boolean; skin?: string; grey?: number; flip?: boolean }> = ({ x, y, s, coat, t, phase, hat = "cap", mask, walk, skin = SKIN, grey = 0, flip }) => {
  const sw = walk ? Math.sin(t * 7 + phase) : 0;
  return (
    <g transform={`translate(${x} ${y - (walk ? Math.abs(sw) * 6 : 0)}) scale(${flip ? -s : s} ${s})`} style={grey ? { filter: `grayscale(${grey}) brightness(${1 - grey * 0.35})` } : undefined} opacity={1 - grey * 0.45}>
      <ellipse cx={0} cy={0} rx={75} ry={12} fill="rgba(0,0,0,0.2)" />
      {[-1, 1].map((d) => (
        <g key={d} transform={`rotate(${d * sw * 18} 0 -170)`}>
          <rect x={-16 + d * 20} y={-175} width={32} height={165} rx={10} fill="#3a3530" stroke={INK} strokeWidth={6} />
          <ellipse cx={d * 20 + 10} cy={-8} rx={28} ry={12} fill="#1d1a17" stroke={INK} strokeWidth={5} />
        </g>
      ))}
      <path d="M -70 -360 Q -82 -250 -78 -150 L 78 -150 Q 82 -250 70 -360 Q 0 -385 -70 -360 Z" fill={coat} stroke={INK} strokeWidth={7} />
      <path d="M 0 -370 L -24 -300 L 0 -230 L 24 -300 Z" fill="#efe9dc" stroke={INK} strokeWidth={5} />
      <line x1={0} y1={-230} x2={0} y2={-160} stroke={INK} strokeWidth={5} />
      {[-1, 1].map((d) => (
        <path key={d} d={`M ${d * 66} -345 Q ${d * 95} -270 ${d * 80} -190`} stroke={INK} strokeWidth={40} fill="none" strokeLinecap="round" />
      ))}
      {[-1, 1].map((d) => (
        <path key={`i${d}`} d={`M ${d * 66} -345 Q ${d * 95} -270 ${d * 80} -190`} stroke={coat} strokeWidth={28} fill="none" strokeLinecap="round" />
      ))}
      <circle cx={0} cy={-430} r={66} fill={skin} stroke={INK} strokeWidth={7} />
      <circle cx={-22} cy={-435} r={7} fill={INK} />
      <circle cx={22} cy={-435} r={7} fill={INK} />
      {mask ? (
        <g>
          <path d="M -50 -415 Q 0 -425 50 -415 L 46 -375 Q 0 -360 -46 -375 Z" fill="#f4f1ea" stroke={INK} strokeWidth={5} />
          <line x1={-50} y1={-412} x2={-66} y2={-440} stroke={INK} strokeWidth={3} />
          <line x1={50} y1={-412} x2={66} y2={-440} stroke={INK} strokeWidth={3} />
        </g>
      ) : (
        <path d="M -24 -398 Q 0 -408 24 -398" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
      )}
      {hat === "cap" ? (
        <path d="M -70 -455 Q -60 -510 0 -508 Q 62 -506 70 -460 L 100 -452 Q 60 -440 -70 -455 Z" fill="#4a4540" stroke={INK} strokeWidth={6} />
      ) : (
        <g>
          <path d="M -50 -470 Q -50 -540 0 -540 Q 50 -540 50 -470 Z" fill="#26221f" stroke={INK} strokeWidth={6} />
          <ellipse cx={0} cy={-468} rx={84} ry={14} fill="#26221f" stroke={INK} strokeWidth={6} />
        </g>
      )}
    </g>
  );
};

const RowHouses: React.FC<{ y: number; xShift?: number; dark?: number }> = ({ y, xShift = 0, dark = 0 }) => {
  const out = [];
  for (let i = 0; i < 8; i++) {
    const x = -150 + i * 230 + (xShift % 230);
    const h = 560 + (i % 3) * 30;
    out.push(
      <g key={i}>
        <rect x={x} y={y - h} width={230} height={h} fill={i % 2 ? BRICK : "#7d3a2c"} stroke={INK} strokeWidth={6} />
        <rect x={x - 6} y={y - h - 26} width={242} height={30} fill="#d9d1c0" stroke={INK} strokeWidth={5} />
        {[0, 1].map((r) => [0, 1].map((c) => (
          <g key={`${r}${c}`}>
            <rect x={x + 30 + c * 100} y={y - h + 50 + r * 170} width={70} height={110} fill={random(`win${i}${r}${c}`) > 0.6 ? "#f2c96b" : "#2c3a44"} stroke={INK} strokeWidth={5} />
            <rect x={x + 24 + c * 100} y={y - h + 158 + r * 170} width={82} height={12} fill="#efe9dc" stroke={INK} strokeWidth={4} />
          </g>
        )))}
        <rect x={x + 80} y={y - 180} width={70} height={150} fill="#3b2a22" stroke={INK} strokeWidth={5} />
        <rect x={x + 60} y={y - 30} width={110} height={30} fill="#cfc7b6" stroke={INK} strokeWidth={4} />
      </g>,
    );
  }
  return <g style={dark ? { filter: `brightness(${1 - dark})` } : undefined}>{out}</g>;
};

const Sidewalk: React.FC<{ y: number }> = ({ y }) => (
  <g>
    <rect x={0} y={y} width={W} height={120} fill="#a49c8e" />
    {Array.from({ length: 8 }, (_, i) => <line key={i} x1={i * 150} y1={y} x2={i * 150 - 30} y2={y + 120} stroke="#8a8274" strokeWidth={4} />)}
    <rect x={0} y={y + 120} width={W} height={H - y - 120} fill="#5d5a55" />
    <line x1={0} y1={y + 250} x2={W} y2={y + 250} stroke="#8d8a82" strokeWidth={8} />
    <line x1={0} y1={y + 300} x2={W} y2={y + 300} stroke="#8d8a82" strokeWidth={8} />
  </g>
);

const Lamp: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g>
    <rect x={x - 8} y={y - 520} width={16} height={520} fill="#1e2a26" stroke={INK} strokeWidth={4} />
    <path d={`M ${x - 34} ${y - 520} L ${x + 34} ${y - 520} L ${x + 22} ${y - 600} L ${x - 22} ${y - 600} Z`} fill="#f6d98a" stroke={INK} strokeWidth={5} />
    <circle cx={x} cy={y - 560} r={90} fill="#ffd77a" opacity={0.18 + 0.04 * Math.sin(t * 13)} />
  </g>
);

/* ------------------------------------------------------------------- сцены ---- */

/** Хук: лицо соседа на глазах становится лиловым. */
const BlueFace: React.FC<SceneProps> = ({ lt, t }) => {
  const k = interpolate(lt, [0.2, 1.8], [0, 1], clamp);
  const skin = interpolateColors(k, [0, 1], [SKIN, HELIO]);
  const lips = interpolateColors(k, [0, 1], ["#b0605a", "#3b2f7a"]);
  const coughK = interpolate(lt, [0, 0.12, 0.5], [0, 1, 0], clamp);
  const push = 1 + lt * 0.03;
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#1a1512" />
      {Array.from({ length: 14 }, (_, r) => Array.from({ length: 6 }, (_, c) => (
        <rect key={`${r}${c}`} x={c * 200 - (r % 2) * 100} y={r * 140} width={196} height={136} fill="#3a2620" stroke="#22160f" strokeWidth={6} />
      )))}
      <rect x={0} y={0} width={W} height={H} fill="#0e0a08" opacity={0.45} />
      <circle cx={W / 2} cy={700} r={700} fill="#ffcf7a" opacity={0.07 + 0.02 * Math.sin(t * 17)} />
      <g transform={`translate(${W / 2} 1000) scale(${push}) translate(0 ${coughK * 12})`}>
        {/* плечи, пальто */}
        <path d="M -460 920 Q -440 520 -170 450 L 170 450 Q 440 520 460 920 Z" fill="#4b4f45" stroke={INK} strokeWidth={10} />
        <path d="M -120 450 L 0 620 L 120 450 Z" fill="#efe9dc" stroke={INK} strokeWidth={8} />
        <rect x={-110} y={330} width={220} height={150} fill={skin} stroke={INK} strokeWidth={10} />
        {/* голова */}
        <ellipse cx={0} cy={0} rx={330} ry={380} fill={skin} stroke={INK} strokeWidth={12} />
        <ellipse cx={-335} cy={40} rx={50} ry={80} fill={skin} stroke={INK} strokeWidth={10} />
        <ellipse cx={335} cy={40} rx={50} ry={80} fill={skin} stroke={INK} strokeWidth={10} />
        {/* кепка */}
        <path d="M -345 -150 Q -330 -420 0 -420 Q 330 -420 345 -150 Q 0 -230 -345 -150 Z" fill="#4a4540" stroke={INK} strokeWidth={12} />
        <path d="M -345 -150 Q 0 -230 345 -150 Q 400 -120 420 -95 Q 0 -170 -345 -150 Z" fill="#3a3632" stroke={INK} strokeWidth={10} />
        {/* глаза: красные прожилки, тени */}
        {[-125, 125].map((ex) => (
          <g key={ex}>
            <ellipse cx={ex} cy={-10} rx={92} ry={70} fill="#3b2f4f" opacity={0.25 + k * 0.35} />
            <ellipse cx={ex} cy={-10} rx={70} ry={52} fill="#fff4f0" stroke={INK} strokeWidth={9} />
            <path d={`M ${ex - 60} ${-10} L ${ex - 30} ${-4} M ${ex + 58} ${-18} L ${ex + 28} ${-10}`} stroke="#d23b3b" strokeWidth={4} opacity={k} />
            <circle cx={ex + 6} cy={-6} r={18} fill={INK} />
            <circle cx={ex + 12} cy={-12} r={6} fill="#fff" />
            <path d={`M ${ex - 70} ${-95} Q ${ex} ${-120 + k * 20} ${ex + 70} ${-90}`} stroke={INK} strokeWidth={12} fill="none" strokeLinecap="round" />
          </g>
        ))}
        {/* нос, усы, рот */}
        <path d="M 0 30 Q -40 120 -10 150 Q 20 160 30 140" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d="M -150 205 Q -75 165 0 200 Q 75 165 150 205 Q 90 240 0 222 Q -90 240 -150 205 Z" fill="#5a3a26" stroke={INK} strokeWidth={8} />
        <ellipse cx={0} cy={265 + coughK * 10} rx={70 + coughK * 25} ry={30 + coughK * 40} fill={lips} stroke={INK} strokeWidth={9} />
        {/* испарина */}
        {[[-230, -120], [250, -60], [190, 120]].map(([dx, dy], i) => (
          <path key={i} d={`M ${dx} ${dy} q 14 26 0 36 q -14 -10 0 -36 z`} fill="#bfe3ff" stroke={INK} strokeWidth={4} opacity={0.4 + k * 0.6}
            transform={`translate(0 ${((lt * 40 + i * 13) % 50)})`} />
        ))}
        {/* капли кашля */}
        {coughK > 0.02 && Array.from({ length: 22 }, (_, i) => {
          const a = (random(`ca${i}`) - 0.5) * 1.6 + Math.PI / 2;
          const d = 60 + lt * 900 * (0.5 + random(`cd${i}`));
          return <circle key={i} cx={Math.cos(a) * d * 0.9} cy={280 + Math.sin(a) * d * 0.4} r={4 + random(`cr${i}`) * 7} fill="#e8f2f6" opacity={coughK} />;
        })}
      </g>
      <rect x={0} y={0} width={W} height={H} fill="#5b3fa8" opacity={k * 0.12} />
    </g>
  );
};

/** Филадельфия, 1918: кирпичные дома, фонари, трамвай, горожане. */
const Philly: React.FC<SceneProps> = ({ line, st, t }) => {
  const tram = -700 + st * 260;
  return (
    <g>
      <Sky id="ph" top="#7b8388" bottom="#d3c8b2" />
      <RowHouses y={1360} />
      <Sidewalk y={1360} />
      <g transform={`translate(${tram} 1500)`}>
        <rect x={0} y={-330} width={620} height={300} rx={26} fill="#2f5d4a" stroke={INK} strokeWidth={8} />
        <rect x={0} y={-120} width={620} height={40} fill="#e3c35c" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 5 }, (_, i) => (
          <rect key={i} x={30 + i * 116} y={-300} width={90} height={110} fill="#c9d6d0" stroke={INK} strokeWidth={6} />
        ))}
        <line x1={310} y1={-330} x2={260} y2={-470} stroke={INK} strokeWidth={6} />
        <circle cx={130} cy={-20} r={34} fill="#222" stroke={INK} strokeWidth={6} />
        <circle cx={490} cy={-20} r={34} fill="#222" stroke={INK} strokeWidth={6} />
      </g>
      <line x1={0} y1={1040} x2={W} y2={1040} stroke={INK} strokeWidth={4} />
      <Lamp x={120} y={1470} t={t} />
      <Lamp x={960} y={1470} t={t} />
      <Citizen x={210} y={1700} s={0.75} coat="#5a5248" t={t} phase={0} hat="bowler" walk flip={false} />
      <Citizen x={880} y={1690} s={0.72} coat="#46505a" t={t} phase={2} mask />
      <Hero x={W / 2} y={1760} scale={1.0} pose={line.pose ?? "idle"} t={t} />
    </g>
  );
};

/** Газеты летят в кадр: «ИСПАНКА» и знак вопроса. */
const Papers: React.FC<SceneProps> = ({ lt, st, t }) => {
  const q = interpolate(lt, [0.9, 1.2], [0, 1], clamp);
  const heads = ["ИСПАНКА", "ЭПИДЕМИЯ", "ГРИПП", "ИСПАНКА"];
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#1f1b17" />
      {heads.map((h, i) => {
        const k = interpolate(st, [i * 0.25, i * 0.25 + 0.5], [0, 1], clamp);
        const x = [300, 760, 260, 560][i];
        const y = [520, 760, 1080, 900][i];
        const r = [-14, 10, 6, -4][i] + Math.sin(t + i) * 2;
        const s = (i === 3 ? 1.25 : 0.85) * (0.4 + 0.6 * k);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={k}>
            <rect x={-300} y={-380} width={600} height={760} fill="#ece4d0" stroke={INK} strokeWidth={8} />
            <text x={0} y={-290} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={34} fill="#3a342b">PHILADELPHIA · 1918</text>
            <line x1={-260} y1={-260} x2={260} y2={-260} stroke={INK} strokeWidth={5} />
            <text x={0} y={-170} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={96} fill="#141210">{h}</text>
            {Array.from({ length: 9 }, (_, l) => (
              <rect key={l} x={-260} y={-110 + l * 52} width={l % 3 === 2 ? 300 : 520} height={18} fill="#b9b09b" />
            ))}
          </g>
        );
      })}
      <g transform={`translate(${W / 2} 820) scale(${q * (1 + 0.04 * Math.sin(t * 9))})`}>
        <circle r={210} fill="#FF3B30" stroke={INK} strokeWidth={10} />
        <text x={0} y={105} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={320} fill="#fff">?</text>
      </g>
    </g>
  );
};

/** Убивает молодых: молодые гаснут, старики остаются. */
const Young: React.FC<SceneProps> = ({ st, t }) => {
  const people = [
    { x: 120, coat: "#6b6158", old: true },
    { x: 300, coat: "#5a6b7a", old: false },
    { x: 780, coat: "#7a5a5a", old: false },
    { x: 960, coat: "#5b5148", old: true },
  ];
  return (
    <g>
      <Sky id="yo" top="#2b2a2c" bottom="#6d655a" />
      <rect x={0} y={1500} width={W} height={H} fill="#3d3934" />
      {people.map((p, i) => {
        const g = p.old ? 0 : interpolate(st, [0.8 + i * 0.25, 1.6 + i * 0.25], [0, 1], clamp);
        return (
          <g key={i}>
            <Citizen x={p.x} y={1560} s={0.62} coat={p.coat} t={t} phase={i} hat={p.old ? "bowler" : "cap"} grey={g} />
            {p.old && <path d={`M ${p.x - 40} 1180 q 40 -30 80 0`} stroke="#ddd" strokeWidth={10} fill="none" />}
          </g>
        );
      })}
      <g transform={`translate(${W / 2} 560)`} opacity={interpolate(st, [1.4, 1.8], [0, 1], clamp)}>
        <rect x={-230} y={-80} width={460} height={140} rx={24} fill="#FF3B30" stroke={INK} strokeWidth={8} />
        <text x={0} y={30} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={84} fill="#fff">20–40 ЛЕТ</text>
      </g>
      <circle cx={W / 2} cy={1350} r={330} fill="#FFD21F" opacity={0.12 + 0.05 * Math.sin(t * 5)} />
      <Hero x={W / 2} y={1700} scale={1.05} pose="scared" t={t} />
    </g>
  );
};

/** Парад: толпа, флажки, барабаны. */
const Parade: React.FC<SceneProps> = ({ line, st, t }) => {
  const rows = 6;
  return (
    <g>
      <Sky id="pa" top="#8b9399" bottom="#e2d6bf" />
      <RowHouses y={1050} />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M ${i * 120 - 20} 560 Q ${i * 120 + 40} 600 ${i * 120 + 100} 560`} stroke={i % 2 ? "#c0392b" : "#f2efe6"} strokeWidth={22} fill="none" />
      ))}
      <rect x={0} y={1050} width={W} height={H} fill="#6d675f" />
      {Array.from({ length: rows }, (_, r) => Array.from({ length: 9 + r }, (_, c) => {
        const s = 0.32 + r * 0.09;
        const x = ((c * (W / (8 + r)) + (r % 2) * 50 + st * (r % 2 ? 18 : -18)) % (W + 120)) - 40;
        const y = 1150 + r * 120;
        return <Citizen key={`${r}-${c}`} x={x} y={y} s={s} coat={["#5a5248", "#46505a", "#6b4a3c", "#4b5a48"][(r + c) % 4]} t={t} phase={r + c} hat={(r + c) % 3 ? "cap" : "bowler"} />;
      }))}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={`f${i}`} transform={`translate(${80 + i * 185} ${1080 + (i % 2) * 70}) rotate(${Math.sin(t * 3 + i) * 6})`}>
          <line x1={0} y1={0} x2={0} y2={-260} stroke={INK} strokeWidth={8} />
          <rect x={0} y={-260} width={120} height={80} fill={i % 2 ? "#c0392b" : "#2c4a7a"} stroke={INK} strokeWidth={6} />
          <line x1={0} y1={-232} x2={120} y2={-232} stroke="#f2efe6" strokeWidth={8} />
        </g>
      ))}
      {line.sfx === "drums" && (
        <g transform={`translate(${W / 2} 1780) scale(${1 + 0.05 * Math.max(0, Math.sin(t * 12.6))})`}>
          <ellipse cx={0} cy={-110} rx={170} ry={46} fill="#f2efe6" stroke={INK} strokeWidth={8} />
          <path d="M -170 -110 L -170 40 Q 0 90 170 40 L 170 -110" fill="#c0392b" stroke={INK} strokeWidth={8} />
          <path d="M -170 -60 L -60 30 L 60 -60 L 170 30" stroke="#f2d16b" strokeWidth={8} fill="none" />
        </g>
      )}
      <rect x={0} y={0} width={W} height={H} fill="#000" opacity={0.08} />
    </g>
  );
};

/** Больничная палата: койки до горизонта. */
const Ward: React.FC<SceneProps> = ({ st, t }) => (
  <g>
    <rect x={0} y={0} width={W} height={H} fill="#cfd5cf" />
    <path d={`M 0 0 L ${W} 0 L 640 760 L 440 760 Z`} fill="#bfc6bf" />
    <path d={`M 0 ${H} L ${W} ${H} L 640 760 L 440 760 Z`} fill="#9a958a" />
    {Array.from({ length: 7 }, (_, i) => {
      const k = Math.pow(0.72, i);
      return [-1, 1].map((d) => {
        const x = 540 + d * (100 + 440 * k);
        const y = 780 + 1000 * k;
        return (
          <g key={`${i}${d}`} transform={`translate(${x} ${y}) scale(${k * d} ${k})`}>
            <rect x={-260} y={-120} width={420} height={90} fill="#f4f2ec" stroke={INK} strokeWidth={8} />
            <ellipse cx={-210} cy={-140} rx={50} ry={34} fill="#fff" stroke={INK} strokeWidth={6} />
            <circle cx={-200} cy={-170} r={38} fill={i % 2 ? HELIO : SKIN} stroke={INK} strokeWidth={6} />
            <rect x={-150} y={-160} width={300} height={60} rx={20} fill="#9eb3c2" stroke={INK} strokeWidth={6} />
            <line x1={-250} y1={-30} x2={-250} y2={60} stroke={INK} strokeWidth={8} />
            <line x1={150} y1={-30} x2={150} y2={60} stroke={INK} strokeWidth={8} />
          </g>
        );
      });
    })}
    <g transform={`translate(${W / 2} 470) rotate(${-4 + Math.sin(st * 2) * 1})`} opacity={interpolate(st, [0.6, 0.9], [0, 1], clamp)}>
      <rect x={-300} y={-80} width={600} height={150} fill="#fff" stroke="#FF3B30" strokeWidth={12} />
      <text x={0} y={30} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={92} fill="#FF3B30">МЕСТ НЕТ</text>
    </g>
    <Citizen x={880} y={1800} s={0.8} coat="#f4f2ec" t={t} phase={1} mask hat="cap" />
  </g>
);

/** Ночь, жар: герой в кровати. */
const Fever: React.FC<SceneProps> = ({ lt, t }) => {
  const red = interpolate(lt, [0, 1.5], [0, 1], clamp);
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#1b2230" />
      <rect x={640} y={260} width={320} height={420} fill="#2f4766" stroke={INK} strokeWidth={10} />
      <circle cx={860} cy={360} r={50} fill="#f2ecd0" />
      <line x1={800} y1={260} x2={800} y2={680} stroke={INK} strokeWidth={8} />
      <rect x={0} y={1300} width={W} height={H} fill="#2a2420" />
      {/* кровать: подушка слева, герой лежит головой к подушке, одеяло до плеч */}
      <rect x={60} y={1290} width={980} height={70} fill="#5a3a26" stroke={INK} strokeWidth={8} />
      <rect x={60} y={1050} width={40} height={420} fill="#5a3a26" stroke={INK} strokeWidth={8} />
      <ellipse cx={250} cy={1200} rx={170} ry={80} fill="#efe9dc" stroke={INK} strokeWidth={8} />
      <g transform="translate(840 1170) rotate(-90) scale(0.95)">
        <Hero x={0} y={0} scale={1} pose="scared" t={t} skin={interpolateColors(red, [0, 1], [SKIN, "#F2A08A"])} />
      </g>
      <path d="M 410 1120 Q 420 1080 470 1075 L 1030 1075 L 1040 1300 L 400 1300 Z" fill="#7d4b6a" stroke={INK} strokeWidth={10} />
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x={440 + i * 120} y={1095} width={80} height={190} fill={i % 2 ? "#8d5a7a" : "#6e3f5d"} />
      ))}
      {[[250, 990], [330, 1010], [190, 1030]].map(([x, y], i) => (
        <path key={i} d={`M ${x} ${y} q 12 22 0 30 q -12 -8 0 -30 z`} fill="#bfe3ff" stroke={INK} strokeWidth={4}
          transform={`translate(0 ${(lt * 30 + i * 11) % 40})`} opacity={red} />
      ))}
      <rect x={0} y={0} width={W} height={H} fill="#ff4a2a" opacity={red * 0.12 * (1 + 0.3 * Math.sin(t * 6))} />
    </g>
  );
};

/** Ладонь с горстью аспирина; на «отравлении» — штамп ЯД. */
const Pills: React.FC<SceneProps> = ({ line, lt, st, t }) => {
  const stamp = line.poison ? interpolate(lt, [0.8, 1.0], [2.5, 1], clamp) : 0;
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#e7e0cf" />
      <rect x={0} y={1350} width={W} height={H} fill="#b59b78" />
      <g transform="translate(540 1050)">
        <path d="M -330 120 Q -360 -40 -250 -90 L 250 -90 Q 360 -40 330 120 Q 200 300 0 300 Q -200 300 -330 120 Z" fill={SKIN} stroke={INK} strokeWidth={10} />
        {[-210, -80, 50, 180].map((fx, i) => (
          <path key={i} d={`M ${fx} -90 Q ${fx - 10} -300 ${fx + 40} -310 Q ${fx + 90} -300 ${fx + 80} -90`} fill={SKIN} stroke={INK} strokeWidth={9} />
        ))}
        <path d="M 330 120 Q 470 40 520 -120 Q 540 -170 490 -170 Q 440 -160 400 -60 L 300 0" fill={SKIN} stroke={INK} strokeWidth={9} />
        {Array.from({ length: 34 }, (_, i) => {
          const x = (random(`px${i}`) - 0.5) * 520;
          const y = -60 - random(`py${i}`) * 200 + Math.max(0, i - 24) * 0;
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${random(`pr${i}`) * 180})`}>
              <ellipse rx={40} ry={26} fill={line.poison ? interpolateColors(lt, [0.6, 1.2], ["#ffffff", "#ffb3a8"]) : "#ffffff"} stroke={INK} strokeWidth={5} />
              <line x1={-28} y1={0} x2={28} y2={0} stroke="#bbb" strokeWidth={4} />
            </g>
          );
        })}
      </g>
      {Array.from({ length: 10 }, (_, i) => {
        const p = (st * 0.8 + random(`fall${i}`)) % 1;
        return <ellipse key={i} cx={120 + random(`fx${i}`) * 840} cy={-60 + p * 1500} rx={36} ry={22} fill="#fff" stroke={INK} strokeWidth={5} transform={`rotate(${t * 90 + i * 30} ${120 + random(`fx${i}`) * 840} ${-60 + p * 1500})`} />;
      })}
      {stamp > 0 && (
        <g transform={`translate(560 640) rotate(-14) scale(${stamp})`}>
          <rect x={-260} y={-120} width={520} height={240} rx={30} fill="none" stroke="#d62828" strokeWidth={18} />
          <text x={0} y={60} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={170} fill="#d62828">ЯД</text>
        </g>
      )}
    </g>
  );
};

/** Госпиталь под открытым небом: ветер, койки на траве. */
const OpenAir: React.FC<SceneProps> = ({ st, t }) => (
  <g>
    <Sky id="oa" top="#8fb4cf" bottom="#e6eef0" />
    {[[180, 520], [880, 480], [560, 400]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x + Math.sin(t * 0.3 + i) * 20} ${y})`}>
        <ellipse rx={130} ry={50} fill="#fff" />
        <ellipse cx={80} cy={-20} rx={90} ry={50} fill="#fff" />
      </g>
    ))}
    <rect x={0} y={1000} width={W} height={H} fill="#7fa35a" />
    <path d="M 60 1000 L 540 700 L 1020 1000 Z" fill="#f1ede2" stroke={INK} strokeWidth={8} />
    {Array.from({ length: 3 }, (_, r) => Array.from({ length: 2 }, (_, c) => {
      const x = 260 + c * 560 - (r === 2 ? 0 : 0);
      const y = 1180 + r * 230;
      return (
        <g key={`${r}${c}`} transform={`translate(${x} ${y}) scale(${0.75 + r * 0.12})`}>
          <rect x={-200} y={-70} width={400} height={80} fill="#fff" stroke={INK} strokeWidth={7} />
          <circle cx={-150} cy={-100} r={34} fill={SKIN} stroke={INK} strokeWidth={6} />
          <path d={`M -110 -110 Q 0 ${-130 + Math.sin(t * 4 + r + c) * 12} 190 -100 L 190 -60 L -110 -60 Z`} fill="#c9a86a" stroke={INK} strokeWidth={6} />
          <line x1={-190} y1={10} x2={-190} y2={70} stroke={INK} strokeWidth={7} />
          <line x1={190} y1={10} x2={190} y2={70} stroke={INK} strokeWidth={7} />
        </g>
      );
    }))}
    {Array.from({ length: 7 }, (_, i) => {
      const x = ((st * 700 + i * 220) % 1400) - 200;
      return <path key={i} d={`M ${x} ${700 + i * 90} q 60 -20 120 0 t 120 0`} stroke="#ffffff" strokeWidth={7} fill="none" opacity={0.7} strokeLinecap="round" />;
    })}
  </g>
);

/** Крупно: у героя синеют губы. */
const BlueLips: React.FC<SceneProps> = ({ lt, t }) => {
  const k = interpolate(lt, [0.6, 1.6], [0, 1], clamp);
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#141821" />
      <circle cx={W / 2} cy={1000} r={600} fill="#3b4a6a" opacity={0.35} />
      <Hero x={W / 2} y={2480} scale={2.3} pose="scared" t={t} skin={interpolateColors(k, [0, 1], ["#F2B9A0", "#B9B0D8"])} blueLips={k > 0.3} />
      <rect x={0} y={0} width={W} height={H} fill="#4a2fa0" opacity={k * 0.12} />
    </g>
  );
};

/** Выбор: А — больница битком, Б — последний поезд битком. */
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
      <clipPath id="fa"><rect x={20} y={540} width={510} height={840} rx={30} /></clipPath>
      <g clipPath="url(#fa)">
        <rect x={20} y={540} width={510} height={840} fill="#cfd5cf" />
        {Array.from({ length: 5 }, (_, r) => Array.from({ length: 3 }, (_, c) => (
          <g key={`${r}${c}`} transform={`translate(${70 + c * 170} ${680 + r * 150})`}>
            <rect x={0} y={0} width={140} height={44} fill="#fff" stroke={INK} strokeWidth={5} />
            <circle cx={20} cy={-8} r={20} fill={(r + c) % 3 ? HELIO : SKIN} stroke={INK} strokeWidth={4} />
          </g>
        )))}
        <rect x={20} y={540} width={510} height={840} fill="#000" opacity={dimA} />
      </g>
      <rect x={20} y={540} width={510} height={840} rx={30} fill="none" stroke="#3E8BFF" strokeWidth={10} />
      <clipPath id="fb"><rect x={550} y={540} width={510} height={840} rx={30} /></clipPath>
      <g clipPath="url(#fb)">
        <rect x={550} y={540} width={510} height={840} fill="#4a4f63" />
        <rect x={550} y={540} width={510} height={260} fill="#6c6f86" />
        <g transform={`translate(0 ${Math.sin(t * 20) * 2})`}>
          <rect x={570} y={820} width={470} height={330} rx={18} fill="#6b2f26" stroke={INK} strokeWidth={8} />
          <rect x={570} y={800} width={470} height={34} rx={12} fill="#3a1a15" stroke={INK} strokeWidth={6} />
          {Array.from({ length: 3 }, (_, i) => (
            <g key={i}>
              <rect x={592 + i * 150} y={860} width={124} height={120} fill="#f2c96b" stroke={INK} strokeWidth={6} />
              {[0, 1, 2].map((h) => (
                <circle key={h} cx={616 + i * 150 + h * 38} cy={950 - (h % 2) * 18} r={22} fill={(i + h) % 3 ? SKIN : "#d4b090"} stroke={INK} strokeWidth={4} />
              ))}
            </g>
          ))}
          <circle cx={650} cy={1160} r={36} fill="#222" stroke={INK} strokeWidth={6} />
          <circle cx={960} cy={1160} r={36} fill="#222" stroke={INK} strokeWidth={6} />
        </g>
        {Array.from({ length: 5 }, (_, i) => {
          const k = ((st * 0.5 + i * 0.2) % 1);
          return <circle key={i} cx={1000 + k * 60} cy={760 - k * 220} r={40 + k * 70} fill="#e8e8e8" opacity={0.7 * (1 - k)} />;
        })}
        <rect x={550} y={1190} width={510} height={190} fill="#8a8478" />
        {Array.from({ length: 7 }, (_, i) => (
          <Citizen key={i} x={590 + i * 72} y={1420 - (i % 2) * 20} s={0.42} coat={["#5a5248", "#46505a", "#6b4a3c"][i % 3]} t={t} phase={i} hat={i % 2 ? "cap" : "bowler"} />
        ))}
        <rect x={550} y={540} width={510} height={840} fill="#000" opacity={dimB} />
      </g>
      <rect x={550} y={540} width={510} height={840} rx={30} fill="none" stroke="#FF9F1C" strokeWidth={10} />
      {box(275, "А", "#3E8BFF", line.focus === "A" || !!line.final)}
      {box(805, "Б", "#FF9F1C", line.focus === "B" || !!line.final)}
      {line.final && (
        <g transform={`translate(${W / 2} 1780) scale(${interpolate(st, [0, 0.25], [0.6, 1], clamp)})`}>
          <rect x={-420} y={-70} width={840} height={140} rx={70} fill="#FFD21F" stroke={INK} strokeWidth={8} />
          <text x={0} y={22} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={64} fill="#111">ПИШИ В КОММЕНТАХ</text>
        </g>
      )}
    </g>
  );
};

export const FLU_SCENES: Record<string, React.FC<SceneProps>> = {
  blueface: BlueFace,
  philly: Philly,
  papers: Papers,
  young: Young,
  parade: Parade,
  ward: Ward,
  fever: Fever,
  pills: Pills,
  openair: OpenAir,
  bluelips: BlueLips,
  choice: Choice,
};

import React from "react";

export type FigPose = "stand" | "sit" | "point" | "arms" | "phone" | "reach";
export type Mood = "neutral" | "sad" | "angry" | "smirk" | "happy" | "worried";

export type FigProps = {
  x: number;
  y: number; // стоя — уровень пола; сидя — уровень сиденья
  s?: number;
  dir?: 1 | -1; // куда смотрит: 1 — вправо
  pose?: FigPose;
  mood?: Mood;
  woman?: boolean;
  walk?: number; // 0..1 — сила шага (во время перехода)
  eyeRoll?: number; // 0..1
  t: number;
};

const EDGE = "#8f929d";
const LIMB = "#e4e5ea";
const HAIR = "#30323b";

/** Свой минималистичный персонаж: гладкая капсула, мягкая полутень, без шарниров. */
export const Figure: React.FC<FigProps> = ({ x, y, s = 1, dir = 1, pose = "stand", mood = "neutral", woman, walk = 0, eyeRoll = 0, t }) => {
  const seated = pose === "sit" || (pose === "phone");
  const breathe = Math.sin(t * 2.2) * 2.5;
  const sw = Math.sin(t * 9) * walk;

  const limb = (d: string, key: string, w = 22) => (
    <g key={key}>
      <path d={d} stroke={EDGE} strokeWidth={w + 6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={LIMB} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

  // ---- ноги
  const legs = seated
    ? [
        limb(`M -14 0 L ${dir * 120 - 14} 6 L ${dir * 128 - 14} 186`, "l1", woman ? 17 : 22),
        limb(`M 14 0 L ${dir * 120 + 14} 4 L ${dir * 132 + 14} 186`, "l2", woman ? 17 : 22),
      ]
    : [
        limb(`M -16 -250 L ${-20 + sw * 40} -12`, "l1", woman ? 17 : 22),
        limb(`M 16 -250 L ${20 - sw * 40} -12`, "l2", woman ? 17 : 22),
      ];
  const feet = seated
    ? [<ellipse key="f1" cx={dir * 140 - 14} cy={190} rx={30} ry={11} fill={LIMB} stroke={EDGE} strokeWidth={4} />,
       <ellipse key="f2" cx={dir * 146 + 14} cy={190} rx={30} ry={11} fill={LIMB} stroke={EDGE} strokeWidth={4} />]
    : [<ellipse key="f1" cx={-20 + sw * 40 + dir * 10} cy={-6} rx={30} ry={11} fill={LIMB} stroke={EDGE} strokeWidth={4} />,
       <ellipse key="f2" cx={20 - sw * 40 + dir * 10} cy={-6} rx={30} ry={11} fill={LIMB} stroke={EDGE} strokeWidth={4} />];

  // ---- корпус: стоя от -430 до -240, сидя от -190 до 0
  const top = seated ? -190 : -430;
  const bot = seated ? 0 : -240;
  const X = (v: number) => dir * v;
  const dress = seated
    ? `M ${X(-34)} ${top} Q 0 ${top - 10} ${X(34)} ${top} L ${X(26)} -110 Q ${X(50)} -40 ${X(70)} -16 L ${X(140)} -14 Q ${X(162)} 20 ${X(150)} 74 Q ${X(100)} 84 ${X(50)} 70 Q ${X(-40)} 56 ${X(-58)} 10 Q ${X(-52)} -50 ${X(-26)} -110 Z`
    : `M -34 ${top} Q 0 ${top - 10} 34 ${top} L 26 -338 L 96 -200 Q 48 -186 0 -196 Q -48 -186 -96 -200 L -26 -338 Z`;
  const torso = woman ? (
    <g>
      <path d={dress} fill="url(#fg-dress)" stroke="#5a1d28" strokeWidth={4} strokeLinejoin="round" />
      <path d={seated ? "M -27 -112 Q 0 -104 27 -112" : "M -27 -340 Q 0 -332 27 -340"} stroke="#5a1d28" strokeWidth={4} fill="none" />
    </g>
  ) : (
    <rect x={-40} y={top} width={80} height={bot - top + 10} rx={40} fill="url(#fg-body)" stroke={EDGE} strokeWidth={4} />
  );

  // ---- руки (плечо -> кисть)
  const sh = top + 22;
  const arm = (sx: number, hx: number, hy: number, key: string) =>
    limb(`M ${sx} ${sh} Q ${(sx + hx) / 2 + (sx < 0 ? -10 : 10)} ${(sh + hy) / 2} ${hx} ${hy}`, key, 20);
  const hand = (hx: number, hy: number, key: string) => <circle key={key} cx={hx} cy={hy} r={13} fill={LIMB} stroke={EDGE} strokeWidth={4} />;
  const hang = seated ? 120 : 175;
  // у неё руки идут вдоль юбки снаружи, иначе кисть «висит» на подоле
  const hx0 = woman && !seated ? 92 : 48;
  let arms: React.ReactNode[] = [];
  if (pose === "point") {
    arms = [arm(-dir * 36, -dir * hx0, sh + hang, "a1"), hand(-dir * hx0, sh + hang, "h1"),
            arm(dir * 36, dir * 165, sh + 30 + Math.sin(t * 6) * 6, "a2"), hand(dir * 165, sh + 30 + Math.sin(t * 6) * 6, "h2")];
  } else if (pose === "arms") {
    arms = [arm(-36, 26, sh + 88, "a1"), arm(36, -26, sh + 96, "a2"), hand(26, sh + 88, "h1"), hand(-26, sh + 96, "h2")];
  } else if (pose === "phone") {
    const px = dir * 46, py = sh + 70;
    arms = [arm(-36, px - 10, py + 10, "a1"), arm(36, px + 10, py + 10, "a2"),
      <g key="ph">
        <rect x={px - 22} y={py - 34} width={44} height={70} rx={8} fill="#1b1e27" stroke="#0b0c10" strokeWidth={4} />
        <rect x={px - 17} y={py - 28} width={34} height={56} rx={5} fill="#6fb3ff" opacity={0.85} />
        <circle cx={px} cy={py - 60} r={90} fill="#6fb3ff" opacity={0.08} />
      </g>,
      hand(px - 10, py + 10, "h1"), hand(px + 10, py + 10, "h2")];
  } else if (pose === "reach") {
    arms = [arm(-dir * 36, -dir * hx0, sh + hang, "a1"), hand(-dir * hx0, sh + hang, "h1"),
            arm(dir * 36, dir * 110, sh + 90, "a2"), hand(dir * 110, sh + 90, "h2")];
  } else {
    arms = [arm(-36, -hx0 - sw * 20, sh + hang, "a1"), arm(36, hx0 + sw * 20, sh + hang, "a2"),
            hand(-hx0 - sw * 20, sh + hang, "h1"), hand(hx0 + sw * 20, sh + hang, "h2")];
  }

  // ---- голова
  const hy = top - 72;
  const look = pose === "phone" ? 0.6 : 0;
  const ex = dir * 14;
  const brow: Record<Mood, [number, number]> = { neutral: [0, 0], sad: [-9, 5], angry: [11, -6], smirk: [-6, 2], happy: [-4, -4], worried: [-11, 4] };
  const [bIn, bOut] = brow[mood];
  const roll = eyeRoll;
  const mouth: Record<Mood, string> = {
    neutral: "M -14 30 L 14 30",
    sad: "M -16 36 Q 0 24 16 36",
    angry: "M -16 34 Q 0 26 16 34",
    smirk: "M -16 32 Q 4 36 18 24",
    happy: "M -18 26 Q 0 44 18 26",
    worried: "M -14 34 Q 0 28 14 34",
  };
  const head = (
    <g transform={`translate(0 ${hy + breathe * 0.4})`}>
      <circle r={62} fill="url(#fg-head)" stroke={EDGE} strokeWidth={4} />
      {/* волосы */}
      {woman ? (
        <path d="M -66 -10 Q -66 -76 0 -76 Q 66 -76 66 -10 Q 36 -38 0 -34 Q -36 -38 -66 -10 Z" fill={HAIR} />
      ) : (
        <path d={`M -60 -16 Q -58 -66 0 -66 Q 58 -66 60 -16 Q 20 -46 -60 -16 Z`} fill={HAIR} />
      )}
      {/* глаза */}
      {[-20, 20].map((e) => (
        <g key={e}>
          <ellipse cx={ex + e} cy={2} rx={9} ry={11} fill="#fff" stroke="#3a3c45" strokeWidth={3} />
          <circle cx={ex + e + dir * 2} cy={2 + look * 6 - roll * 8} r={5} fill="#1d1f26" />
          {roll > 0.3 && <path d={`M ${ex + e - 10} 4 Q ${ex + e} -2 ${ex + e + 10} 4`} fill="url(#fg-head)" stroke="#3a3c45" strokeWidth={3} />}
          {woman && roll < 0.3 && [-1, 0, 1].map((q) => (
            <line key={q} x1={ex + e + Math.sign(e) * 6 + q * 4} y1={-8} x2={ex + e + Math.sign(e) * 12 + q * 6} y2={-17 + Math.abs(q) * 2}
              stroke="#1d1f26" strokeWidth={3} strokeLinecap="round" />
          ))}
          <line x1={ex + e - 11} y1={-20 + (e < 0 ? bOut : bIn) - roll * 6} x2={ex + e + 11} y2={-20 + (e < 0 ? bIn : bOut) - roll * 6}
            stroke="#2a2c34" strokeWidth={5} strokeLinecap="round" />
        </g>
      ))}
      <path d={mouth[mood]} transform={`translate(${ex} 0)`} stroke={woman ? "#b83a4d" : "#2a2c34"} strokeWidth={woman ? 6.5 : 4.5} fill="none" strokeLinecap="round" />
      {woman && <circle cx={-dir * 58} cy={22} r={6} fill="#e8c46a" />}
    </g>
  );
  // длинные волосы за головой — до плеч
  const hairBack = woman ? (
    <g transform={`translate(0 ${hy + breathe * 0.4})`}>
      <path d={`M ${X(-74)} -10 Q ${X(-78)} -80 0 -80 Q ${X(72)} -80 ${X(70)} -10 L ${X(62)} 112 Q ${X(-10)} 128 ${X(-86)} 120 Z`} fill={HAIR} />
    </g>
  ) : null;

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {!seated && <ellipse cx={0} cy={0} rx={70} ry={10} fill="#000" opacity={0.35} />}
      {legs}
      {feet}
      {hairBack}
      {pose === "arms" || woman ? <>{torso}{head}{arms}</> : <>{arms[0]}{torso}{head}{arms.slice(1)}</>}
    </g>
  );
};

/** Градиенты для фигур — один раз на кадр. */
export const FigureDefs: React.FC = () => (
  <defs>
    <radialGradient id="fg-head" cx="0.36" cy="0.32" r="0.75">
      <stop offset="0" stopColor="#fbfbfc" />
      <stop offset="0.55" stopColor="#e6e7ec" />
      <stop offset="1" stopColor="#a9abb6" />
    </radialGradient>
    <linearGradient id="fg-dress" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#d4677a" />
      <stop offset="0.6" stopColor="#b24a5c" />
      <stop offset="1" stopColor="#7e2c3b" />
    </linearGradient>
    <linearGradient id="fg-body" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#f4f4f6" />
      <stop offset="0.6" stopColor="#e2e3e8" />
      <stop offset="1" stopColor="#a7a9b4" />
    </linearGradient>
  </defs>
);

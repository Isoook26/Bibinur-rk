import React from "react";

export type FigPose = "stand" | "sit" | "point" | "arms" | "phone" | "reach" | "call" | "phoneUp";
export type Mood = "neutral" | "sad" | "angry" | "smirk" | "happy" | "worried";
export type Hold = "tickets" | "ticket" | "hoodie" | null;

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
  // внешний вид
  dress?: "rose" | "teal";
  hair?: "long" | "pony";
  top?: "body" | "jacket" | "dark";
  feetColor?: string; // носки / обувь
  hold?: Hold;
  talk?: number; // 0..1 — рот открыт по громкости голоса
};

const EDGE = "#8f929d";
const LIMB = "#e4e5ea";
const HAIR = "#30323b";
const DRESS_EDGE = { rose: "#5a1d28", teal: "#1d4a45" };
const TOP_EDGE = { body: EDGE, jacket: "#26304a", dark: "#25272e" };

/** Билеты, худи и т.п. в руке (hx, hy — центр кисти). */
const Prop: React.FC<{ kind: Hold; hx: number; hy: number; dir: number }> = ({ kind, hx, hy, dir }) => {
  if (kind === "tickets" || kind === "ticket") {
    return (
      <g transform={`translate(${hx + dir * 6} ${hy - 26}) rotate(${dir * -12})`}>
        {kind === "tickets" && <rect x={-4} y={-30} width={34} height={56} rx={5} fill="#d9a441" stroke="#6b4b12" strokeWidth={3} />}
        <rect x={-16} y={-26} width={34} height={56} rx={5} fill="#f2c460" stroke="#6b4b12" strokeWidth={3} />
        <line x1={-16} y1={6} x2={18} y2={6} stroke="#6b4b12" strokeWidth={2} strokeDasharray="4 4" />
      </g>
    );
  }
  if (kind === "hoodie") {
    return (
      <g transform={`translate(${hx} ${hy + 6})`}>
        <path d="M -50 0 L 50 0 L 62 150 L -62 150 Z" fill="#c9a33e" stroke="#6e5716" strokeWidth={4} strokeLinejoin="round" />
        <path d="M -24 0 Q 0 40 24 0" fill="#b28f2f" stroke="#6e5716" strokeWidth={3} />
        <rect x={-30} y={86} width={60} height={34} rx={8} fill="none" stroke="#6e5716" strokeWidth={3} />
      </g>
    );
  }
  return null;
};

/** Свой минималистичный персонаж: гладкая капсула, мягкая полутень, без шарниров. */
export const Figure: React.FC<FigProps> = ({
  x, y, s = 1, dir = 1, pose = "stand", mood = "neutral", woman, walk = 0, eyeRoll = 0, t,
  dress: dressKind = "rose", hair = "long", top: topKind = "body", feetColor, hold = null, talk = 0,
}) => {
  const seated = pose === "sit" || pose === "phone";
  const breathe = Math.sin(t * 2.2) * 2.5;
  const sw = Math.sin(t * 9) * walk;
  const footFill = feetColor ?? LIMB;

  const limb = (d: string, key: string, w = 22) => (
    <g key={key}>
      <path d={d} stroke={EDGE} strokeWidth={w + 6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={LIMB} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

  // ---- ноги
  const legW = woman ? 17 : 22;
  const legs = seated
    ? [
        limb(`M -14 0 L ${dir * 120 - 14} 6 L ${dir * 128 - 14} 186`, "l1", legW),
        limb(`M 14 0 L ${dir * 120 + 14} 4 L ${dir * 132 + 14} 186`, "l2", legW),
      ]
    : [
        limb(`M -16 -250 L ${-20 + sw * 40} -12`, "l1", legW),
        limb(`M 16 -250 L ${20 - sw * 40} -12`, "l2", legW),
      ];
  const feet = seated
    ? [<ellipse key="f1" cx={dir * 140 - 14} cy={190} rx={30} ry={11} fill={footFill} stroke={EDGE} strokeWidth={4} />,
       <ellipse key="f2" cx={dir * 146 + 14} cy={190} rx={30} ry={11} fill={footFill} stroke={EDGE} strokeWidth={4} />]
    : [<ellipse key="f1" cx={-20 + sw * 40 + dir * 10} cy={-6} rx={30} ry={11} fill={footFill} stroke={EDGE} strokeWidth={4} />,
       <ellipse key="f2" cx={20 - sw * 40 + dir * 10} cy={-6} rx={30} ry={11} fill={footFill} stroke={EDGE} strokeWidth={4} />];

  // ---- корпус: стоя от -430 до -240, сидя от -190 до 0
  const top = seated ? -190 : -430;
  const bot = seated ? 0 : -240;
  const X = (v: number) => dir * v;
  const dressPath = seated
    ? `M ${X(-34)} ${top} Q 0 ${top - 10} ${X(34)} ${top} L ${X(26)} -110 Q ${X(50)} -40 ${X(70)} -16 L ${X(140)} -14 Q ${X(162)} 20 ${X(150)} 74 Q ${X(100)} 84 ${X(50)} 70 Q ${X(-40)} 56 ${X(-58)} 10 Q ${X(-52)} -50 ${X(-26)} -110 Z`
    : `M -34 ${top} Q 0 ${top - 10} 34 ${top} L 26 -338 L 96 -200 Q 48 -186 0 -196 Q -48 -186 -96 -200 L -26 -338 Z`;
  const torso = woman ? (
    <g>
      <path d={dressPath} fill={`url(#fg-dress-${dressKind})`} stroke={DRESS_EDGE[dressKind]} strokeWidth={4} strokeLinejoin="round" />
      <path d={seated ? "M -27 -112 Q 0 -104 27 -112" : "M -27 -340 Q 0 -332 27 -340"} stroke={DRESS_EDGE[dressKind]} strokeWidth={4} fill="none" />
    </g>
  ) : (
    <g>
      <rect x={-40} y={top} width={80} height={bot - top + 10} rx={40} fill={`url(#fg-top-${topKind})`} stroke={TOP_EDGE[topKind]} strokeWidth={4} />
      {topKind === "jacket" && <line x1={dir * 6} y1={top + 30} x2={dir * 6} y2={bot} stroke="#26304a" strokeWidth={3} />}
    </g>
  );

  // ---- руки (плечо -> кисть)
  const sh = top + 22;
  const hy = top - 72; // центр головы
  const arm = (sx: number, hx: number, hy2: number, key: string) =>
    limb(`M ${sx} ${sh} Q ${(sx + hx) / 2 + (sx < 0 ? -10 : 10)} ${(sh + hy2) / 2} ${hx} ${hy2}`, key, 20);
  const hand = (hx: number, hy2: number, key: string) => <circle key={key} cx={hx} cy={hy2} r={13} fill={LIMB} stroke={EDGE} strokeWidth={4} />;
  const phone = (px: number, py: number, key: string, glow = true) => (
    <g key={key}>
      <rect x={px - 22} y={py - 34} width={44} height={70} rx={8} fill="#1b1e27" stroke="#0b0c10" strokeWidth={4} />
      <rect x={px - 17} y={py - 28} width={34} height={56} rx={5} fill="#6fb3ff" opacity={0.85} />
      {glow && <circle cx={px} cy={py - 60} r={90} fill="#6fb3ff" opacity={0.08} />}
    </g>
  );
  const hang = seated ? 120 : 175;
  // у неё руки идут вдоль юбки снаружи, иначе кисть «висит» на подоле
  const hx0 = woman && !seated ? 92 : 48;
  let arms: React.ReactNode[] = [];
  let propAt: [number, number] = [dir * hx0, sh + hang]; // кисть, в которой предмет
  if (pose === "point") {
    arms = [arm(-dir * 36, -dir * hx0, sh + hang, "a1"), hand(-dir * hx0, sh + hang, "h1"),
            arm(dir * 36, dir * 165, sh + 30 + Math.sin(t * 6) * 6, "a2"), hand(dir * 165, sh + 30 + Math.sin(t * 6) * 6, "h2")];
    propAt = [-dir * hx0, sh + hang];
  } else if (pose === "arms") {
    arms = [arm(-36, 26, sh + 88, "a1"), arm(36, -26, sh + 96, "a2"), hand(26, sh + 88, "h1"), hand(-26, sh + 96, "h2")];
    propAt = [dir * 26, sh + 92];
  } else if (pose === "phone") {
    const px = dir * 46, py = sh + 70;
    arms = [arm(-36, px - 10, py + 10, "a1"), arm(36, px + 10, py + 10, "a2"), phone(px, py, "ph"),
      hand(px - 10, py + 10, "h1"), hand(px + 10, py + 10, "h2")];
  } else if (pose === "phoneUp") {
    const px = dir * 40, py = sh + 92;
    arms = [arm(-36, px - 12, py + 12, "a1"), arm(36, px + 12, py + 12, "a2"), phone(px, py, "ph"),
      hand(px - 12, py + 12, "h1"), hand(px + 12, py + 12, "h2")];
  } else if (pose === "call") {
    const ex = -dir * 50, ey = hy + 22; // телефон у уха
    arms = [arm(-dir * 36, ex, ey + 14, "a1"), phone(ex, ey, "ph", false), hand(ex, ey + 14, "h1"),
            arm(dir * 36, dir * hx0, sh + hang, "a2"), hand(dir * hx0, sh + hang, "h2")];
  } else if (pose === "reach") {
    arms = [arm(-dir * 36, -dir * hx0, sh + hang, "a1"), hand(-dir * hx0, sh + hang, "h1"),
            arm(dir * 36, dir * 120, sh + 80, "a2"), hand(dir * 120, sh + 80, "h2")];
    propAt = [dir * 120, sh + 80];
  } else {
    arms = [arm(-36, -hx0 - sw * 20, sh + hang, "a1"), arm(36, hx0 + sw * 20, sh + hang, "a2"),
            hand(-hx0 - sw * 20, sh + hang, "h1"), hand(hx0 + sw * 20, sh + hang, "h2")];
    propAt = [dir * (hx0 + sw * 20), sh + hang];
  }
  const prop = hold && pose !== "phone" && pose !== "phoneUp" ? <Prop kind={hold} hx={propAt[0]} hy={propAt[1]} dir={dir} /> : null;

  // ---- голова
  const look = pose === "phone" || pose === "phoneUp" ? 0.6 : 0;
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
      {talk > 0.12 ? (
        <ellipse cx={ex} cy={31} rx={11 + 4 * talk} ry={3 + 11 * talk} fill="#3a1b22"
          stroke={woman ? "#b83a4d" : "#2a2c34"} strokeWidth={woman ? 5 : 4} />
      ) : (
        <path d={mouth[mood]} transform={`translate(${ex} 0)`} stroke={woman ? "#b83a4d" : "#2a2c34"} strokeWidth={woman ? 6.5 : 4.5} fill="none" strokeLinecap="round" />
      )}
      {woman && hair === "long" && <circle cx={-dir * 58} cy={22} r={6} fill="#e8c46a" />}
    </g>
  );
  // волосы за головой: длинные до плеч или хвост
  const hairBack = woman ? (
    <g transform={`translate(0 ${hy + breathe * 0.4})`}>
      {hair === "long" ? (
        <path d={`M ${X(-74)} -10 Q ${X(-78)} -80 0 -80 Q ${X(72)} -80 ${X(70)} -10 L ${X(62)} 112 Q ${X(-10)} 128 ${X(-86)} 120 Z`} fill={HAIR} />
      ) : (
        <>
          <circle cx={X(-60)} cy={-46} r={16} fill="#3d3f4a" />
          <path d={`M ${X(-66)} -50 Q ${X(-118)} -20 ${X(-96)} 70 Q ${X(-84)} 20 ${X(-58)} -30 Z`} fill={HAIR} />
        </>
      )}
    </g>
  ) : null;

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {!seated && <ellipse cx={0} cy={0} rx={70} ry={10} fill="#000" opacity={0.35} />}
      {legs}
      {feet}
      {hairBack}
      {pose === "arms" || pose === "call" || woman
        ? <>{torso}{head}{arms}{prop}</>
        : <>{arms[0]}{torso}{head}{arms.slice(1)}{prop}</>}
    </g>
  );
};

/** Градиенты для фигур — один раз на кадр. */
export const FigureDefs: React.FC = () => {
  const grad = (id: string, a: string, b: string, c: string) => (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor={a} />
      <stop offset="0.6" stopColor={b} />
      <stop offset="1" stopColor={c} />
    </linearGradient>
  );
  return (
    <defs>
      <radialGradient id="fg-head" cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fbfbfc" />
        <stop offset="0.55" stopColor="#e6e7ec" />
        <stop offset="1" stopColor="#a9abb6" />
      </radialGradient>
      {grad("fg-dress-rose", "#d4677a", "#b24a5c", "#7e2c3b")}
      {grad("fg-dress-teal", "#5fb3a6", "#3f8f84", "#255f57")}
      {grad("fg-top-body", "#f4f4f6", "#e2e3e8", "#a7a9b4")}
      {grad("fg-top-jacket", "#6c7fa8", "#536590", "#34405e")}
      {grad("fg-top-dark", "#6a6d78", "#53565f", "#373940")}
    </defs>
  );
};

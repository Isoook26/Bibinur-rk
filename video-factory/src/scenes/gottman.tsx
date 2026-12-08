import React from "react";
import { Easing, interpolate } from "remotion";
import { Figure, FigureDefs, FigPose, Mood } from "../noir/Figure";
import { SceneProps } from "../types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.25, 1);
const RED = "#ff4757";
const FLOOR = 1240;
const SEAT = 1050;
const S = 1.0;

type Who = { x: number; pose: FigPose; mood: Mood; dir: 1 | -1 };
type Beat = { m: Who; f: Who; cam: [number, number, number]; light: number; slots: boolean };

const st = (x: number, dir: 1 | -1, pose: FigPose = "stand", mood: Mood = "neutral"): Who => ({ x, dir, pose, mood });
// m — он, f — она; cam = [zoom, focusX, focusY]; light — сила света лампы
const BEATS: Record<string, Beat> = {
  intro:     { m: st(360, 1, "sit"), f: st(720, -1, "sit"), cam: [1.0, 540, 960], light: 1, slots: false },
  percent:   { m: st(360, 1, "sit"), f: st(720, -1, "sit", "worried"), cam: [1.0, 540, 960], light: 1, slots: false },
  how:       { m: st(340, 1, "point", "angry"), f: st(740, -1, "point", "angry"), cam: [1.12, 540, 1000], light: 1, slots: false },
  slots:     { m: st(340, 1, "stand", "angry"), f: st(740, -1, "stand", "angry"), cam: [1.0, 540, 960], light: 0.9, slots: true },
  criticism: { m: st(360, 1, "stand", "sad"), f: st(720, -1, "point", "angry"), cam: [1.08, 560, 1000], light: 0.9, slots: true },
  defense:   { m: st(360, 1, "arms", "angry"), f: st(720, -1, "stand", "worried"), cam: [1.08, 520, 1000], light: 0.85, slots: true },
  wall:      { m: st(330, -1, "phone", "neutral"), f: st(740, -1, "reach", "sad"), cam: [1.0, 540, 960], light: 0.8, slots: true },
  dark:      { m: st(330, -1, "phone", "neutral"), f: st(740, -1, "stand", "worried"), cam: [1.0, 540, 960], light: 0.35, slots: true },
  contempt:  { m: st(360, 1, "stand", "sad"), f: st(720, -1, "arms", "smirk"), cam: [1.55, 690, 820], light: 0.45, slots: true },
  predictor: { m: st(250, -1, "stand", "sad"), f: st(830, 1, "arms", "neutral"), cam: [0.96, 540, 960], light: 0.5, slots: true },
  balance:   { m: st(400, 1, "stand", "neutral"), f: st(680, -1, "stand", "neutral"), cam: [1.0, 540, 960], light: 1, slots: false },
  ratio:     { m: st(400, 1, "stand", "happy"), f: st(680, -1, "stand", "happy"), cam: [1.0, 540, 960], light: 1, slots: false },
  warm:      { m: st(450, 1, "reach", "happy"), f: st(640, -1, "stand", "happy"), cam: [1.1, 545, 1000], light: 1.1, slots: false },
  cta:       { m: st(360, 1, "sit", "neutral"), f: st(720, -1, "sit", "neutral"), cam: [1.0, 540, 960], light: 0.9, slots: true },
};
const ORDER = ["intro", "percent", "how", "slots", "criticism", "defense", "wall", "dark", "contempt", "predictor", "balance", "ratio", "warm", "cta"];
const LIT: Record<string, number> = { criticism: 1, defense: 2, wall: 3, dark: 3, contempt: 4 };
const HORSEMEN = ["КРИТИКА", "ЗАЩИТА", "СТЕНА", "ПРЕЗРЕНИЕ"];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------- комната ----------------
const Room: React.FC<{ light: number; t: number }> = ({ light, t }) => {
  const flick = 1 + Math.sin(t * 13) * 0.01;
  const cone = 0.5 + 0.5 * light;
  return (
    <g>
      <rect x={-600} y={-600} width={2280} height={3120} fill="#0e0f13" />
      {/* стеновые панели */}
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={-260 + i * 200} y={180} width={170} height={FLOOR - 200} rx={6} fill="#13151b" />
      ))}
      <rect x={-600} y={FLOOR - 40} width={2280} height={40} fill="#0b0c10" />
      {/* пол */}
      <rect x={-600} y={FLOOR} width={2280} height={1400} fill="url(#nr-floor)" />
      {/* лампа */}
      <line x1={540} y1={-600} x2={540} y2={150} stroke="#191b21" strokeWidth={3} />
      <path d="M 470 210 L 610 210 L 580 150 L 500 150 Z" fill="#20232b" stroke="#30333d" strokeWidth={3} />
      <ellipse cx={540} cy={212} rx={34} ry={10} fill="#fff6d8" opacity={0.9 * light} />
      <path d={`M 500 212 L 580 212 L ${540 + 520 * cone} ${FLOOR + 60} L ${540 - 520 * cone} ${FLOOR + 60} Z`}
        fill="url(#nr-cone)" opacity={Math.min(1, 0.5 * light * flick)} />
      <ellipse cx={540} cy={FLOOR + 40} rx={480 * cone} ry={70 * cone} fill="#fff3d0" opacity={0.08 * light} />
      {/* диван */}
      <g>
        <rect x={230} y={880} width={620} height={190} rx={40} fill="#1c1f27" />
        <rect x={250} y={1030} width={580} height={110} rx={24} fill="#22262f" />
        <rect x={200} y={960} width={70} height={180} rx={30} fill="#262a34" />
        <rect x={810} y={960} width={70} height={180} rx={30} fill="#262a34" />
        <rect x={262} y={1140} width={16} height={100} fill="#15171d" />
        <rect x={802} y={1140} width={16} height={100} fill="#15171d" />
      </g>
    </g>
  );
};

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="nr-floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#16181e" />
      <stop offset="0.35" stopColor="#0c0d11" />
      <stop offset="1" stopColor="#060709" />
    </linearGradient>
    <linearGradient id="nr-cone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff1c7" stopOpacity={0.55} />
      <stop offset="1" stopColor="#fff1c7" stopOpacity={0.03} />
    </linearGradient>
    <linearGradient id="nr-refl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity={0.22} />
      <stop offset="0.45" stopColor="#fff" stopOpacity={0} />
    </linearGradient>
    <mask id="nr-refl-mask" maskUnits="userSpaceOnUse" x={-600} y={FLOOR} width={2280} height={700}>
      <rect x={-600} y={FLOOR} width={2280} height={700} fill="url(#nr-refl)" />
    </mask>
  </defs>
);

// ---------------- виджеты ----------------
const pop = (lt: number, at = 0, dur = 0.35) => interpolate(lt, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });

const Stopwatch: React.FC<{ lt: number }> = ({ lt }) => {
  const p = interpolate(lt, [0.3, 3.2], [0, 1], { ...clamp, easing: ease });
  const k = pop(lt, 0.1) * interpolate(lt, [3.2, 3.4, 3.7], [1, 1.12, 1], clamp); // «щелчок» на 15:00
  const sec = Math.round(p * 900);
  const r = 92;
  const a = p * Math.PI * 2;
  return (
    <g transform={`translate(540 530) scale(${k})`} opacity={k}>
      <circle r={r + 16} fill="#15171d" stroke="#2c2f39" strokeWidth={4} />
      <rect x={-18} y={-r - 44} width={36} height={22} rx={6} fill="#2c2f39" />
      <circle r={r} fill="none" stroke="#22252e" strokeWidth={12} />
      <path d={`M 0 ${-r} A ${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${Math.sin(a) * r} ${-Math.cos(a) * r}`}
        fill="none" stroke={RED} strokeWidth={12} strokeLinecap="round" opacity={p > 0.001 ? 1 : 0} />
      <text y={16} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={46} fill="#fff">
        {`${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`}
      </text>
    </g>
  );
};

const Percent: React.FC<{ lt: number }> = ({ lt }) => {
  const n = Math.round(interpolate(lt, [2.0, 3.6], [0, 9], clamp));
  return (
    <g transform="translate(540 520)">
      <text y={0} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={120} fill="#fff" opacity={pop(lt, 0.1)}>
        <tspan fill={RED}>{n}</tspan> из 10
      </text>
      {Array.from({ length: 10 }, (_, i) => {
        const on = i < n;
        return (
          <g key={i} transform={`translate(${(i - 4.5) * 74} 90) scale(${pop(lt, 0.2 + i * 0.05)})`}>
            <circle r={26} fill={on ? "#fff" : "none"} stroke={on ? "#fff" : "#3a3d48"} strokeWidth={5} />
            {on && <path d="M -11 1 L -3 9 L 12 -8" stroke="#0e0f13" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}
    </g>
  );
};

const TagPill: React.FC<{ text: string; lt: number; strong?: boolean; y?: number }> = ({ text, lt, strong, y = 470 }) => {
  const k = pop(lt, 0.15);
  const w = text.length * 29 + 110;
  const blink = 0.55 + 0.45 * Math.abs(Math.sin(lt * 3));
  return (
    <g transform={`translate(540 ${y}) scale(${k})`} opacity={Math.min(1, k)}>
      <rect x={-w / 2} y={-40} width={w} height={80} rx={40} fill={strong ? RED : "#16181f"} stroke={strong ? RED : "#3a3d48"} strokeWidth={3} />
      <circle cx={-w / 2 + 44} cy={0} r={10} fill={strong ? "#fff" : RED} opacity={blink} />
      <text x={-w / 2 + 70} y={13} fontFamily="Mont" fontWeight={800} fontSize={36} letterSpacing={2} fill="#fff">{text}</text>
    </g>
  );
};

const wrap = (s: string, max = 16) => {
  const out: string[] = [];
  let cur = "";
  for (const w of s.split(" ")) {
    if (cur && (cur + " " + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
  }
  if (cur) out.push(cur);
  return out;
};

const Bubble: React.FC<{ text: string; x: number; at: number; lt: number; tailX: number }> = ({ text, x, at, lt, tailX }) => {
  const k = pop(lt, at, 0.3);
  if (k <= 0) return null;
  const rows = wrap(`«${text}»`);
  const w = Math.max(...rows.map((r) => r.length)) * 27 + 80;
  const h = rows.length * 54 + 44;
  const y = 600 - h;
  const bx = Math.max(40 + w / 2, Math.min(1040 - w / 2, x));
  return (
    <g transform={`translate(${bx} ${y}) scale(${k})`} opacity={Math.min(1, k)}>
      <path d={`M ${tailX - bx - 18} ${h - 4} L ${tailX - bx} ${h + 56} L ${tailX - bx + 22} ${h - 4} Z`} fill="#f4f4f6" />
      <rect x={-w / 2} y={0} width={w} height={h} rx={34} fill="#f4f4f6" />
      {rows.map((r, i) => (
        <text key={i} x={0} y={60 + i * 54} textAnchor="middle" fontFamily="Mont" fontWeight={700} fontSize={44} fill="#16181f">{r}</text>
      ))}
    </g>
  );
};

const Slots: React.FC<{ lit: number; beat: string; lt: number; t: number }> = ({ lit, beat, lt, t }) => (
  <g>
    {HORSEMEN.map((name, i) => {
      const x = 150 + i * 260;
      const appear = beat === "slots" ? pop(lt, 0.8 + i * 0.25) : 1;
      const on = i < lit;
      const justLit = on && i === lit - 1 && LIT[beat] === lit ? interpolate(lt, [0.6, 1.0], [0, 1], clamp) : on ? 1 : 0;
      const red = i === 3;
      const mystery = red && !on && (beat === "dark");
      const pulse = mystery ? 0.5 + 0.5 * Math.abs(Math.sin(t * 4)) : 0;
      const stroke = justLit > 0 ? (red ? RED : "#f4f4f6") : mystery ? RED : "#353844";
      return (
        <g key={i} transform={`translate(${x} 300) scale(${appear})`} opacity={Math.min(1, appear)}>
          <rect x={-112} y={-78} width={224} height={156} rx={22} fill={justLit > 0 ? (red ? "#2a1015" : "#1b1d24") : "#111318"}
            stroke={stroke} strokeWidth={justLit > 0 ? 5 : 4} strokeDasharray={justLit > 0 ? undefined : "14 10"} opacity={mystery ? 0.6 + 0.4 * pulse : 1} />
          <text x={0} y={-22} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={34}
            fill={justLit > 0 ? (red ? RED : "#9a9daa") : mystery ? RED : "#4a4d5a"}>{i + 1}</text>
          {justLit > 0 ? (
            <text x={0} y={36} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={name.length > 7 ? 27 : 32}
              fill={red ? RED : "#fff"} opacity={justLit} letterSpacing={1}>{name}</text>
          ) : (
            <text x={0} y={42} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={48} fill={mystery ? RED : "#3a3d48"}>?</text>
          )}
        </g>
      );
    })}
  </g>
);

const Heart: React.FC<{ x: number; y: number; s: number; c?: string }> = ({ x, y, s, c = RED }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0 12 C -30 -10 -18 -34 0 -20 C 18 -34 30 -10 0 12 Z" fill={c} />
);
const Bolt: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 6 -30 L -14 4 L 0 4 L -6 30 L 16 -6 L 2 -6 Z" fill="#9aa4ff" />
);

const Scales: React.FC<{ beat: string; lt: number }> = ({ beat, lt }) => {
  const k = beat === "balance" ? pop(lt, 0.1) : 1;
  const hearts = beat === "balance" ? 1 : Math.round(interpolate(lt, [2.1, 3.3], [1, 5], clamp));
  const tilt = beat === "balance" ? Math.sin(lt * 3) * 3 * Math.exp(-lt * 0.4) : interpolate(hearts, [1, 5], [0, -10]) + Math.sin(lt * 4) * 0.6;
  const a = (tilt * Math.PI) / 180;
  const L = 280;
  const lx = -Math.cos(a) * L, ly = -Math.sin(a) * L;
  const rx = Math.cos(a) * L, ry = Math.sin(a) * L;
  const pan = (px: number, py: number, kids: React.ReactNode) => (
    <g transform={`translate(${px} ${py})`}>
      <line x1={0} y1={0} x2={-80} y2={130} stroke="#4a4d5a" strokeWidth={3} />
      <line x1={0} y1={0} x2={80} y2={130} stroke="#4a4d5a" strokeWidth={3} />
      <path d="M -100 130 Q 0 175 100 130 Z" fill="#2a2d37" stroke="#4a4d5a" strokeWidth={3} />
      <g transform="translate(0 110)">{kids}</g>
    </g>
  );
  return (
    <g transform={`translate(540 300) scale(${k})`} opacity={Math.min(1, k)}>
      <line x1={0} y1={0} x2={0} y2={330} stroke="#3a3d48" strokeWidth={8} />
      <rect x={-60} y={326} width={120} height={14} rx={7} fill="#3a3d48" />
      <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#d9dae0" strokeWidth={8} strokeLinecap="round" />
      <circle r={14} fill="#d9dae0" />
      {pan(lx, ly, <Bolt x={0} y={-10} s={1.4} />)}
      {pan(rx, ry, <>{Array.from({ length: hearts }, (_, i) => {
        const pos = [[0, -6], [-36, -4], [36, -4], [-18, -40], [18, -40]][i];
        return <Heart key={i} x={pos[0]} y={pos[1]} s={1.05 * pop(lt, beat === "ratio" ? 2.1 + (i - 1) * 0.3 : 0.3, 0.25)} />;
      })}</>)}
      {beat === "ratio" && (
        <text x={0} y={-90} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={96} fill="#fff" opacity={pop(lt, 2.2)}>
          <tspan fill={RED}>5</tspan> : 1
        </text>
      )}
    </g>
  );
};

const WarmIcons: React.FC<{ lt: number }> = ({ lt }) => {
  const items: [string, number, React.ReactNode][] = [
    ["шутка", 0.0, <g><circle r={34} fill="none" stroke="#fff" strokeWidth={6} /><circle cx={-12} cy={-8} r={5} fill="#fff" /><circle cx={12} cy={-8} r={5} fill="#fff" /><path d="M -16 8 Q 0 26 16 8" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" /></g>],
    ["касание", 0.82, <g><path d="M -30 14 Q -30 -20 -12 -20 L -12 -38 Q -4 -46 4 -38 L 4 -22 L 16 -22 Q 30 -20 30 0 L 30 14 Q 30 34 0 34 Q -30 34 -30 14 Z" fill="none" stroke="#fff" strokeWidth={6} strokeLinejoin="round" /></g>],
    ["спасибо", 1.72, <Heart x={0} y={6} s={1.7} />],
  ];
  return (
    <g>
      {items.map(([label, at, icon], i) => {
        const k = pop(lt, at);
        return (
          <g key={i} transform={`translate(${220 + i * 320} 470) scale(${k})`} opacity={Math.min(1, k)}>
            <circle r={78} fill="#16181f" stroke="#353844" strokeWidth={4} />
            <g transform="translate(0 -8)">{icon}</g>
            <text y={140} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={38} fill="#fff">{label}</text>
          </g>
        );
      })}
    </g>
  );
};

const Comments: React.FC<{ lt: number; t: number }> = ({ lt, t }) => {
  const k = pop(lt, 0.3) * (1 + 0.04 * Math.sin(t * 5));
  return (
    <g transform={`translate(540 470) scale(${k})`} opacity={Math.min(1, k)}>
      <rect x={-300} y={-46} width={600} height={92} rx={46} fill={RED} />
      <text y={15} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={40} letterSpacing={2} fill="#fff">ПИШИ В КОММЕНТАХ</text>
    </g>
  );
};

// Трещина по полу между ними
const Crack: React.FC<{ lt: number }> = ({ lt }) => {
  const p = interpolate(lt, [0.3, 1.4], [0, 1], { ...clamp, easing: ease });
  return (
    <path d={`M 540 ${FLOOR + 4} L 520 ${FLOOR + 60} L 556 ${FLOOR + 130} L 530 ${FLOOR + 220} L 552 ${FLOOR + 330}`}
      stroke={RED} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={400} strokeDashoffset={400 * (1 - p)} opacity={0.85} />
  );
};

// ---------------- сцена ----------------
const Stage: React.FC<SceneProps> = ({ line, lt, t, lineInScene }) => {
  const beat = line.beat ?? "intro";
  const cur = BEATS[beat];
  const prevKey = ORDER[Math.max(0, ORDER.indexOf(beat) - 1)];
  const prev = lineInScene === 0 ? cur : BEATS[prevKey];
  const k = interpolate(lt, [0, 0.7], [0, 1], { ...clamp, easing: ease });

  const zoom = lerp(prev.cam[0], cur.cam[0], k) * (1 + Math.min(lt, 6) * 0.004);
  const fx = lerp(prev.cam[1], cur.cam[1], k);
  const fy = lerp(prev.cam[2], cur.cam[2], k);
  const light = lerp(prev.light, cur.light, interpolate(lt, [0, 1.2], [0, 1], clamp));

  const fig = (p: Who, c: Who, woman: boolean) => {
    const x = lerp(p.x, c.x, k);
    const moving = Math.abs(p.x - c.x) > 20 && k < 1 && p.pose !== "sit" && c.pose !== "sit" && p.pose !== "phone" && c.pose !== "phone";
    const seated = c.pose === "sit" || c.pose === "phone";
    // эмоции с привязкой к словам
    let mood = c.mood;
    let roll = 0;
    if (beat === "contempt" && woman) {
      mood = lt < 0.9 ? "neutral" : "smirk";
      roll = interpolate(lt, [1.85, 2.15, 3.2, 3.5], [0, 1, 1, 0.4], clamp);
    }
    let pose = c.pose;
    if (beat === "wall" && !woman && lt < 1.7) pose = "sit";
    if (beat === "wall" && woman && lt < 1.2) pose = "stand";
    return { x, y: seated ? SEAT : FLOOR, pose, mood, roll, dir: c.dir, walk: moving ? 1 : 0 };
  };
  const m = fig(prev.m, cur.m, false);
  const f = fig(prev.f, cur.f, true);
  const people = (
    <>
      <Figure x={m.x} y={m.y} s={S} dir={m.dir} pose={m.pose} mood={m.mood} walk={m.walk} t={t} />
      <Figure x={f.x} y={f.y} s={S} dir={f.dir} pose={f.pose} mood={f.mood} walk={f.walk} eyeRoll={f.roll} woman t={t + 1.3} />
    </>
  );

  const lit = LIT[beat] ?? (ORDER.indexOf(beat) > ORDER.indexOf("contempt") ? 4 : 0);

  return (
    <g>
      <Defs />
      <FigureDefs />
      <g transform={`translate(540 960) scale(${zoom}) translate(${-fx} ${-fy})`}>
        <Room light={light} t={t} />
        {/* отражение на полу */}
        <g mask="url(#nr-refl-mask)">
          <g transform={`translate(0 ${FLOOR * 2}) scale(1 -1)`}>{people}</g>
        </g>
        {beat === "predictor" && <Crack lt={lt} />}
        {people}
      </g>
      {/* затемнение комнаты при слабом свете */}
      <rect width={1080} height={1920} fill="#000" opacity={interpolate(light, [0.3, 1], [0.45, 0], clamp)} />
      {beat === "contempt" && <rect width={1080} height={1920} fill={RED} opacity={interpolate(lt, [0, 0.4, 3], [0, 0.1, 0.05], clamp)} />}

      {/* виджеты (вне камеры) */}
      {beat === "intro" && <Stopwatch lt={lt} />}
      {beat === "percent" && <Percent lt={lt} />}
      {beat === "how" && line.tag && <TagPill text={line.tag} lt={lt} />}
      {cur.slots && <Slots lit={beat === "cta" ? 4 : lit} beat={beat} lt={lt} t={t} />}
      {beat === "criticism" && line.bubble && <Bubble text={line.bubble} x={700} tailX={f.x - 10} at={3.5} lt={lt} />}
      {beat === "defense" && line.bubble && <Bubble text={line.bubble} x={380} tailX={m.x + 10} at={1.6} lt={lt} />}
      {beat === "predictor" && line.tag && <TagPill text={line.tag} lt={lt} strong />}
      {(beat === "balance" || beat === "ratio") && <Scales beat={beat} lt={lt} />}
      {beat === "warm" && <WarmIcons lt={lt} />}
      {beat === "cta" && <Comments lt={lt} t={t} />}
    </g>
  );
};

export const GOTTMAN_SCENES: Record<string, React.FC<SceneProps>> = {
  stage: Stage,
};

import React from "react";
import { random } from "remotion";
import { H, W } from "../types";

export const INK = "#24201c";

export const Sky: React.FC<{ top: string; bottom: string; id: string }> = ({ top, bottom, id }) => (
  <>
    <defs>
      <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect x={0} y={0} width={W} height={H} fill={`url(#sky-${id})`} />
  </>
);

/** Везувий. power 0..1 — сила извержения (столб дыма, лава, камни). */
export const Vesuvius: React.FC<{ x: number; y: number; s: number; power: number; t: number }> = ({ x, y, s, power, t }) => {
  const puffs = Array.from({ length: 34 }, (_, i) => {
    const life = 6;
    const age = (t * (0.6 + power) + i * (life / 34)) % life;
    const k = age / life;
    const drift = (random(`dx${i}`) - 0.5) * 160 * k + k * k * 120;
    const r = 40 + k * 190 * (0.5 + power);
    const cy = -330 - k * 900 * (0.4 + power * 0.8);
    const shade = Math.round(70 + random(`c${i}`) * 50 - power * 30);
    return (
      <circle key={i} cx={drift} cy={cy} r={r} fill={`rgb(${shade},${shade - 6},${shade - 12})`}
        opacity={Math.min(1, (1 - k) * 1.6) * (0.55 + power * 0.45)} />
    );
  });
  const rocks = power > 0.6
    ? Array.from({ length: 14 }, (_, i) => {
        const p = ((t * 0.9 + random(`r${i}`)) % 1);
        const vx = (random(`rv${i}`) - 0.5) * 900;
        const vy = -700 - random(`rh${i}`) * 500;
        const px = vx * p;
        const py = -330 + vy * p + 1400 * p * p;
        return <circle key={i} cx={px} cy={py} r={10 + random(`rs${i}`) * 12} fill="#2a1d18" stroke="#ff7b2c" strokeWidth={3} />;
      })
    : null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {puffs}
      {power > 0.2 && <ellipse cx={0} cy={-330} rx={150} ry={50} fill="#ff6a1a" opacity={0.5 + 0.3 * Math.sin(t * 9)} />}
      <path d="M -700 0 L -230 -300 Q -170 -345 -110 -330 L -60 -315 L 0 -345 L 60 -318 L 110 -335 Q 170 -345 230 -300 L 700 0 Z"
        fill="#5d4c42" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d="M -230 -300 Q -150 -200 -260 -60 M 230 -300 Q 170 -180 280 -40 M 0 -330 Q 40 -200 -20 -40"
        stroke="#4a3b33" strokeWidth={14} fill="none" />
      {power > 0.5 && (
        <>
          <path d="M -60 -315 Q -90 -220 -160 -120 Q -190 -60 -230 -10" stroke="#ff5a14" strokeWidth={16} fill="none" strokeLinecap="round" />
          <path d="M 70 -320 Q 110 -200 150 -120" stroke="#ff8a2a" strokeWidth={12} fill="none" strokeLinecap="round" />
        </>
      )}
      {rocks}
    </g>
  );
};

/** Ряд римских домов: охра, терракота, черепичные крыши. */
export const Houses: React.FC<{ y: number; dark?: number; seed?: string; xShift?: number }> = ({ y, dark = 0, seed = "h", xShift = 0 }) => {
  const walls = ["#E4B878", "#C8643B", "#EBD9B4", "#D98C4F", "#B85A35"];
  const houses = [];
  let x = -200 + (xShift % 1400);
  let i = 0;
  while (x < W + 300) {
    const w = 220 + random(`${seed}w${i}`) * 140;
    const h = 280 + random(`${seed}h${i}`) * 200;
    const c = walls[Math.floor(random(`${seed}c${i}`) * walls.length)];
    const col = random(`${seed}k${i}`) > 0.6;
    houses.push(
      <g key={i}>
        <rect x={x} y={y - h} width={w} height={h} fill={c} stroke={INK} strokeWidth={7} />
        <path d={`M ${x - 18} ${y - h} L ${x + w / 2} ${y - h - 70} L ${x + w + 18} ${y - h} Z`} fill="#A8402A" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={x + w * f} y1={y - h - 10} x2={x + w * f} y2={y - h - 45 * (1 - Math.abs(f - 0.5))} stroke="#7d2e1f" strokeWidth={4} />
        ))}
        <path d={`M ${x + w / 2 - 38} ${y} L ${x + w / 2 - 38} ${y - 110} Q ${x + w / 2} ${y - 160} ${x + w / 2 + 38} ${y - 110} L ${x + w / 2 + 38} ${y} Z`} fill="#3b2a22" stroke={INK} strokeWidth={6} />
        <rect x={x + 28} y={y - h + 50} width={46} height={58} fill="#3b2a22" stroke={INK} strokeWidth={5} />
        <rect x={x + w - 74} y={y - h + 50} width={46} height={58} fill="#3b2a22" stroke={INK} strokeWidth={5} />
        {col && [x + 12, x + w - 30].map((cx) => (
          <rect key={cx} x={cx} y={y - h + 130} width={18} height={h - 130} fill="#f3ece0" stroke={INK} strokeWidth={4} />
        ))}
      </g>,
    );
    x += w + 10;
    i++;
  }
  return <g style={dark > 0 ? { filter: `brightness(${1 - dark})` } : undefined}>{houses}</g>;
};

export const Street: React.FC<{ y: number; ash?: number }> = ({ y, ash = 0 }) => (
  <g>
    <rect x={0} y={y} width={W} height={H - y} fill="#A8957C" />
    {Array.from({ length: 60 }, (_, i) => (
      <ellipse key={i} cx={random(`sx${i}`) * W} cy={y + 30 + random(`sy${i}`) * (H - y - 40)} rx={34} ry={14} fill="#968369" stroke="#7d6c56" strokeWidth={3} />
    ))}
    {ash > 0 && (
      <path d={`M 0 ${y - ash * 40} Q ${W * 0.3} ${y - ash * 70} ${W / 2} ${y - ash * 50} T ${W} ${y - ash * 60} L ${W} ${H} L 0 ${H} Z`}
        fill="#8e8a84" opacity={Math.min(1, ash * 1.4)} />
    )}
  </g>
);

/** Падающий пепел и пемза. density 0..1 */
export const Fallout: React.FC<{ t: number; density: number; pumice?: boolean }> = ({ t, density, pumice = true }) => {
  const n = Math.round(160 * density);
  const ash = Array.from({ length: n }, (_, i) => {
    const sp = 180 + random(`as${i}`) * 220;
    const y = ((random(`ay${i}`) * H + t * sp) % (H + 40)) - 20;
    const x = (random(`ax${i}`) * W + Math.sin(t + i) * 20 + t * 30) % W;
    return <circle key={i} cx={x} cy={y} r={2 + random(`ar${i}`) * 4} fill="#d9d4cc" opacity={0.75} />;
  });
  const stones = pumice
    ? Array.from({ length: Math.round(26 * density) }, (_, i) => {
        const sp = 700 + random(`ps${i}`) * 500;
        const y = ((random(`py${i}`) * H + t * sp) % (H + 200)) - 100;
        const x = random(`px${i}`) * W;
        const r = 10 + random(`pr${i}`) * 16;
        return (
          <g key={`p${i}`} transform={`translate(${x} ${y}) rotate(${t * 200 + i * 40})`}>
            <path d={`M ${-r} 0 L ${-r * 0.4} ${-r} L ${r * 0.7} ${-r * 0.7} L ${r} ${r * 0.2} L ${r * 0.2} ${r} L ${-r * 0.8} ${r * 0.7} Z`}
              fill="#e2dccd" stroke={INK} strokeWidth={4} />
            <circle cx={-r * 0.2} cy={-r * 0.1} r={2.5} fill="#a79f8e" />
            <circle cx={r * 0.3} cy={r * 0.3} r={2} fill="#a79f8e" />
          </g>
        );
      })
    : null;
  return <g>{ash}{stones}</g>;
};

/** Горожанин в тунике (массовка). */
export const Person: React.FC<{ x: number; y: number; s: number; color: string; t: number; phase: number; run?: boolean; flip?: boolean; hair?: string }> = ({ x, y, s, color, t, phase, run = true, flip, hair = "#2e1f17" }) => {
  const sw = run ? Math.sin(t * 13 + phase) : Math.sin(t * 2 + phase) * 0.1;
  const bob = run ? -Math.abs(Math.sin(t * 13 + phase)) * 10 : 0;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={0} rx={70} ry={12} fill="rgba(0,0,0,0.2)" />
      {[-1, 1].map((d) => (
        <g key={d} transform={`rotate(${d * sw * 30} 0 -150)`}>
          <rect x={-14 + d * 16} y={-150} width={28} height={145} rx={12} fill="#E2B48C" stroke={INK} strokeWidth={6} />
          <ellipse cx={d * 16 + 8} cy={-6} rx={24} ry={11} fill="#6b4a2f" stroke={INK} strokeWidth={5} />
        </g>
      ))}
      <path d="M -62 -330 L 62 -330 L 80 -130 L -80 -130 Z" fill={color} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <line x1={-70} y1={-200} x2={70} y2={-200} stroke={INK} strokeWidth={6} />
      {[-1, 1].map((d) => (
        <g key={d} transform={`rotate(${-d * sw * 40 + (run ? -40 * d : 0)} ${d * 58} -310)`}>
          <line x1={d * 58} y1={-310} x2={d * 80} y2={-190} stroke={INK} strokeWidth={34} strokeLinecap="round" />
          <line x1={d * 58} y1={-310} x2={d * 80} y2={-190} stroke="#E2B48C" strokeWidth={22} strokeLinecap="round" />
        </g>
      ))}
      <circle cx={0} cy={-395} r={70} fill="#E2B48C" stroke={INK} strokeWidth={7} />
      <path d="M -70 -400 Q -70 -475 0 -472 Q 70 -475 70 -400 Q 30 -440 -70 -400 Z" fill={hair} stroke={INK} strokeWidth={6} />
      <circle cx={-24} cy={-392} r={14} fill="#fff" stroke={INK} strokeWidth={4} />
      <circle cx={24} cy={-392} r={14} fill="#fff" stroke={INK} strokeWidth={4} />
      <circle cx={-22} cy={-392} r={5} fill={INK} />
      <circle cx={26} cy={-392} r={5} fill={INK} />
      <ellipse cx={0} cy={-350} rx={11} ry={15} fill="#5a1616" stroke={INK} strokeWidth={4} />
    </g>
  );
};

export const Boat: React.FC<{ x: number; y: number; s: number; t: number; phase: number }> = ({ x, y, s, t, phase }) => (
  <g transform={`translate(${x} ${y + Math.sin(t * 2 + phase) * 8}) rotate(${Math.sin(t * 1.6 + phase) * 5}) scale(${s})`}>
    <path d="M -150 0 L 150 0 L 110 60 L -110 60 Z" fill="#7a4a2a" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <line x1={0} y1={0} x2={0} y2={-230} stroke={INK} strokeWidth={10} />
    <path d="M 6 -220 Q 120 -130 6 -30 Z" fill="#efe6d2" stroke={INK} strokeWidth={7} />
    <path d="M -100 -10 L -100 -40 M -60 -10 L -60 -40" stroke={INK} strokeWidth={5} />
  </g>
);

export const Amphora: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -20 -200 L 20 -200 L 22 -170 Q 80 -140 70 -60 Q 55 0 0 20 Q -55 0 -70 -60 Q -80 -140 -22 -170 Z" fill="#C2693E" stroke={INK} strokeWidth={7} />
    <path d="M -22 -165 Q -60 -175 -48 -130 M 22 -165 Q 60 -175 48 -130" stroke={INK} strokeWidth={7} fill="none" />
    <path d="M -55 -90 Q 0 -75 55 -90" stroke="#8e4527" strokeWidth={6} fill="none" />
  </g>
);

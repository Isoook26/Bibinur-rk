import React from "react";
import { Pose } from "../types";

const INK = "#24201c";
const SKIN = "#F3C9A2";
const HOODIE = "#F5C21B";
const HOODIE_DARK = "#D9A60E";
const JEANS = "#3F5FA8";
const HAIR = "#6B3F1D";

type Props = { x: number; y: number; scale?: number; pose?: Pose; t: number; flip?: boolean; skin?: string; blueLips?: boolean };

/** Главный герой: жёлтая худи, джинсы. Начало координат — между стоп. */
export const Hero: React.FC<Props> = ({ x, y, scale = 1, pose = "idle", t, flip, skin = SKIN, blueLips }) => {
  const run = pose === "run";
  const swing = run ? Math.sin(t * 14) : 0;
  const bob = run ? Math.abs(Math.sin(t * 14)) * -14 : Math.sin(t * 3) * 3;
  const shiver = pose === "scared" ? Math.sin(t * 60) * 2.2 : 0;
  const blink = (t % 3.1) < 0.12;
  const scared = pose === "scared" || pose === "mouth" || run;

  const leg = (side: number, ang: number) => (
    <g transform={`rotate(${ang} ${side * 26} -205)`}>
      <rect x={side * 26 - 24} y={-210} width={48} height={190} rx={18} fill={JEANS} stroke={INK} strokeWidth={6} />
      <ellipse cx={side * 26 + 10} cy={-14} rx={40} ry={20} fill="#2d2d2d" stroke={INK} strokeWidth={6} />
    </g>
  );

  // руки: [плечо -> кисть]
  const arms: Record<Pose, [number, number][]> = {
    idle: [[-108, -232], [108, -232]],
    scared: [[-125, -470], [125, -470]],
    mouth: [[-20, -415], [110, -240]],
    run: [[-60 - swing * 55, -260 + Math.abs(swing) * 20], [60 + swing * 55, -260 + Math.abs(swing) * 20]],
  };
  const [l, r] = arms[pose];
  const arm = (sx: number, hx: number, hy: number, key: string) => (
    <g key={key}>
      <path d={`M ${sx} -350 Q ${(sx + hx) / 2 + (sx < 0 ? -25 : 25)} ${(-350 + hy) / 2} ${hx} ${hy}`}
        stroke={INK} strokeWidth={50} fill="none" strokeLinecap="round" />
      <path d={`M ${sx} -350 Q ${(sx + hx) / 2 + (sx < 0 ? -25 : 25)} ${(-350 + hy) / 2} ${hx} ${hy}`}
        stroke={HOODIE} strokeWidth={38} fill="none" strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={22} fill={skin} stroke={INK} strokeWidth={6} />
    </g>
  );

  const eyeR = scared ? 30 : 25;
  const pupR = scared ? 8 : 11;
  const look = run ? 6 : 0;

  return (
    <g transform={`translate(${x + shiver} ${y + bob}) scale(${flip ? -scale : scale} ${scale})`}>
      <ellipse cx={0} cy={0} rx={110} ry={18} fill="rgba(0,0,0,0.25)" />
      {leg(-1, swing * 28)}
      {leg(1, -swing * 28)}
      {/* туловище-худи */}
      <path d="M -88 -385 Q -100 -300 -98 -195 L 98 -195 Q 100 -300 88 -385 Q 0 -410 -88 -385 Z"
        fill={HOODIE} stroke={INK} strokeWidth={7} />
      <path d="M -60 -270 L 60 -270 L 50 -205 L -50 -205 Z" fill={HOODIE_DARK} stroke={INK} strokeWidth={5} />
      <line x1={-18} y1={-380} x2={-22} y2={-320} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <line x1={18} y1={-380} x2={22} y2={-320} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      {/* капюшон за головой */}
      <path d="M -95 -400 Q 0 -350 95 -400 Q 70 -440 0 -440 Q -70 -440 -95 -400 Z" fill={HOODIE_DARK} stroke={INK} strokeWidth={6} />
      {pose !== "mouth" && arm(-88, l[0], l[1], "l")}
      {arm(88, r[0], r[1], "r")}
      {/* голова */}
      <g transform="translate(0 -500)">
        <circle cx={0} cy={0} r={98} fill={skin} stroke={INK} strokeWidth={7} />
        <circle cx={-96} cy={10} r={18} fill={skin} stroke={INK} strokeWidth={6} />
        <circle cx={96} cy={10} r={18} fill={skin} stroke={INK} strokeWidth={6} />
        <path d="M -98 -10 Q -110 -95 -40 -105 L -30 -128 L -5 -102 L 15 -130 L 35 -100 L 70 -115 L 70 -85 Q 110 -60 98 -10 Q 60 -60 0 -62 Q -60 -60 -98 -10 Z"
          fill={HAIR} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {/* глаза */}
        {[-38, 38].map((ex) => (
          <g key={ex}>
            {blink ? (
              <line x1={ex - 20} y1={8} x2={ex + 20} y2={8} stroke={INK} strokeWidth={6} strokeLinecap="round" />
            ) : (
              <>
                <circle cx={ex} cy={8} r={eyeR} fill="#fff" stroke={INK} strokeWidth={6} />
                <circle cx={ex + look} cy={8} r={pupR} fill={INK} />
              </>
            )}
            <path d={scared ? `M ${ex - 22} ${-38} Q ${ex} ${-50} ${ex + 22} ${-40}` : `M ${ex - 20} ${-28} L ${ex + 20} ${-30}`}
              stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        ))}
        {/* рот */}
        {pose === "mouth" ? null : scared ? (
          <ellipse cx={0} cy={58} rx={18} ry={24} fill={blueLips ? "#4b3f8f" : "#7a1f1f"} stroke={blueLips ? "#2d2463" : INK} strokeWidth={blueLips ? 9 : 5} />
        ) : (
          <path d="M -20 52 Q 0 66 20 52" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
        )}
        {pose === "scared" && (
          <path d="M 82 -40 Q 92 -20 82 -10 Q 72 -20 82 -40 Z" fill="#9fd8ff" stroke={INK} strokeWidth={3} />
        )}
        {/* мокрая ткань у рта */}
        {pose === "mouth" && (
          <g>
            <path d="M -62 30 Q 0 20 62 30 L 58 92 Q 0 106 -58 92 Z" fill="#e9eef2" stroke={INK} strokeWidth={6} />
            <path d="M -40 50 Q 0 44 40 50 M -40 72 Q 0 66 40 72" stroke="#9fb6c6" strokeWidth={4} fill="none" />
            <circle cx={-30} cy={100} r={6} fill="#9fd8ff" />
          </g>
        )}
      </g>
      {pose === "mouth" && (
        <g>
          <path d="M -88 -350 Q -110 -300 -60 -430" stroke={INK} strokeWidth={50} fill="none" strokeLinecap="round" />
          <path d="M -88 -350 Q -110 -300 -60 -430" stroke={HOODIE} strokeWidth={38} fill="none" strokeLinecap="round" />
          <circle cx={-50} cy={-440} r={22} fill={skin} stroke={INK} strokeWidth={6} />
        </g>
      )}
    </g>
  );
};

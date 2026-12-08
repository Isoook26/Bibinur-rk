import React from "react";
import { interpolate, spring } from "remotion";
import { Line, Timings, W, Word } from "../types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const YELLOW = "#FFD21F";
const RED = "#FF3B30";

/** Значение ключа (timer/gauge) в момент t: линейно между фразами, где он задан. */
export function keyed(lines: Line[], key: "timer" | "gauge", t: number): number | null {
  const pts = lines.filter((l) => typeof l[key] === "number").map((l) => [l.start, l[key] as number]);
  if (!pts.length || t < pts[0][0]) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  if (pts.length === 1) return ys[0];
  return interpolate(t, xs, ys, clamp);
}

/** Субтитры: 2–3 слова, текущее слово — жёлтое, ключевые — красные. */
export const Captions: React.FC<{ words: Word[]; lineIdx: number; t: number; fps: number; y: number }> = ({ words, lineIdx, t, fps, y }) => {
  const ws = words.filter((w) => w.line === lineIdx);
  if (!ws.length) return null;
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  for (const w of ws) {
    cur.push(w);
    if (cur.length === 3 || /[.,:;!?—]$/.test(w.w)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);
  // слишком короткие хвосты (1 слово) приклеиваем к предыдущему куску
  for (let i = chunks.length - 1; i > 0; i--) {
    if (chunks[i].length === 1 && chunks[i - 1].length < 4 && !/[.!?]$/.test(chunks[i - 1][chunks[i - 1].length - 1].w)) {
      chunks[i - 1] = chunks[i - 1].concat(chunks[i]);
      chunks.splice(i, 1);
    }
  }
  const chunk = [...chunks].reverse().find((c) => c[0].start <= t) ?? chunks[0];
  const active = [...chunk].reverse().find((w) => w.start <= t) ?? chunk[0];
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: y, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 26px" }}>
      {chunk.map((w, i) => {
        const pop = spring({ frame: Math.round((t - w.start) * fps), fps, config: { damping: 12, stiffness: 220 } });
        const shown = t >= w.start - 0.02;
        const color = w.hl ? RED : w === active ? YELLOW : "#fff";
        return (
          <span key={i} style={{
            fontFamily: "Mont", fontWeight: 900, fontSize: 86, lineHeight: 1.08, textTransform: "uppercase",
            color, WebkitTextStroke: "16px #000", paintOrder: "stroke fill",
            textShadow: "0 8px 0 rgba(0,0,0,0.55)",
            
            transform: `scale(${shown ? 0.85 + 0.15 * pop : 0.92})`,
            display: "inline-block",
          }}>{w.w.replace(/ —$/, "")}</span>
        );
      })}
    </div>
  );
};

export const TimerPill: React.FC<{ value: number | null; t: number; format: "seconds" | "hours" }> = ({ value, t, format }) => {
  if (value === null) return null;
  let urgent: boolean;
  let txt: string;
  if (format === "hours") {
    // value — часы; показываем ЧЧ:ММ, минуты «бегут»
    const m = Math.max(0, Math.floor(value * 60));
    urgent = value <= 12;
    txt = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  } else {
    const s = Math.max(0, Math.ceil(value));
    urgent = s <= 10;
    txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  const k = urgent ? 1 + 0.06 * Math.max(0, Math.sin(t * 9)) : 1;
  return (
    <div style={{ position: "absolute", top: 120, left: 0, width: W, display: "flex", justifyContent: "center" }}>
      <div style={{
        transform: `scale(${k})`, display: "flex", alignItems: "center", gap: 18, padding: "14px 40px 14px 28px",
        background: urgent ? RED : "#111", border: "6px solid #000", borderRadius: 60,
        boxShadow: "0 10px 0 rgba(0,0,0,0.45)",
      }}>
        <svg width={56} height={66} viewBox="0 0 56 66">
          <path d="M6 4 H50 M6 62 H50 M12 4 C12 26 44 30 44 33 C44 36 12 40 12 62 M44 4 C44 26 12 30 12 33 C12 36 44 40 44 62"
            stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M20 54 L36 54 L28 44 Z" fill={YELLOW} />
        </svg>
        <span style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 84, color: "#fff", letterSpacing: 2 }}>{txt}</span>
      </div>
    </div>
  );
};

/** Прибор-шкала (вместо дозиметра — любой показатель серии). */
export const Gauge: React.FC<{ value: number | null; label: string; t: number }> = ({ value, label, t }) => {
  if (value === null || !label) return null;
  const v = Math.min(1, Math.max(0, value + Math.sin(t * 23) * 0.015));
  const ang = -90 + v * 180;
  return (
    <div style={{ position: "absolute", top: 110, left: 36, width: 250, height: 190, background: "#f1ead9", border: "6px solid #000", borderRadius: 26, boxShadow: "0 10px 0 rgba(0,0,0,0.45)" }}>
      <svg width={238} height={130} viewBox="-120 -110 240 130" style={{ position: "absolute", left: 0, top: 6 }}>
        {[["#3fb950", -180, -120], ["#f2c21b", -120, -60], ["#ff3b30", -60, 0]].map(([c, a, b]) => {
          const r = 88;
          const p = (deg: number) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
          const [x1, y1] = p(a as number);
          const [x2, y2] = p(b as number);
          return <path key={c as string} d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`} stroke={c as string} strokeWidth={22} fill="none" />;
        })}
        <g transform={`rotate(${ang})`}>
          <line x1={0} y1={0} x2={0} y2={-84} stroke="#111" strokeWidth={8} strokeLinecap="round" />
        </g>
        <circle r={14} fill="#111" />
      </svg>
      <div style={{ position: "absolute", bottom: 12, width: "100%", textAlign: "center", fontFamily: "Mont", fontWeight: 900, fontSize: 34, color: "#111" }}>{label}</div>
    </div>
  );
};

/** Термометр: value 0..1 -> range[0]..range[1] градусов. */
export const Thermo: React.FC<{ value: number | null; label: string; range: [number, number]; t: number }> = ({ value, label, range, t }) => {
  if (value === null) return null;
  const v = Math.min(1, Math.max(0, value));
  const deg = range[0] + (range[1] - range[0]) * v;
  const hot = deg >= 39;
  const fill = 20 + v * 150;
  return (
    <div style={{ position: "absolute", top: 110, left: 36, width: 250, height: 190, background: "#f1ead9", border: "6px solid #000", borderRadius: 26, boxShadow: "0 10px 0 rgba(0,0,0,0.45)" }}>
      <svg width={70} height={178} viewBox="0 0 70 178" style={{ position: "absolute", left: 10, top: 4 }}>
        <rect x={22} y={6} width={26} height={140} rx={13} fill="#fff" stroke="#111" strokeWidth={5} />
        <rect x={29} y={146 - fill * 0.8} width={12} height={fill * 0.8} fill={hot ? "#ff3b30" : "#ff8a3d"} />
        <circle cx={35} cy={150} r={22} fill={hot ? "#ff3b30" : "#ff8a3d"} stroke="#111" strokeWidth={5} />
      </svg>
      <div style={{ position: "absolute", left: 84, top: 26, fontFamily: "Mont", fontWeight: 900, fontSize: 52, color: hot ? RED : "#111",
        transform: `scale(${hot ? 1 + 0.04 * Math.max(0, Math.sin(t * 8)) : 1})`, transformOrigin: "left center" }}>
        {deg.toFixed(1).replace(".", ",")}°
      </div>
      <div style={{ position: "absolute", left: 84, bottom: 26, fontFamily: "Mont", fontWeight: 900, fontSize: 36, color: "#111" }}>{label}</div>
    </div>
  );
};

/** Финальная плашка после голоса: ответ на «крючок» из начала. */
export const Outro: React.FC<{ text: string; lt: number; fps: number }> = ({ text, lt, fps }) => {
  const s = spring({ frame: Math.round(lt * fps), fps, config: { damping: 12, stiffness: 160 } });
  const [head, ...rest] = text.split("?");
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1390, display: "flex", justifyContent: "center" }}>
      <div style={{ transform: `scale(${0.7 + 0.3 * s}) rotate(-2deg)`, background: "#FFD21F", border: "7px solid #000", borderRadius: 24,
        padding: "22px 34px", textAlign: "center", boxShadow: "0 12px 0 rgba(0,0,0,0.5)" }}>
        <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 46, color: "#111" }}>{head}{rest.length ? "?" : ""}</div>
        {rest.length > 0 && <div style={{ fontFamily: "Mont", fontWeight: 800, fontSize: 40, lineHeight: 1.15, color: "#111", marginTop: 8 }}>{rest.join("?").trim()}</div>}
      </div>
    </div>
  );
};

export const SceneCounter: React.FC<{ n: number; total: number }> = ({ n, total }) => (
  <div style={{ position: "absolute", right: 36, top: 140, background: RED, border: "5px solid #000", borderRadius: 18, padding: "4px 18px", fontFamily: "Mont", fontWeight: 900, fontSize: 40, color: "#fff" }}>
    {n}/{total}
  </div>
);

export const RuleCard: React.FC<{ n: number; text: string; lt: number; fps: number }> = ({ n, text, lt, fps }) => {
  const s = spring({ frame: Math.round(lt * fps), fps, config: { damping: 11, stiffness: 160 } });
  const stamp = interpolate(lt, [0.5, 0.65], [2.2, 1], clamp);
  return (
    <div style={{ position: "absolute", top: 330, left: 0, width: W, display: "flex", justifyContent: "center" }}>
      <div style={{
        position: "relative", transform: `translateY(${(1 - s) * -400}px) rotate(-3deg)`, background: "#F3E6C4", border: "6px solid #000",
        padding: "22px 46px 28px", maxWidth: 820, textAlign: "center", boxShadow: "0 14px 0 rgba(0,0,0,0.45)",
      }}>
        <div style={{ fontFamily: "Mont", fontWeight: 800, fontSize: 34, letterSpacing: 4, color: "#6d5a3d" }}>ПРАВИЛО №{n}</div>
        <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 64, lineHeight: 1.05, color: "#1b1712" }}>{text}</div>
        {lt > 0.5 && (
          <div style={{
            position: "absolute", right: -40, bottom: -36, transform: `rotate(-18deg) scale(${stamp})`, border: `7px solid ${RED}`, color: RED,
            borderRadius: 999, padding: "8px 22px", fontFamily: "Mont", fontWeight: 900, fontSize: 36, background: "rgba(243,230,196,0.85)",
          }}>ВАЖНО</div>
        )}
      </div>
    </div>
  );
};

export const Handle: React.FC<{ text: string }> = ({ text }) =>
  text ? (
    <div style={{ position: "absolute", left: 36, bottom: 40, fontFamily: "Mont", fontWeight: 800, fontSize: 32, color: "rgba(255,255,255,0.75)", WebkitTextStroke: "6px rgba(0,0,0,0.6)", paintOrder: "stroke fill" }}>
      {text}
    </div>
  ) : null;

export type { Timings };

// ---------------- стиль noir (психология) ----------------
const NOIR_RED = "#ff4757";

/** Субтитры noir: 1–2 слова, строчные, спокойный белый; ключевые слова — красные. */
const SPEAKERS: Record<string, [string, string]> = {
  she: ["ОНА", "#ff9db0"], he: ["САША", "#9cc2ff"], friend: ["ПОДРУГА", "#7fe0c8"], narrator: ["ЗА КАДРОМ", "#b9bcc8"],
};

export const NoirCaptions: React.FC<{ words: Word[]; lineIdx: number; t: number; fps: number; y: number; who?: string }> = ({ words, lineIdx, t, fps, y, who }) => {
  const ws = words.filter((w) => w.line === lineIdx);
  if (!ws.length) return null;
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  for (const w of ws) {
    cur.push(w);
    if (cur.length === 2 || /[.,:;!?»—]$/.test(w.w)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);
  const chunk = [...chunks].reverse().find((c) => c[0].start <= t + 0.02) ?? chunks[0];
  const k = spring({ frame: Math.round((t - chunk[0].start) * fps), fps, config: { damping: 18, stiffness: 200 } });
  const sp = who ? SPEAKERS[who] : undefined;
  return (
    <>
    {sp && (
      <div style={{ position: "absolute", left: 0, width: W, top: y - 56, textAlign: "center", fontFamily: "Mont", fontWeight: 800,
        fontSize: 28, letterSpacing: 6, color: sp[1], textShadow: "0 2px 12px rgba(0,0,0,0.9)" }}>{sp[0]}</div>
    )}
    <div style={{ position: "absolute", left: 60, right: 60, top: y, display: "flex", justifyContent: "center", gap: 20,
      opacity: Math.min(1, k * 1.4), transform: `translateY(${(1 - k) * 18}px)` }}>
      {chunk.map((w, i) => (
        <span key={i} style={{
          fontFamily: "Mont", fontWeight: 700, fontSize: 64, lineHeight: 1.1, textTransform: "lowercase",
          color: w.hl ? NOIR_RED : "#fff", opacity: t >= w.start - 0.03 ? 1 : 0.35,
          textShadow: "0 4px 24px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.8)",
        }}>{w.w.replace(/ —$/, "").replace(/[«»]/g, "")}</span>
      ))}
    </div>
    </>
  );
};

/** Заголовок-хук: маленький кикер и две строки, вторая красная. Показ на первых фразах. */
export const TitleHeader: React.FC<{ kicker: string; title: string; t: number; until: number; fps: number }> = ({ kicker, title, t, until, fps }) => {
  if (!title || t > until + 0.5) return null;
  const [a, b = ""] = title.split("|");
  const inK = spring({ frame: Math.round(t * fps), fps, config: { damping: 20, stiffness: 160 } });
  const out = Math.max(0, Math.min(1, (until + 0.5 - t) / 0.5));
  const line = Math.max(0, Math.min(1, (t - 0.25) / 0.5));
  return (
    <>
    <div style={{ position: "absolute", top: 0, left: 0, width: W, height: 460, opacity: out,
      background: "linear-gradient(rgba(8,9,12,0.95) 0%, rgba(8,9,12,0.85) 60%, rgba(8,9,12,0) 100%)" }} />
    <div style={{ position: "absolute", top: 120, left: 0, width: W, textAlign: "center", opacity: inK * out, transform: `translateY(${(1 - inK) * -20}px)` }}>
      {kicker && <div style={{ fontFamily: "Mont", fontWeight: 700, fontSize: 30, letterSpacing: 10, color: "#9a9daa", textTransform: "uppercase", marginBottom: 18 }}>{kicker}</div>}
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 58, lineHeight: 1.15, color: "#fff" }}>{a}</div>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 58, lineHeight: 1.15, color: NOIR_RED }}>{b}</div>
      <div style={{ margin: "18px auto 0", height: 6, width: 220 * line, background: NOIR_RED, borderRadius: 3 }} />
    </div>
    </>
  );
};

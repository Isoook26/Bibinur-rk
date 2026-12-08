import React from "react";
import { Easing, interpolate } from "remotion";
import { FigPose, Figure, FigureDefs, Hold, Mood } from "../noir/Figure";
import { SceneProps } from "../types";

// «Я уже выхожу»: звонок (разделённый экран) + фойе кинотеатра.
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.25, 1);
const RED = "#ff4757";
const GOLD = "#f2c460";
const FLOOR = 1240;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const pop = (lt: number, at = 0, dur = 0.35) => interpolate(lt, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
const fade = (lt: number, a: number, b: number) => interpolate(lt, [a, b], [0, 1], clamp);

type C = { x: number; dir: 1 | -1; pose: FigPose; mood: Mood; hold: Hold; vis: number };
const c = (x: number, dir: 1 | -1, pose: FigPose = "stand", mood: Mood = "neutral", hold: Hold = null, vis = 1): C => ({ x, dir, pose, mood, hold, vis });
const OFF = (x = -220): C => c(x, 1, "stand", "neutral", null, 0);

type Beat = { she: C; he: C; fr: C; fr2: C; cam: [number, number, number]; light: number; door: number };
const B = (she: C, he: C, fr: C = OFF(), fr2: C = OFF(), cam: [number, number, number] = [1, 540, 960], light = 1, door = 0): Beat =>
  ({ she, he, fr, fr2, cam, light, door });

const ASK = B(c(620, -1, "stand", "worried", "tickets"), c(330, 1, "stand", "neutral"));
const BEATS: Record<string, Beat> = {
  friends: B(c(620, -1, "stand", "neutral", "tickets"), OFF(), c(390, 1), c(210, 1)),
  friendsGo: B(c(620, -1, "stand", "neutral", "tickets"), OFF(), c(900, 1, "stand", "neutral", null, 0), c(900, 1, "stand", "neutral", null, 0)),
  arrive: B(c(620, -1, "stand", "worried", "tickets"), c(330, 1, "stand", "sad")),
  ask: ASK,
  admit: B(c(620, -1, "stand", "worried", "tickets"), c(330, 1, "stand", "sad")),
  why: B(c(620, -1, "stand", "angry", "tickets"), c(330, 1, "stand", "sad")),
  criticism: B(c(620, -1, "point", "angry", "tickets"), c(330, 1, "stand", "sad"), OFF(), OFF(), [1.08, 500, 980]),
  defense: B(c(650, -1, "stand", "worried", "tickets"), c(400, 1, "point", "angry"), OFF(), OFF(), [1.08, 540, 980]),
  defense2: B(c(660, -1, "arms", "angry", "tickets"), c(420, 1, "arms", "angry")),
  peek: B(c(660, 1, "stand", "neutral", "tickets"), c(420, 1, "arms", "neutral"), c(905, -1, "stand", "neutral"), OFF(), [1, 560, 960], 1, 1),
  contempt: B(c(660, 1, "stand", "smirk", "tickets"), c(420, 1, "stand", "sad"), c(905, -1, "stand", "worried"), OFF(), [1.1, 700, 960], 1, 1),
  notice: B(c(640, -1, "stand", "worried", "tickets"), c(420, 1, "stand", "sad")),
  wall: B(c(640, -1, "reach", "sad", "tickets"), c(420, -1, "phoneUp", "neutral"), OFF(), OFF(), [1.1, 520, 980], 0.8),
  narr: B(c(640, -1, "reach", "sad", "tickets"), c(420, -1, "phoneUp", "neutral"), OFF(), OFF(), [1, 540, 960], 0.45),
  rewind: ASK,
  redo1: B(c(620, -1, "stand", "worried", "tickets"), c(330, 1, "stand", "sad")),
  redo2: B(c(620, -1, "arms", "sad", "tickets"), c(330, 1, "stand", "neutral")),
  redo3: B(c(620, -1, "stand", "neutral", "ticket"), c(330, 1, "stand", "happy", "ticket")),
};
const ORDER = ["friends", "friendsGo", "arrive", "ask", "admit", "why", "criticism", "defense", "defense2", "peek", "contempt", "notice", "wall", "narr", "rewind", "redo1", "redo2", "redo3"];
const SPEAKER: Record<string, string> = { she: "she", he: "he", fr: "friend", frd: "friend", fr2: "" }; // ключ фигуры -> who
const HORSEMEN: [string, string][] = [["criticism", "КРИТИКА"], ["defense", "ЗАЩИТА"], ["contempt", "ПРЕЗРЕНИЕ"], ["notice", "СТЕНА"]];

// ---------------------------------------------------------------- общие детали
const Defs: React.FC = () => (
  <defs>
    <linearGradient id="vy-floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1a1416" />
      <stop offset="0.4" stopColor="#0d0b0d" />
      <stop offset="1" stopColor="#060607" />
    </linearGradient>
    <linearGradient id="vy-cone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffe2b0" stopOpacity={0.5} />
      <stop offset="1" stopColor="#ffe2b0" stopOpacity={0.02} />
    </linearGradient>
    <linearGradient id="vy-refl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity={0.2} />
      <stop offset="0.45" stopColor="#fff" stopOpacity={0} />
    </linearGradient>
    <mask id="vy-refl-mask" maskUnits="userSpaceOnUse" x={-600} y={FLOOR} width={2280} height={700}>
      <rect x={-600} y={FLOOR} width={2280} height={700} fill="url(#vy-refl)" />
    </mask>
    <radialGradient id="vy-hall" cx="0.5" cy="0.4" r="0.7">
      <stop offset="0" stopColor="#7d8fbf" />
      <stop offset="1" stopColor="#1c2233" />
    </radialGradient>
    <clipPath id="vy-door">
      <rect x={800} y={600} width={200} height={FLOOR - 600} />
    </clipPath>
  </defs>
);

const Pill: React.FC<{ text: string; x?: number; y: number; k: number; fill?: string; size?: number; dot?: boolean }> = ({ text, x = 540, y, k, fill = "#16181f", size = 36, dot = true }) => {
  if (k <= 0) return null;
  const w = text.length * size * 0.8 + (dot ? 110 : 70);
  const h = size * 2.2;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={Math.min(1, k)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} stroke={fill === "#16181f" ? "#3a3d48" : fill} strokeWidth={3} />
      {dot && <circle cx={-w / 2 + 42} cy={0} r={10} fill={fill === RED ? "#fff" : RED} />}
      <text x={dot ? 22 : 0} y={size * 0.36} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={size} letterSpacing={2} fill="#fff">{text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- звонок
const Street: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={0} y={0} width={1080} height={920} fill="#0d0e14" />
    {/* фасад кинотеатра */}
    <rect x={60} y={230} width={960} height={600} fill="#15141b" />
    <rect x={160} y={260} width={760} height={110} rx={14} fill="#221a12" stroke={GOLD} strokeWidth={4} />
    {Array.from({ length: 26 }, (_, i) => (
      <circle key={i} cx={180 + i * 28.8} cy={276} r={5} fill={GOLD} opacity={0.35 + 0.65 * ((Math.floor(t * 6) + i) % 3 === 0 ? 1 : 0.3)} />
    ))}
    <text x={540} y={345} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={62} letterSpacing={14} fill={GOLD}>КИНО</text>
    {/* афиши */}
    <rect x={110} y={420} width={170} height={250} rx={8} fill="#2b1520" stroke="#4a2a38" strokeWidth={4} />
    <circle cx={195} cy={520} r={46} fill={RED} opacity={0.75} />
    <rect x={800} y={420} width={170} height={250} rx={8} fill="#14202e" stroke="#2a3c52" strokeWidth={4} />
    <path d="M 815 650 L 870 540 L 905 600 L 930 560 L 960 650 Z" fill="#6fb3ff" opacity={0.6} />
    {/* стеклянные двери, тёплый свет */}
    <rect x={380} y={420} width={320} height={410} fill="#3a2d1c" />
    <rect x={380} y={420} width={320} height={410} fill="#ffd99a" opacity={0.18} />
    <line x1={540} y1={420} x2={540} y2={830} stroke="#15141b" strokeWidth={8} />
    <rect x={0} y={830} width={1080} height={90} fill="#0a0a0d" />
    <ellipse cx={540} cy={840} rx={420} ry={30} fill="#ffd99a" opacity={0.08} />
  </g>
);

const Room: React.FC = () => (
  <g>
    <rect x={0} y={920} width={1080} height={600} fill="#121319" />
    {/* окно с ночью */}
    <rect x={90} y={990} width={220} height={260} rx={8} fill="#0b1426" stroke="#2a2d38" strokeWidth={8} />
    <line x1={200} y1={990} x2={200} y2={1250} stroke="#2a2d38" strokeWidth={6} />
    <circle cx={260} cy={1040} r={18} fill="#e9edf5" opacity={0.7} />
    {/* шкаф */}
    <rect x={600} y={960} width={400} height={460} rx={8} fill="#1e1a17" stroke="#3a322b" strokeWidth={6} />
    <rect x={612} y={972} width={376} height={436} fill="#0e0c0b" />
    <line x1={620} y1={1000} x2={980} y2={1000} stroke="#5a5048" strokeWidth={6} />
    {[["#4b6a9c", 660], ["#8a3d3d", 730], ["#3d7a6b", 880], ["#6b6b75", 950]].map(([col, x], i) => (
      <g key={i}>
        <path d={`M ${x} 1000 L ${x} 1012`} stroke="#5a5048" strokeWidth={3} />
        <path d={`M ${Number(x) - 32} 1012 L ${Number(x) + 32} 1012 L ${Number(x) + 38} 1150 L ${Number(x) - 38} 1150 Z`} fill={col as string} />
      </g>
    ))}
    <rect x={0} y={1440} width={1080} height={80} fill="#0b0b0e" />
  </g>
);

const Call: React.FC<SceneProps> = ({ line, lt, t, talk = 0 }) => {
  const sheTalks = line.beat === "callShe";
  return (
    <g>
      <FigureDefs />
      {/* верх: она у кинотеатра */}
      <g>
        <Street t={t} />
        <Figure x={430} y={860} s={0.82} dir={1} pose="call" mood={sheTalks ? "worried" : "neutral"} woman hold="tickets" talk={sheTalks ? talk : 0} t={t} />
        <rect x={0} y={0} width={1080} height={920} fill="#000" opacity={sheTalks ? 0 : 0.45} />
        <Pill text="у кинотеатра" x={210} y={190} k={1} size={28} dot={false} />
      </g>
      <rect x={0} y={916} width={1080} height={8} fill="#000" />
      {/* низ: он дома, в носках */}
      <g>
        <Room />
        <Figure x={480} y={1440} s={0.82} dir={1} pose="call" mood="neutral" feetColor="#d9534f" hold="hoodie" talk={sheTalks ? 0 : talk} t={t + 0.7} />
        <rect x={0} y={924} width={1080} height={596} fill="#000" opacity={sheTalks ? 0.45 : 0} />
        <Pill text="он — ещё дома" x={210} y={985} k={1} size={28} dot={false} />
      </g>
      <Pill text="ДО СЕАНСА 10 МИНУТ" y={110} k={pop(lt + (sheTalks ? 0 : 1), 0.2)} fill={RED} size={32} />
    </g>
  );
};

// ---------------------------------------------------------------- фойе
const LobbyRoom: React.FC<{ light: number; door: number; t: number; inside?: React.ReactNode }> = ({ light, door, t, inside }) => (
  <g>
    <rect x={-600} y={-600} width={2280} height={3120} fill="#100d10" />
    {/* стена: тёмные панели */}
    {Array.from({ length: 10 }, (_, i) => (
      <rect key={i} x={-300 + i * 180} y={200} width={160} height={FLOOR - 220} rx={4} fill="#17131a" />
    ))}
    {/* афиши-лайтбоксы */}
    <g>
      <rect x={70} y={520} width={200} height={300} rx={10} fill="#2b1520" stroke="#ffd99a" strokeOpacity={0.4} strokeWidth={4} />
      <circle cx={170} cy={640} r={56} fill={RED} opacity={0.8} />
      <rect x={110} y={740} width={120} height={14} rx={7} fill="#ffd99a" opacity={0.6} />
      <rect x={330} y={520} width={200} height={300} rx={10} fill="#14202e" stroke="#ffd99a" strokeOpacity={0.4} strokeWidth={4} />
      <path d="M 345 800 L 410 670 L 450 740 L 480 700 L 515 800 Z" fill="#6fb3ff" opacity={0.65} />
      <rect x={370} y={560} width={120} height={14} rx={7} fill="#ffd99a" opacity={0.6} />
    </g>
    {/* дверь в зал */}
    <rect x={780} y={580} width={240} height={FLOOR - 580} fill="#0a080a" />
    <rect x={800} y={600} width={200} height={FLOOR - 600} fill="url(#vy-hall)" opacity={0.25 + 0.15 * Math.sin(t * 7) ** 2} />
    <g clipPath="url(#vy-door)">{inside}</g>
    {/* створки: левая открывается */}
    <rect x={800} y={600} width={100 * (1 - 0.82 * door)} height={FLOOR - 600} fill="#2a1e24" stroke="#3d2c34" strokeWidth={4} />
    <rect x={900} y={600} width={100} height={FLOOR - 600} fill="#2a1e24" stroke="#3d2c34" strokeWidth={4} />
    <rect x={880 - 82 * door} y={900} width={10} height={80} rx={5} fill={GOLD} opacity={0.7} />
    <rect x={910} y={900} width={10} height={80} rx={5} fill={GOLD} opacity={0.7} />
    {/* табло над дверью */}
    <rect x={820} y={500} width={160} height={60} rx={10} fill="#1d1418" stroke={GOLD} strokeWidth={3} />
    <text x={900} y={542} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={32} letterSpacing={4} fill={GOLD}>ЗАЛ 3</text>
    <text x={900} y={478} textAnchor="middle" fontFamily="Mont" fontWeight={700} fontSize={24} fill="#ffd99a" opacity={0.75}>сеанс 19:30</text>
    {/* пол и свет */}
    <rect x={-600} y={FLOOR} width={2280} height={1400} fill="url(#vy-floor)" />
    {[300, 760].map((cx) => (
      <g key={cx}>
        <ellipse cx={cx} cy={212} rx={26} ry={8} fill="#fff1d0" opacity={0.9 * light} />
        <path d={`M ${cx - 20} 212 L ${cx + 20} 212 L ${cx + 300} ${FLOOR + 50} L ${cx - 300} ${FLOOR + 50} Z`} fill="url(#vy-cone)" opacity={0.45 * light} />
        <ellipse cx={cx} cy={FLOOR + 36} rx={280} ry={44} fill="#ffe2b0" opacity={0.06 * light} />
      </g>
    ))}
    <rect x={-600} y={180} width={2280} height={24} fill="#0b090b" />
  </g>
);

/** Состояние героев в момент lt текущей фразы. */
function cast(beat: string, lt: number, dur: number, prevKey: string | null) {
  const cur = BEATS[beat];
  const prev = prevKey ? BEATS[prevKey] : cur;
  const kk = interpolate(lt, [0, 0.7], [0, 1], { ...clamp, easing: ease });
  const mix = (a: C, b: C, k: number, walkable = true): C & { walk: number } => ({
    ...b,
    x: lerp(a.x, b.x, k),
    vis: lerp(a.vis, b.vis, k),
    walk: walkable && Math.abs(a.x - b.x) > 20 && k > 0 && k < 1 ? 1 : 0,
  });
  let she = mix(prev.she, cur.she, kk);
  let he = mix(prev.he, cur.he, kk);
  let fr = mix(prev.fr, cur.fr, kk);
  let fr2 = mix(prev.fr2, cur.fr2, kk);
  let door = lerp(prev.door, cur.door, kk);

  if (beat === "friendsGo") { // друзья уходят в зал, дверь открывается и закрывается
    const k1 = interpolate(lt, [0.9, 2.7], [0, 1], { ...clamp, easing: ease });
    const k2 = interpolate(lt, [0.6, 2.5], [0, 1], { ...clamp, easing: ease });
    fr = { ...c(lerp(390, 905, k1), 1), walk: k1 > 0 && k1 < 1 ? 1 : 0, vis: 1 - fade(lt, 2.4, 2.9) };
    fr2 = { ...c(lerp(210, 905, k2), 1), walk: k2 > 0 && k2 < 1 ? 1 : 0, vis: 1 - fade(lt, 2.2, 2.7) };
    door = interpolate(lt, [1.4, 1.9, 2.9, 3.4], [0, 1, 1, 0], clamp);
    she = { ...she, dir: lt < 2.6 ? 1 : -1 };
    if (lt > dur + 0.1) she = { ...she, pose: "phoneUp", mood: "worried", hold: null };
  }
  if (beat === "arrive") { // вбегает слева, запыхавшись
    const k1 = interpolate(lt, [0, 1.0], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
    he = { ...cur.he, x: lerp(-160, 330, k1), walk: k1 < 1 ? 1.4 : 0, vis: 1 };
  }
  if (beat === "contempt" && lt > 2.4) fr = { ...fr, dir: 1 }; // подруга неловко отводит взгляд
  if (beat === "notice") {
    door = 1 - fade(lt, 0, 0.6);
    fr = { ...fr, vis: 1 - fade(lt, 0, 0.4) };
    if (lt > dur + 0.4) he = { ...he, pose: "phoneUp", mood: "neutral" };
  }
  if (beat === "rewind") { // перемотка назад к моменту «ты ещё дома был?»
    const k1 = interpolate(lt, [0.2, 2.4], [0, 1], { ...clamp, easing: ease });
    const W = BEATS.wall;
    he = { ...(k1 < 0.5 ? W.he : cur.he), x: lerp(W.he.x, cur.he.x, k1), walk: k1 > 0 && k1 < 1 ? 1.2 : 0, vis: 1 };
    she = { ...(k1 < 0.5 ? W.she : cur.she), x: lerp(W.she.x, cur.she.x, k1), walk: 0, vis: 1 };
  }
  if (beat === "redo3") {
    if (lt < 1.2) {
      she = { ...she, pose: "reach", hold: "tickets" };
      he = { ...he, hold: null };
    }
    const k1 = interpolate(lt, [dur + 0.5, dur + 3.2], [0, 1], { ...clamp, easing: ease });
    if (k1 > 0) { // идут в зал
      door = interpolate(lt, [dur + 0.3, dur + 0.9], [0, 1], clamp);
      he = { ...he, x: lerp(330, 880, k1), dir: 1, walk: k1 < 1 ? 1 : 0, vis: 1 - fade(lt, dur + 2.8, dur + 3.3) };
      she = { ...she, x: lerp(620, 920, k1), dir: 1, walk: k1 < 1 ? 1 : 0, vis: 1 - fade(lt, dur + 3.0, dur + 3.5) };
    }
  }
  return { she, he, fr, fr2, door };
}

const Recap: React.FC<{ lt: number }> = ({ lt }) => (
  <g>
    <rect width={1080} height={1920} fill="#000" opacity={0.55 * fade(lt, 0, 0.5)} />
    <text x={540} y={360} textAnchor="middle" fontFamily="Mont" fontWeight={700} fontSize={30} letterSpacing={8} fill="#9a9daa" opacity={fade(lt, 0.1, 0.5)}>ПО ГОТТМАНУ</text>
    <text x={540} y={440} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={54} fill="#fff" opacity={fade(lt, 0.2, 0.6)}>4 ВСАДНИКА <tspan fill={RED}>АПОКАЛИПСИСА</tspan></text>
    {HORSEMEN.map(([, name], i) => (
      <g key={name} transform={`translate(540 ${560 + i * 130}) scale(${pop(lt, 0.5 + i * 0.3)})`}>
        <rect x={-260} y={-50} width={520} height={100} rx={50} fill={i === 2 ? "#2a1015" : "#16181f"} stroke={i === 2 ? RED : "#f4f4f6"} strokeWidth={4} />
        <text x={-190} y={16} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={40} fill={i === 2 ? RED : "#9a9daa"}>{i + 1}</text>
        <text x={30} y={16} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={44} letterSpacing={2} fill={i === 2 ? RED : "#fff"}>{name}</text>
      </g>
    ))}
  </g>
);

const RewindFX: React.FC<{ lt: number; t: number }> = ({ lt, t }) => {
  const on = interpolate(lt, [0, 0.15, 2.4, 2.7], [0, 1, 1, 0], clamp);
  if (on <= 0) return null;
  return (
    <g opacity={on}>
      {Array.from({ length: 48 }, (_, i) => (
        <rect key={i} x={0} y={i * 40 + ((t * 900) % 40)} width={1080} height={3} fill="#fff" opacity={0.05} />
      ))}
      <rect x={0} y={(t * 1400) % 1920} width={1080} height={70} fill="#fff" opacity={0.08} />
      <g transform="translate(90 250)">
        <path d="M 0 0 L -40 26 L 0 52 Z M 44 0 L 4 26 L 44 52 Z" fill="#fff" />
        <text x={70} y={42} fontFamily="Mont" fontWeight={900} fontSize={44} letterSpacing={4} fill="#fff">ПЕРЕМОТКА</text>
      </g>
    </g>
  );
};

const Question: React.FC<{ lt: number }> = ({ lt }) => {
  const k = fade(lt, 0, 0.5);
  if (k <= 0) return null;
  const opts = ["опоздание", "«уже выхожу»", "насмешка при друзьях"];
  return (
    <g>
      <rect width={1080} height={1920} fill="#000" opacity={0.6 * k} />
      <g opacity={k}>
        <text x={540} y={430} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={58} fill="#fff">Что задело бы</text>
        <text x={540} y={500} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={58} fill={RED}>тебя сильнее?</text>
      </g>
      {opts.map((o, i) => (
        <g key={o} transform={`translate(540 ${640 + i * 130}) scale(${pop(lt, 0.4 + i * 0.25)})`}>
          <rect x={-400} y={-52} width={800} height={104} rx={52} fill="#16181f" stroke="#f4f4f6" strokeWidth={4} />
          <text x={-335} y={16} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={42} fill={RED}>{i + 1}</text>
          <text x={30} y={15} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={42} fill="#fff">{o}</text>
        </g>
      ))}
      <Pill text="ПИШИ В КОММЕНТАХ" y={1080} k={pop(lt, 1.4) * (1 + 0.04 * Math.sin(lt * 5))} fill={RED} size={38} dot={false} />
    </g>
  );
};

const PhoneCard: React.FC<{ lt: number }> = ({ lt }) => {
  const k = pop(lt, 0, 0.3);
  return (
    <g transform={`translate(300 560) scale(${0.85 * k})`} opacity={Math.min(1, k)}>
      <rect x={-170} y={-260} width={340} height={520} rx={44} fill="#0b0c10" stroke="#3a3d48" strokeWidth={6} />
      <rect x={-150} y={-236} width={300} height={472} rx={30} fill="#141826" />
      <text y={-80} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={112} fill="#fff">19:40</text>
      <text y={-20} textAnchor="middle" fontFamily="Mont" fontWeight={600} fontSize={26} fill="#9a9daa">вторник</text>
      <rect x={-130} y={40} width={260} height={120} rx={22} fill="#20263a" />
      <text y={92} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={28} fill={RED}>Сеанс начался</text>
      <text y={130} textAnchor="middle" fontFamily="Mont" fontWeight={800} fontSize={28} fill="#fff">в 19:30</text>
    </g>
  );
};

const Lobby: React.FC<SceneProps> = ({ line, lt, t, talk = 0 }) => {
  const beat = line.beat ?? "friends";
  const dur = line.end - line.start;
  const i = ORDER.indexOf(beat);
  const prevKey = i > 0 ? ORDER[i - 1] : null;
  const cur = BEATS[beat];
  const prev = prevKey ? BEATS[prevKey] : cur;
  const kk = interpolate(lt, [0, 0.8], [0, 1], { ...clamp, easing: ease });
  const zoom = lerp(prev.cam[0], cur.cam[0], kk);
  const fx = lerp(prev.cam[1], cur.cam[1], kk);
  const fy = lerp(prev.cam[2], cur.cam[2], kk);
  const light = lerp(prev.light, cur.light, kk);
  const { she, he, fr, fr2, door } = cast(beat, lt, dur, prevKey);
  const lobbyFeet = "#2a2c34";

  const fig = (p: C & { walk: number }, extra: Partial<React.ComponentProps<typeof Figure>>, key: string, phase = 0) =>
    p.vis > 0.01 ? (
      <g key={key} opacity={p.vis}>
        <Figure x={p.x} y={FLOOR} dir={p.dir} pose={p.pose} mood={p.mood} hold={p.hold} walk={p.walk} t={t + phase}
          talk={line.who === SPEAKER[key] ? talk : 0} {...extra} />
      </g>
    ) : null;
  const friendInDoor = beat === "peek" || beat === "contempt" || beat === "notice";
  const people = (
    <>
      {!friendInDoor && fig(fr2, { top: "dark", feetColor: lobbyFeet }, "fr2", 0.4)}
      {!friendInDoor && fig(fr, { woman: true, dress: "teal", hair: "pony" }, "fr", 2.1)}
      {fig(he, { top: "jacket", feetColor: lobbyFeet }, "he", 0.9)}
      {fig(she, { woman: true }, "she", 1.6)}
    </>
  );
  const inside = friendInDoor ? fig(fr, { woman: true, dress: "teal", hair: "pony" }, "frd", 2.1) : null;

  // ярлыки «всадников»
  const earnedAt = (b: string) => {
    const bi = ORDER.indexOf(b);
    if (i > bi) return true;
    if (i < bi) return false;
    if (b === "notice") return lt > dur + 0.5;
    return lt >= (line.tagAt ?? 0);
  };
  const showRail = i >= ORDER.indexOf("criticism") && i <= ORDER.indexOf("wall");
  const earned = HORSEMEN.filter(([b]) => earnedAt(b));
  const bigTag = (() => {
    if (beat === "notice" && lt > dur + 0.5) return { text: "СТЕНА", at: dur + 0.5 };
    if (beat === "wall") return { text: "СТЕНА", at: -1 };
    if (line.tag && beat !== "wall") return { text: line.tag, at: line.tagAt ?? 0 };
    return null;
  })();

  return (
    <g>
      <Defs />
      <FigureDefs />
      <g transform={`translate(540 960) scale(${zoom}) translate(${-fx} ${-fy})`}>
        <LobbyRoom light={light} door={door} t={t} inside={inside} />
        <g mask="url(#vy-refl-mask)">
          <g transform={`translate(0 ${FLOOR * 2}) scale(1 -1)`}>{people}</g>
        </g>
        {people}
      </g>
      <rect width={1080} height={1920} fill="#000" opacity={interpolate(light, [0.4, 1], [0.4, 0], clamp)} />

      {beat === "friendsGo" && lt > dur + 0.1 && <PhoneCard lt={lt - dur - 0.1} />}
      {showRail && (
        <g>
          {earned.map(([, name], j) => {
            const w = name.length * 22 + 50;
            const xs = earned.map(([, n]) => n.length * 22 + 50 + 16);
            const total = xs.reduce((a, b) => a + b, 0) - 16;
            const x0 = 540 - total / 2 + xs.slice(0, j).reduce((a, b) => a + b, 0) + w / 2;
            const isRed = name === "ПРЕЗРЕНИЕ";
            return (
              <g key={name} transform={`translate(${x0} 250)`}>
                <rect x={-w / 2} y={-30} width={w} height={60} rx={30} fill={isRed ? "#2a1015" : "#16181f"} stroke={isRed ? RED : "#f4f4f6"} strokeWidth={3} />
                <text y={10} textAnchor="middle" fontFamily="Mont" fontWeight={900} fontSize={28} letterSpacing={1} fill={isRed ? RED : "#fff"}>{name}</text>
              </g>
            );
          })}
        </g>
      )}
      {bigTag && <Pill text={bigTag.text} y={400} k={bigTag.at < 0 ? 1 : pop(lt, bigTag.at)} fill={RED} size={44} />}
      {beat === "narr" && <Recap lt={lt} />}
      {beat === "rewind" && <RewindFX lt={lt} t={t} />}
      {(beat === "redo1" || beat === "redo2" || (beat === "redo3" && lt < dur + 0.3) || (beat === "rewind" && lt > 2.7)) && (
        <Pill text="ДРУГОЙ ОТВЕТ" y={250} k={beat === "rewind" ? pop(lt, 2.7) : 1} fill="#1f6f5f" size={34} />
      )}
      {beat === "redo3" && <Question lt={lt - dur - 0.4} />}
    </g>
  );
};

export const VYHOZHU_SCENES: Record<string, React.FC<SceneProps>> = {
  call: Call,
  lobby: Lobby,
};

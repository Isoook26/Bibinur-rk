export type Pose = "idle" | "scared" | "run" | "mouth";

export type Line = {
  text: string;
  scene: string;
  start: number;
  end: number;
  hl?: string[];
  sfx?: string;
  gauge?: number;
  timer?: number;
  pose?: Pose;
  rule?: string;
  boats?: boolean;
  inset?: "glass";
  focus?: "A" | "B";
  final?: boolean;
  poison?: boolean;
  // стиль noir
  beat?: string;
  tag?: string;
  bubble?: string;
  who?: string; // диалог: кто говорит
  tagAt?: number; // секунды от начала фразы до появления плашки
};

export type Word = { w: string; start: number; end: number; line: number; hl: boolean };

export type Timings = {
  slug: string;
  title: string;
  handle: string;
  sceneSet: string;
  style?: "survival" | "noir";
  kicker?: string;
  sfxVolume?: number;
  gaugeLabel: string;
  gaugeType?: "dial" | "thermo";
  gaugeRange?: [number, number] | null;
  timerFormat?: "seconds" | "hours";
  outro?: string;
  duration: number;
  env?: number[]; // громкость голоса по кадрам 0..1 — для губ
  lines: Line[];
  words: Word[];
};

/** Что получает каждая сцена. lt — секунды от начала текущей фразы, st — от начала сцены. */
export type SceneProps = { line: Line; lt: number; st: number; t: number; lineInScene: number; talk?: number };

export const W = 1080;
export const H = 1920;
export const FPS = 30;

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
};

export type Word = { w: string; start: number; end: number; line: number; hl: boolean };

export type Timings = {
  slug: string;
  title: string;
  handle: string;
  gaugeLabel: string;
  duration: number;
  lines: Line[];
  words: Word[];
};

/** Что получает каждая сцена. lt — секунды от начала текущей фразы, st — от начала сцены. */
export type SceneProps = { line: Line; lt: number; st: number; t: number; lineInScene: number };

export const W = 1080;
export const H = 1920;
export const FPS = 30;

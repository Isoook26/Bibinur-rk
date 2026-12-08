import React from "react";
import { SceneProps } from "../types";
import { FLU_SCENES } from "./spanishflu";
import { GOTTMAN_SCENES } from "./gottman";
import { VYHOZHU_SCENES } from "./vyhozhu";
import { POMPEII_SCENES } from "./pompeii";

/** Наборы сцен по эпизодам. Новая тема = новый файл src/scenes/<slug>.tsx + строка здесь. */
export const SCENE_SETS: Record<string, Record<string, React.FC<SceneProps>>> = {
  pompeii: POMPEII_SCENES,
  spanishflu: FLU_SCENES,
  gottman: GOTTMAN_SCENES,
  vyhozhu: VYHOZHU_SCENES,
};

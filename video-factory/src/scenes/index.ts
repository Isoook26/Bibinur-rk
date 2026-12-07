import React from "react";
import { SceneProps } from "../types";
import { POMPEII_SCENES } from "./pompeii";

/** Все сцены, доступные в episode.json. Новая тема = новый файл сцен + добавить сюда. */
export const SCENES: Record<string, React.FC<SceneProps>> = {
  ...POMPEII_SCENES,
};

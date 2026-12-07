import React from "react";
import { Composition } from "remotion";
import { Episode } from "./Episode";
import { EPISODES } from "./registry.generated";
import { FPS, H, W } from "./types";

export const Root: React.FC = () => (
  <>
    {EPISODES.map((t) => (
      <Composition key={t.slug} id={t.slug} component={Episode} width={W} height={H} fps={FPS}
        durationInFrames={Math.ceil(t.duration * FPS)} defaultProps={{ timings: t }} />
    ))}
  </>
);

import { continueRender, delayRender, staticFile } from "remotion";

// Montserrat 600–900, кириллица + латиница (цифры). Ждём загрузки до первого кадра.
const handle = delayRender("fonts");
const faces = (["600", "700", "800", "900"] as const).flatMap((w) => [
  new FontFace("Mont", `url(${staticFile(`fonts/montserrat-cyrillic-${w}-normal.woff2`)}) format("woff2")`, {
    weight: w, unicodeRange: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
  }),
  new FontFace("Mont", `url(${staticFile(`fonts/montserrat-latin-${w}-normal.woff2`)}) format("woff2")`, {
    weight: w, unicodeRange: "U+0000-00FF,U+2000-206F,U+2190-21FF",
  }),
]);
Promise.all(faces.map((f) => f.load()))
  .then((loaded) => {
    loaded.forEach((f) => document.fonts.add(f));
    continueRender(handle);
  })
  .catch((e) => {
    console.error(e);
    continueRender(handle);
  });

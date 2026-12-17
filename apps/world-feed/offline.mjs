import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const read = (s) => readFileSync("dist/" + s, "utf8");
const images = Object.fromEntries(
  readdirSync("dist/images").map((name) => [
    name.slice(0, -4),
    "data:image/jpeg;base64," +
      readFileSync("dist/images/" + name).toString("base64"),
  ]),
);
const clips = readdirSync("dist/video")
  .map(
    (file) =>
      '<script type="application/octet-stream" id="clip-' +
      file +
      '">' +
      readFileSync("dist/video/" + file).toString("base64") +
      "</script>",
  )
  .join("");
const js = read(
  "assets/" + readdirSync("dist/assets").find((s) => s.endsWith(".js")),
);
const css = read(
  "assets/" + readdirSync("dist/assets").find((s) => s.endsWith(".css")),
);
const html = read("index.html")
  .replace(/<script type="module"[^>]+><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]+>/, () => "<style>" + css + "</style>")
  .replace(
    "</body>",
    () => `${clips}<script type="module">window.__voyageImages=${JSON.stringify(images)};
${js.replace(/<\/script/gi, "<\\/script")}</script></body>`,
  );
writeFileSync("Worlds.html", html);

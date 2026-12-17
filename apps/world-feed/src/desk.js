import * as T from "three";
// Furniture is part of the courtyard's instanced geometry. The display is a live canvas texture.
export function buildDesk({ box, tube, ball, rod, flowers, tex, V }) {
  const x = -0.83,
    z = 7.9,
    dark = "#313638",
    wood = "#d29960",
    cream = "#f7eed6";
  const plank = (u, y, v, w, h, d, color, ...a) =>
    box(x + u, y, z + v, w, h, d, color, ...a);
  const round = (u, y, v, d, h, color) => tube(x + u, y, z + v, d, h, d, color);
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      round(i * 0.59, 0.357, j * 0.29, 0.045, 0.716, dark);
      round(i * 0.2, 0.215, 0.78 + j * 0.18, 0.03, 0.43, dark);
    }
  plank(0, 0.435, 0.78, 0.48, 0.05, 0.45, "#435349");
  plank(0, 0.72, 1.01, 0.47, 0.32, 0.035, "#435349");
  for (const i of [-1, 1]) round(i * 0.2, 0.57, 1.01, 0.024, 0.33, dark);
  plank(0, 0.725, 0, 1.38, 0.05, 0.78, "#815238");
  for (let i = 0; i < 8; i++)
    plank(
      0,
      0.758,
      -0.35 + i * 0.1,
      1.39,
      0.022,
      0.099,
      ["#ddaf7c", "#e0b785", "#e1b783"][i % 3],
    );
  flowers(x - 0.33, 0.77, z - 0.18, 0.28);
  for (let i = 0; i < 3; i++)
    plank(
      -0.445,
      0.789 + 0.035 * i,
      0.07,
      0.22,
      0.034,
      0.31,
      ["#964635", cream, "#39584d"][i],
      0,
      i * 0.13,
    );
  // Ceramic cup, handle, coffee.
  round(0.16, 0.777, -0.03, 0.17, 0.014, cream);
  round(0.16, 0.837, -0.03, 0.098, 0.11, cream);
  round(0.16, 0.893, -0.03, 0.087, 0.002, "#573323");
  for (let i = 0; i < 13; i++)
    ball(
      x + 0.208 + 0.033 * Math.sin((i * Math.PI) / 12),
      0.839 + 0.03 * Math.cos((i * Math.PI) / 12),
      z - 0.03,
      0.011,
      0.012,
      0.014,
      cream,
    );
  plank(0.24, 0.779, 0.211, 0.16, 0.018, 0.222, "#375549");
  plank(0.24, 0.791, 0.211, 0.151, 0.008, 0.209, cream);
  for (let i = 0; i < 11; i++)
    plank(0.24, 0.7955, 0.15 + i * 0.012, 0.111, 0.0006, 0.0009, "#998d7d");
  rod(
    V(x + 0.276, 0.803, z + 0.152),
    V(x + 0.292, 0.803, z + 0.279),
    0.008,
    dark,
  );
  // Laptop, keyboard, touchpad and hinge.
  const u = -0.095;
  plank(u, 0.778, 0.103, 0.368, 0.019, 0.25, "#a5a7a1");
  plank(u, 0.788, 0.182, 0.132, 0.002, 0.069, "#878c89");
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 14; i++)
      plank(
        u - 0.15 + 0.023 * i,
        0.79,
        0.012 + j * 0.025,
        0.021,
        0.004,
        0.022,
        dark,
      );
  plank(u, 0.907, -0.049, 0.373, 0.243, 0.014, dark, -0.22);
  const map = tex(800, 500, () => {});
  const panel = new T.MeshBasicMaterial({ map });
  plank(u, 0.907, -0.04, 0.353, 0.223, 0.002, panel, -0.22);
  return (text) => {
    const g = map.image.getContext("2d");
    g.fillStyle = "#203d39";
    g.fillRect(0, 0, 800, 500);
    g.fillStyle = "#f3c886";
    g.font = "bold 30px Georgia";
    g.fillText("Happy Cookie    /    01", 52, 71);
    g.fillRect(52, 105, 690, 2);
    g.fillStyle = "#f1eddd";
    g.font = "40px sans-serif";
    const chars = Array.from(text || "窗外的树，水里的光。");
    let x = 52,
      y = 183;
    for (const ch of chars) {
      const w = g.measureText(ch).width;
      if (ch === "\n" || x + w > 749) {
        x = 52;
        y += 60;
      }
      if (ch === "\n") continue;
      if (y > 455) break;
      g.fillText(ch, x, y);
      x += w;
    }
    map.needsUpdate = true;
  };
}

// Writes the static brush images into assets/: the background tile used when the page script does not run
// (sketch.svg, sketch-dark.svg), and the masthead
// seal and stroke (seal.svg, stroke.svg). The strokes and drawings themselves are in assets/sketch.js.
// Run with `node tools/sketch.mjs`. The background is a repeating tile, so nothing comes near its edge.
import { writeFileSync } from "node:fs";
import { brush, DEFS } from "../assets/sketch.js";

const W = 1200, H = 1200;
const { rnd, j, take, pen, along, line, arrow, ring, cross, lcm, scenes } = brush(20261121);

scenes.forEach(s => s.draw());
// 8. loose marks between the drawings
[[520, 130], [640, 200], [560, 640], [700, 560], [1120, 470], [60, 480], [470, 780], [880, 960], [200, 1060], [1130, 80], [730, 60]].forEach(p => rnd() < .5 ? cross(p, 4.5) : ring(p, 3 + rnd() * 2, { w: 1.2, o: .7 }));
arrow([455, 250], [545, 345], { bend: .22, w: 1.2, o: .65, dash: "6 6", size: 8 });
arrow([700, 455], [795, 560], { bend: -.2, w: 1.2, o: .65, dash: "6 6", size: 8 });
arrow([350, 770], [470, 880], { bend: .25, w: 1.2, o: .65, dash: "6 6", size: 8 });

const svg = (w, h, body, ink, op) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g color="${ink}" stroke="${ink}" opacity="${op}" stroke-linecap="round" stroke-linejoin="round"><defs>${DEFS}</defs>${body}</g></svg>\n`;
const sketch = take();
writeFileSync(new URL("../assets/sketch.svg", import.meta.url), svg(W, H, sketch, "#2a2622", ".34"));
writeFileSync(new URL("../assets/sketch-dark.svg", import.meta.url), svg(W, H, sketch, "#ece6d8", ".26"));

// masthead: the cycle as a seal, and one long stroke to underline the title. Both are used as CSS masks,
// so their colour comes from the stylesheet.
lcm([85, 82]);
writeFileSync(new URL("../assets/seal.svg", import.meta.url), svg(170, 138, take(), "#000", "1"));
pen(along([8, 13], [412, 11], .012, 24), { w: 3.6, shake: 1.2, press: .16 });
writeFileSync(new URL("../assets/stroke.svg", import.meta.url), svg(420, 24, take(), "#000", "1"));
console.log(`sketch: ${sketch.length} bytes`);

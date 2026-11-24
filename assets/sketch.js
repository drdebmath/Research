// The ink-brush drawing of the site: brush strokes, the drawings made of them, and (in a browser) the
// sketch that runs down the margins of a page. It is drawn for the page as it is: as tall as the document,
// one drawing after another without repetition, with a robot on a dashed trail that follows the scroll bar.
// tools/sketch.mjs imports the same strokes to write the static images in assets/.

export function brush(seed) {
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const j = a => (rnd() * 2 - 1) * a;
  const f = x => x.toFixed(1);
  let out = [];
  const take = () => { const s = out.join(""); out = []; return s; };

  // a brush stroke through the points. The brush is set down, pressed, and lifted: the stroke is a filled
  // shape whose width swells and tapers, with a dry streak beside the thicker ones. Dashes are separate dabs.
  const BRUSH = 2.9;
  function resample(p, step) {
    const q = [p[0]]; let need = step;
    for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const b = p[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d >= need) { const t = need / d; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; q.push(a); d -= need; need = step; } need -= d; }
    q.push(p[p.length - 1]); return q;
  }
  function smooth(p, times = 2) {
    for (let k = 0; k < times; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; }
    return p;
  }
  function dab(c, width, o, press = .5) {
    let len = 0; const at = [0]; for (let i = 1; i < c.length; i++) at.push(len += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
    if (len < 1) return;
    const W = Math.min(width, len * .3), ph = rnd() * 6.28, L = [], R = [];
    c.forEach((pt, i) => {
      const t = at[i] / len, a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      // pressed early (at `press`), lifted slowly: a quick swell and a long taper
      const env = t < press ? Math.pow(Math.sin(t / press * Math.PI / 2), .55) : .22 + .78 * Math.pow(Math.cos((t - press) / (1 - press) * Math.PI / 2), .8);
      const h = W / 2 * (.08 + .92 * env) * (1 + .16 * Math.sin(t * len / 9 + ph)) + j(.12);
      L.push([pt[0] + nx * h, pt[1] + ny * h]); R.push([pt[0] - nx * h * (.8 + j(.15)), pt[1] - ny * h * (.8 + j(.15))]);
    });
    out.push(`<path d="M${L.concat(R.reverse()).map(q => f(q[0]) + " " + f(q[1])).join("L")}Z" fill="currentColor" fill-opacity="${o}" stroke="none"/>`);
    return { len, W };
  }
  function pen(pts, { w = 1.7, o = 1, dash, fill, shake = 1.1, press } = {}) {
    const p = pts.map(([x, y], i) => (i === 0 || i === pts.length - 1) && !fill ? [x + j(shake * .5), y + j(shake * .5)] : [x + j(shake), y + j(shake)]);
    if (fill) { const c = smooth(p.concat([p[0]]), 2); out.push(`<path d="M${c.map(q => f(q[0]) + " " + f(q[1])).join("L")}Z" fill="currentColor" fill-opacity="${o}" stroke="none"/>`); return; }
    const c = resample(smooth(p, 3), dash ? 2.5 : 5);
    if (!dash) {
      const r = dab(c, w * BRUSH, o, press ?? .22 + rnd() * .2);
      // dry brush: a thin streak that leaves the stroke near its end
      if (r && r.W > 3.4 && r.len > 40) { const k = Math.floor(c.length * (.5 + rnd() * .15)), s = rnd() < .5 ? 1 : -1, off = r.W * .62; dab(c.slice(k).map((q, i, arr) => { const a = arr[Math.max(0, i - 1)], b = arr[Math.min(arr.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - s * (b[1] - a[1]) / d * off, q[1] + s * (b[0] - a[0]) / d * off]; }), .9, o * .45, .3); }
      return;
    }
    const [on, off] = dash.split(" ").map(Number);
    let run = [c[0]], acc = 0, inked = true;
    for (let i = 1; i < c.length; i++) {
      acc += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (inked) run.push(c[i]);
      if (acc >= (inked ? on * 1.5 : off * 1.3)) { if (inked && run.length > 2) dab(run, w * BRUSH * .95, o, .35); inked = !inked; run = [c[i]]; acc = 0; }
    }
    if (inked && run.length > 2) dab(run, w * BRUSH * .95, o, .35);
  }
  // a pale wash of diluted ink under a drawing
  function wash(c, rx, ry, o = .16) {
    const n = 14, ph = rnd() * 6.28, pts = Array.from({ length: n }, (_, i) => { const a = i * 6.283 / n, k = 1 + .22 * Math.sin(3 * a + ph) + j(.1); return [c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k]; });
    const s = smooth(pts.concat([pts[0]]), 2);
    out.push(`<path d="M${s.map(q => f(q[0]) + " " + f(q[1])).join("L")}Z" fill="url(#w)" fill-opacity="${(o * 2.2).toFixed(2)}" stroke="none"/>`);
  }
  // points of a line from a to b that bows a little, as a ruler-free hand would draw it
  function along(a, b, bend = 0, step = 20) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), n = Math.max(3, Math.ceil(len / step));
    const nx = -dy / len, ny = dx / len, bow = bend * len + j(len * .012);
    return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 4 * t * (1 - t) * bow; return [a[0] + dx * t + nx * s, a[1] + dy * t + ny * s]; });
  }
  const line = (a, b, o = {}) => pen(along(a, b, o.bend || 0), o);
  // stop a line short of the nodes at its ends
  function trim(a, b, ra, rb) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; return [[a[0] + ux * ra, a[1] + uy * ra], [b[0] - ux * rb, b[1] - uy * rb]]; }
  function head(pts, size = 9, o = {}) {
    const b = pts[pts.length - 1], a = pts[pts.length - 2], th = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const s of [-1, 1]) { const t = th + Math.PI + s * (.42 + j(.06)); pen(along(b, [b[0] + Math.cos(t) * size, b[1] + Math.sin(t) * size], 0, 5), { w: o.w || 1.7, o: o.o || 1, shake: .5 }); }
  }
  function arrow(a, b, o = {}) { const pts = along(a, b, o.bend || 0); pen(pts, o); head(pts, o.size || 9, o); }
  // a circle drawn in one go: it starts a little inside, ends a little outside and overlaps itself
  function ring(c, r, o = {}) {
    const n = Math.max(10, Math.ceil(r * .9)), a0 = rnd() * 6.28, over = o.fill ? 0 : .32 + rnd() * .25, sq = 1 + j(.05), ph = rnd() * 6.28;
    const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + t * (Math.PI * 2 + over), rr = r * (o.fill ? 1 : .975 + .05 * t) * (1 + .03 * Math.sin(2 * a + ph)); return [c[0] + Math.cos(a) * rr * sq, c[1] + Math.sin(a) * rr / sq]; });
    pen(o.fill ? pts.slice(0, n) : pts, { shake: Math.min(.9, r * .06), press: .12, ...o });
  }
  const node = (c, r = 9) => ring(c, r, { w: 1.6 });
  const robot = (c, r = 6.5) => { ring(c, r, { fill: true, o: .9 }); ring([c[0] + j(1.5), c[1] + j(1.5)], r * .72, { fill: true, o: .5 }); };
  function hatch(c, r, ang, gap = 4.5, o = {}) {
    const ux = Math.cos(ang), uy = Math.sin(ang);
    for (let s = -r + gap / 2; s < r; s += gap + j(.8)) { const h = Math.sqrt(r * r - s * s) * (.92 + j(.06)); const m = [c[0] - uy * s, c[1] + ux * s]; pen(along([m[0] - ux * h, m[1] - uy * h], [m[0] + ux * h, m[1] + uy * h], 0, 9), { w: 1.2, shake: .6, ...o }); }
  }
  const edge = (a, b, ra = 11, rb = 11, o = {}) => line(...trim(a, b, ra, rb), o);
  const diedge = (a, b, o = {}) => arrow(...trim(a, b, 12, 14), o);
  const cross = (c, s = 5) => { line([c[0] - s, c[1]], [c[0] + s, c[1]], { w: 1.2, o: .7, shake: .4 }); line([c[0], c[1] - s], [c[0], c[1] + s], { w: 1.2, o: .7, shake: .4 }); };
  const polar = (c, r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];

  // the Look-Compute-Move cycle: three stations (an eye, ruled lines, an arrow) and the strokes between them
  function lcm(c) {
    const v = [0, 1, 2].map(i => polar(c, 62, -1.57 + i * 2.094));
    v.forEach((p, i) => { const q = v[(i + 1) % 3]; arrow(...trim(p, q, 22, 24), { bend: -.22 }); });
    ring(v[0], 17, { w: 1.7 }); ring(v[0], 6, { fill: true, o: .85 });
    ring(v[1], 17, { w: 1.7 }); [-6, 0, 6].forEach(d => line([v[1][0] - 8, v[1][1] + d], [v[1][0] + 8, v[1][1] + d], { w: 1.2, shake: .5 }));
    ring(v[2], 17, { w: 1.7 }); arrow([v[2][0] - 9, v[2][1] + 5], [v[2][0] + 9, v[2][1] - 5], { w: 1.4, size: 6, shake: .4 });
  }

  // the drawings. Each is drawn at fixed coordinates around its centre c and fits in a circle of radius r.
  const scenes = [
    // an anonymous graph with a few robots on it, one of them looking
    { name: "graph", c: [250, 195], r: 215, draw() {
  wash([250, 200], 190, 130);
  const v = [[70, 110], [170, 60], [290, 95], [400, 60], [120, 220], [240, 200], [360, 190], [80, 330], [200, 320], [320, 310], [430, 280]];
  const e = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 5], [2, 6], [3, 6], [4, 5], [5, 6], [4, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 8], [8, 9], [9, 10], [3, 10]];
  e.forEach(([a, b]) => edge(v[a], v[b]));
  v.forEach(p => node(p));
  [1, 5, 9].forEach(i => robot(v[i]));
  ring(v[5], 62, { w: 1.2, o: .7, dash: "5 6" });
  arrow(polar(v[9], 16, -2.2), polar(v[5], 20, .9), { bend: .28, o: .8, w: 1.4, dash: "7 5" });
    } },
    // a ring network with a black hole and two agents walking in opposite directions
    { name: "blackhole", c: [930, 250], r: 175, draw() {
  wash([930, 250], 150, 140, .13);
  const c = [930, 250], R = 135, n = 9, v = Array.from({ length: n }, (_, i) => polar(c, R * (1 + j(.03)), -1.57 + i * 6.283 / n));
  v.forEach((p, i) => pen(Array.from({ length: 7 }, (_, k) => polar(c, R, -1.57 + (i + .12 + k * .76 / 6) * 6.283 / n)), { shake: 1.3 }));
  v.forEach((p, i) => { if (i === 4) { ring(p, 15, { w: 1.8 }); hatch(p, 14, .8, 3.6); hatch(p, 14, -.75, 4.2, { o: .8 }); } else node(p); });
  robot(v[0]); robot(polar(v[0], 13, 0));
  const arc = (a, b, rr) => Array.from({ length: 9 }, (_, k) => polar(c, rr, a + (b - a) * k / 8));
  for (const [a, b] of [[-1.3, -.2], [-1.84, -2.94]]) { const pts = arc(a, b, R + 26); pen(pts, { w: 1.4, o: .8, dash: "7 5" }); head(pts, 9, { w: 1.4, o: .8 }); }
    } },
    // Look, Compute, Move: three stations and the cycle between them
    { name: "cycle", c: [620, 420], r: 92, draw() {
  wash([620, 420], 80, 70, .14);
  lcm([620, 420]);
    } },
    // robots in the plane moving onto a circle
    { name: "circle", c: [270, 650], r: 195, draw() {
  wash([270, 650], 150, 130, .13);
  const c = [270, 650], R = 115, n = 7;
  ring(c, R, { w: 1.2, o: .75, dash: "6 7" });
  cross(c, 6);
  for (let i = 0; i < n; i++) {
    const a = .3 + i * 6.283 / n, t = polar(c, R, a), s = polar(c, R * (i % 2 ? .38 : 1.55) + j(14), a + (i % 2 ? .9 : -.35) + j(.2));
    ring(t, 7, { w: 1.3, o: .8 });
    robot(s);
    arrow(...trim(s, t, 10, 11), { bend: i % 2 ? .18 : -.14, w: 1.3, o: .8, dash: "6 5", size: 8 });
  }
    } },
    // a small directed graph
    { name: "digraph", c: [955, 705], r: 185, draw() {
  wash([950, 710], 170, 130);
  const v = [[790, 620], [920, 570], [1060, 620], [1120, 760], [990, 840], [840, 800], [950, 700]];
  [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 6], [6, 4], [6, 3], [5, 6]].forEach(([a, b]) => diedge(v[a], v[b], { bend: j(.08) }));
  diedge(v[2], v[1], { bend: .3 });
  v.forEach(p => node(p, 10));
  robot(v[6]);
    } },
    // a rooted tree and the walk around it
    { name: "tree", c: [565, 1010], r: 205, draw() {
  wash([565, 1010], 190, 100, .14);
  const v = [[560, 900], [450, 990], [670, 990], [390, 1090], [500, 1090], [620, 1090], [740, 1090]];
  [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => edge(v[a], v[b]));
  v.forEach(p => node(p));
  robot(v[0]);
  const walk = [[532, 905], [425, 985], [362, 1088], [372, 1122], [410, 1118], [445, 1040], [478, 1118], [520, 1120], [528, 1085], [478, 1000], [560, 932], [640, 1000], [596, 1085], [606, 1120], [640, 1118], [672, 1040], [712, 1118], [758, 1120], [768, 1085], [695, 985], [590, 902]];
  pen(walk, { w: 1.2, o: .7, dash: "5 6", shake: 1.5 }); head(walk.slice(-2), 8, { w: 1.2, o: .7 });
    } },
    // a line of nodes with robots dispersing along it
    { name: "line", c: [276, 893], r: 205, draw() {
  const v = Array.from({ length: 7 }, (_, i) => [90 + i * 62, 900 + j(5)]);
  v.slice(1).forEach((p, i) => edge(v[i], p, 9, 9));
  v.forEach(p => node(p, 7.5));
  [0, 2, 3, 5].forEach(i => robot(v[i], 4.5));
  arrow([v[0][0], v[0][1] - 16], [v[1][0], v[1][1] - 14], { bend: -.3, w: 1.2, o: .75, size: 7 });
  arrow([v[5][0], v[5][1] - 16], [v[6][0], v[6][1] - 14], { bend: -.3, w: 1.2, o: .75, size: 7 });
    } },
    // a grid corner with a spiral walk
    { name: "grid", c: [1073, 1073], r: 85, draw() {
  const g = [1010, 1010], s = 42;
  for (let i = 0; i < 4; i++) { line([g[0], g[1] + i * s], [g[0] + 3 * s, g[1] + i * s], { w: 1.2, o: .7 }); line([g[0] + i * s, g[1]], [g[0] + i * s, g[1] + 3 * s], { w: 1.2, o: .7 }); }
  const sp = [[1, 1], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3]].map(([x, y]) => [g[0] + x * s, g[1] + y * s]);
  for (let i = 1; i < sp.length; i++) line(...trim(sp[i - 1], sp[i], 3, 3), { w: 2.3, shake: .8 });
  head(sp.slice(-2), 9, { w: 2 }); robot(sp[0]);
    } },
  ];
  return { rnd, j, take, pen, dab, along, line, arrow, head, ring, robot, node, cross, wash, lcm, trim, polar, scenes };
}

// gradient that a wash is filled with; it must stand inside an element that sets `color`
export const DEFS = `<radialGradient id="w"><stop offset="0" stop-color="currentColor" stop-opacity=".5"/><stop offset=".55" stop-color="currentColor" stop-opacity=".32"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>`;

// ---- in the browser: draw the margins of this page
if (typeof document !== "undefined") {
  const NS = "http://www.w3.org/2000/svg", MIN = 70;          // no sketch when a margin is narrower than MIN px
  let svg, last = "", trail = [], chunks = [], groups = [], marker, raf = 0;
  const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

  function draw() {
    const frame = document.querySelector(".frame"); if (!frame) return;
    const W = document.documentElement.clientWidth, m = frame.getBoundingClientRect().left;
    if (svg) svg.style.display = "none";                         // measure the page without the sketch
    const H = Math.max(document.documentElement.scrollHeight, innerHeight);
    if (svg) svg.style.display = "";
    const key = W + "x" + H + "x" + Math.round(m);
    if (key === last) return; last = key;
    if (!svg) { svg = document.createElementNS(NS, "svg"); svg.id = "sketch"; svg.setAttribute("aria-hidden", "true"); document.body.prepend(svg); }
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    trail = []; chunks = []; groups = []; marker = null;
    if (m < MIN) { svg.innerHTML = ""; return; }
    const B = brush(hash(location.pathname.replace(/index\.html$/, "")) || 1), parts = [`<defs>${DEFS}</defs>`];

    // drawings down both margins: each as wide as the margin allows, a little turned, none twice in a row
    for (const side of [0, 1]) {
      let y = 30 + side * 170, prev = -1;
      while (y < H - 60) {
        let k; do k = Math.floor(B.rnd() * B.scenes.length); while (k === prev); prev = k;
        const sc = B.scenes[k], s = Math.max(.42, Math.min(1, m * 1.25 / (2 * sc.r))), flat = sc.name === "line";
        const h = (flat ? 70 : 2 * sc.r) * s, cx = side ? W - m * .4 : m * .4, cy = y + h / 2, turn = flat ? 90 + B.j(8) : B.j(11);
        if (cy + h / 2 > H - 20 && y > 200) break;
        sc.draw();
        parts.push(`<g class="s" data-y="${Math.round(y)}" transform="translate(${cx.toFixed(1)} ${(flat ? y + sc.r * s : cy).toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${s.toFixed(3)}) translate(${-sc.c[0]} ${-sc.c[1]})">${B.take()}</g>`);
        y += (flat ? 2 * sc.r * s : h) + 50 + B.rnd() * 110;
      }
    }
    // the trail: a dashed walk down the right margin, from the top of the page to its end
    const x0 = W - m * .5, amp = Math.min(m * .22, 46), ph = B.rnd() * 6.28, pts = [];
    for (let y = 26; y <= H - 26; y += 24) pts.push([x0 + amp * Math.sin(y / 170 + ph) + amp * .45 * Math.sin(y / 61 + 2 * ph), y]);
    trail = pts;
    for (let i = 0; i < pts.length - 1; i += 2) {
      B.pen(pts.slice(i, i + 3), { w: 1.5, o: .9, dash: "7 6", shake: 1.2 });
      parts.push(`<g class="t" data-y="${Math.round(pts[Math.min(i + 2, pts.length - 1)][1])}">${B.take()}</g>`);
    }
    B.ring([0, 0], 15, { w: 1.3, o: .8 }); B.robot([0, 0], 7.5);
    parts.push(`<g id="walker">${B.take()}</g>`);
    svg.innerHTML = parts.join("");
    groups = [...svg.querySelectorAll(".s")].map(g => [+g.dataset.y, g]);
    chunks = [...svg.querySelectorAll(".t")].map(g => [+g.dataset.y, g]);
    marker = svg.querySelector("#walker");
    scroll();
  }

  // what the scroll position decides: the drawings that have come into view are inked, and the trail is
  // inked as far down the page as the scroll bar is down its track, with the robot at its end
  function scroll() {
    raf = 0; if (!marker) return;
    const H = +svg.getAttribute("height"), vh = innerHeight, top = scrollY, room = Math.max(1, H - vh);
    const frac = Math.min(1, Math.max(0, top / room)), y = top + 26 + frac * (vh - 52);
    for (const [gy, g] of groups) if (gy < top + vh * .92) g.classList.add("on");
    for (const [gy, g] of chunks) g.classList.toggle("on", gy <= y);
    let i = Math.min(trail.length - 2, Math.max(0, Math.floor((y - 26) / 24))), a = trail[i], b = trail[i + 1], t = Math.min(1, Math.max(0, (y - a[1]) / 24));
    marker.setAttribute("transform", `translate(${(a[0] + (b[0] - a[0]) * t).toFixed(1)} ${y.toFixed(1)})`);
  }
  let timer = 0;
  const later = () => { clearTimeout(timer); timer = setTimeout(draw, 180); };
  draw();
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(scroll); }, { passive: true });
  addEventListener("resize", later);
  addEventListener("load", draw);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(later).observe(document.querySelector(".wrap") || document.body);
}

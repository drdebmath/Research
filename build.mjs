// Builds the static site: index.html, and for every papers/<id>/ its explainer (index.html).
// Sources are papers/<id>/meta.json and explainer.src.html.
// Math is written as $...$ / $$...$$ and rendered here with KaTeX; the scripts on a page are the theme button and the margin sketch.
// Usage: npm run build
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const P = (...a) => path.join(ROOT, ...a);
const read = f => fs.readFileSync(P(f), "utf8");
const has = f => fs.existsSync(P(f));
const site = JSON.parse(read("site.json"));
const errors = [];

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MATH = /\$\$([\s\S]+?)\$\$|\$((?:\\[\s\S]|[^$\\])+?)\$/g;
const DOLLAR = "\u0000";

// Renders the math in s. Text between formulas is HTML-escaped unless html is true.
function tex(s, macros, where, html = false) {
  if (s == null) return "";
  const src = String(s).replace(/\\\$/g, DOLLAR);
  let out = "", last = 0;
  const text = t => (html ? t : esc(t)).replaceAll(DOLLAR, "$");
  for (const m of src.matchAll(MATH)) {
    out += text(src.slice(last, m.index));
    const body = (m[1] ?? m[2]).replaceAll(DOLLAR, "\\$");
    try {
      out += katex.renderToString(body, { displayMode: m[1] != null, macros: { ...macros }, throwOnError: true, strict: "ignore" });
    } catch (e) {
      errors.push(`${where}: $${body}$ — ${e.message}`);
      out += `<code class="texerr">${esc(body)}</code>`;
    }
    last = m.index + m[0].length;
    // keep punctuation that follows a formula on the same line as the formula
    const punct = m[1] == null && /^[.,;:)!?]+/.exec(src.slice(last));
    if (punct) { const k = out.lastIndexOf('<span class="katex">'); out = out.slice(0, k) + '<span class="nb">' + out.slice(k) + punct[0] + "</span>"; last += punct[0].length; }
  }
  return out + text(src.slice(last));
}
// Plain text of a string with math, for <title> and meta tags.
const plain = s => String(s ?? "").replace(/\$\$?([^$]+)\$\$?/g, "$1").replace(/\\(varphi|phi)/g, "φ").replace(/\\Omega/g, "Ω").replace(/\\[a-zA-Z]+/g, "").replace(/[{}^_]/g, "").replace(/\s+/g, " ").trim();
const fmtDate = iso => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const SPAN = { 1: 6, 2: 4, 3: 3, 4: 2 };   // split weight -> tracks of the six-track grid
// ---- load papers: oldest gets No. 01, the front page shows newest first
const papers = fs.readdirSync(P("papers"), { withFileTypes: true })
  .filter(d => d.isDirectory() && has(`papers/${d.name}/meta.json`))
  // site.json "published" lists the papers on the site; folders not in it are left out
  .filter(d => !site.published || site.published.includes(d.name))
  .map(d => ({ id: d.name, ...JSON.parse(read(`papers/${d.name}/meta.json`)) }))
  .sort((a, b) => a.updated.localeCompare(b.updated) || a.id.localeCompare(b.id));
papers.forEach((p, i) => {
  p.n = String(i + 1).padStart(2, "0");
  p.dir = `papers/${p.id}`;
  p.t = (s, html) => tex(s, p.macros, p.id, html);
  if (p.split != null && !SPAN[p.split]) errors.push(`${p.id}: "split" must be 1, 2, 3 or 4`);
  p.hasExplainer = has(`${p.dir}/explainer.src.html`);
  // reading time of the explainer at 230 words a minute
  p.minutes = p.hasExplainer ? Math.max(1, Math.round(read(`${p.dir}/explainer.src.html`).replace(/<[^>]+>/g, " ").split(/\s+/).length / 230)) : 0;
  if (!p.hasExplainer) errors.push(`${p.id}: missing explainer.src.html (every paper has an explainer)`);
  for (const f of [p.pdf, p.pdfMobile, p.simulator, p.hero, ...(p.figures ?? []).map(f => f.file), ...(p.extras ?? []).map(e => e.file)])
    if (f && !has(`${p.dir}/${f}`)) errors.push(`${p.id}: missing file ${f}`);
});
const shown = [...papers].reverse();

// ---- shared pieces
const byline = p => [p.authors?.join(", "), fmtDate(p.updated)].filter(Boolean).map(esc).join(" · ");
const status = p => [p.venue || p.status || "Manuscript", `updated ${fmtDate(p.updated)}`].map(esc).join(" · ");
// Only links that exist are shown. base is the path from the current page to the paper folder.
function links(p, base, { explainer = true, lead = false } = {}) {
  const L = [];
  if (explainer) L.push([`${base}`, lead ? `Read the explainer <span class="min">${p.minutes} min</span>` : "Explainer"]);
  if (p.pdf) L.push([`${base}${p.pdf}`, "PDF"]);
  if (p.pdfMobile) L.push([`${base}${p.pdfMobile}`, "Phone PDF"]);
  if (p.simulator) L.push([`${base}${p.simulator}`, "Simulator"]);
  for (const l of p.links ?? []) L.push([l.href, l.label]);
  return L.map(([h, t]) => `<a class="lk" href="${h}">${t}</a>`).join(` <span class="dot">·</span> `);
}

function page({ title, desc, rel, urlPath, body, image }) {
  const url = `${site.url}/${urlPath}`;
  const img = `${site.url}/${image ?? "assets/og.png"}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(site.name)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="light">
<script>document.documentElement.classList.add("js");try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}</script>
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${rel}assets/fonts/lmroman10-regular.otf" as="font" type="font/otf" crossorigin>
<link rel="stylesheet" href="${rel}assets/katex/katex.min.css">
<link rel="stylesheet" href="${rel}assets/site.css">
</head>
<body>
<div class="wrap"><div class="frame"><div class="inner">
${body}
</div></div></div>
<script>
(function(){var r=document.documentElement,b=document.getElementById("theme");
function show(){var d=r.dataset.theme==="dark";b.lastChild.textContent=d?"Light":"Dark";b.setAttribute("aria-label","Switch to "+(d?"light":"dark")+" mode")}
b.onclick=function(){var d=r.dataset.theme==="dark";if(d)delete r.dataset.theme;else r.dataset.theme="dark";try{localStorage.setItem("theme",d?"light":"dark")}catch(e){}show()};show()})();
</script>
<script type="module" src="${rel}assets/sketch.js"></script>
</body>
</html>
`;
}

const themeBtn = `<button class="theme" id="theme" type="button"><i></i><span>Dark</span></button>`;
// What an entry is, shown above its title.
const kindOf = p => p.kind ?? "Paper";
// first tag that does not repeat the kind
const topic = p => (p.tags ?? []).find(t => !kindOf(p).toLowerCase().includes(t.toLowerCase().replace(/s$/, "")) && !t.toLowerCase().includes(kindOf(p).toLowerCase()));
const kicker = p => `<div class="sc kick">${esc(kindOf(p))}${topic(p) ? " · " + esc(topic(p)) : ""}</div>`;
const dim = p => p.bound ? `<div class="dim"><b>${p.t("$" + p.bound + "$")}</b><small>${p.t(p.unit)}</small></div>` : "";
const fig = (p, base, cls) => p.hero ? `<img class="figimg ${cls}" src="${base}${p.hero}" alt="${esc(p.heroAlt ?? "")}">` : "";

// ---- front page, newest first. An entry with "feature": true in its meta.json is a hero (title, full-width
// figure, blurb). The entries between heroes are set in rows on a six-track grid. An entry's width is its
// split weight: 1 = 100%, 2 = 66%, 3 = 50%, 4 = 33%. "split" in meta.json fixes it; otherwise a run of
// entries is packed three to a row (33% each), and a remainder of two gets 50% each, a remainder of one 100%.
function layout(list) {
  const blocks = [];          // { hero: p } or { row: [ [p, weight], ... ] }
  let run = [];
  const flush = () => {
    if (!run.length) return;
    const out = [];
    let auto = [];
    const pack = () => { const r = auto.length % 3; auto.forEach((p, k) => out.push([p, k < auto.length - r ? 4 : r === 2 ? 3 : 1])); auto = []; };
    for (const p of run) { if (p.split) { pack(); out.push([p, p.split]); } else auto.push(p); }
    pack();
    blocks.push({ row: out });
    run = [];
  };
  for (const p of list) { if (p.feature) { flush(); blocks.push({ hero: p }); } else run.push(p); }
  flush();
  return blocks;
}
// The title and the figure of an entry both open its explainer, which is the index page of the paper folder.
const titleHref = p => `${p.dir}/`;
function index() {
  const hero = p => `
<section class="hero" id="e${p.n}">
  <div class="hd">
    <div class="no">${p.n}</div>
    <div>
      ${kicker(p)}
      <h2><a href="${titleHref(p)}">${p.t(p.display ?? p.title)}</a></h2>
      <div class="sc">${byline(p)}</div>
    </div>
  </div>
  <div class="plate">
    <a class="fig ground" href="${titleHref(p)}">${fig(p, p.dir + "/", "")}</a>
    ${dim(p)}
  </div>
  <div class="txt">
    <p>${p.t(p.blurb)}</p>
    <div class="links">${links(p, p.dir + "/", { lead: true })}</div>
  </div>
</section>`;
  const col = ([p, w]) => `
  <section class="col w${w}" id="e${p.n}">
    <a class="thumb" href="${p.dir}/"><span class="pic ground">${fig(p, p.dir + "/", "")}</span></a>
    ${kicker(p)}
    <div class="head"><span class="no">${p.n}</span><h3><a href="${titleHref(p)}">${p.t(p.display ?? p.title)}</a></h3></div>
    <div class="sc">${byline(p)}</div>
    <p>${p.t(p.blurb)}</p>
    ${p.bound ? `<p class="res"><b>${p.t("$" + p.bound + "$")}</b> ${p.t(p.unit)}.</p>` : ""}
    <div class="links">${links(p, p.dir + "/")}</div>
  </section>`;
  const body = `
<header class="top">
  <h1>${esc(site.titleMain)} <em>${esc(site.titleSub)}</em></h1>
  <p>${esc(site.tagline)}</p>
  <div class="sc by"><a href="${site.home}">${esc(site.name)}</a></div>
</header>
<div class="count sc"><span>Contents</span><span class="right">${papers.length} entries · ${fmtDate(papers.at(-1).updated).replace(/^\d+ /, "")} ${themeBtn}</span></div>
<nav class="index" aria-label="Contents">${shown.map(p => `<a href="#e${p.n}"><i>${p.n}</i><span>${p.t(p.display ?? p.title)}</span><small class="sc">${esc(p.kind ?? "Paper")}</small></a>`).join("")}</nav>
${layout(shown).map(b => b.hero ? hero(b.hero) : `\n<div class="rest">${b.row.map(col).join("")}\n</div>`).join("\n")}
<section class="about">
  <div class="sc">About</div>
  <p>${esc(site.about)}</p>
  <div class="links">${site.links.map(l => `<a class="lk" href="${l.href}">${esc(l.label)}</a>`).join(` <span class="dot">·</span> `)}</div>
</section>`;
  return page({ title: `${site.title} · ${site.name}`, desc: site.tagline, rel: "", urlPath: "", body });
}

const crumbs = (p, here) => `
<nav class="crumbs sc"><span><a href="${site.home}">${esc(site.name)}</a> / <a href="../../">${esc(site.titleMain)}</a> / No. ${p.n}${here ? " / " + here : ""}</span><span class="right">${status(p)} ${themeBtn}</span></nav>`;

function bibtex(p) {
  if (!p.authors?.length) return "";
  const key = p.authors.at(-1).split(" ").at(-1).toLowerCase() + p.updated.slice(0, 4) + p.id.split("-")[0];
  const year = p.updated.slice(0, 4);
  if (p.arxiv) {
    const paper = [
      `@misc{${key},`,
      `  author        = {${p.authors.join(" and ")}},`,
      `  title         = {${p.bibTitle ?? plain(p.title)}},`,
      `  year          = {${year}},`,
      `  eprint        = {${p.arxiv}},`,
      `  archivePrefix = {arXiv},`,
      ...(p.primaryClass ? [`  primaryClass  = {${p.primaryClass}},`] : []),
      `  url           = {https://arxiv.org/abs/${p.arxiv}}`,
      `}`
    ].join("\n");
    const post = [
      `@misc{${key}-post,`,
      `  author       = {${site.name}},`,
      `  title        = {${p.headline ?? plain(p.title)}},`,
      `  year         = {${year}},`,
      `  howpublished = {${site.title}},`,
      `  note         = {Explainer, updated ${fmtDate(p.updated)}},`,
      `  url          = {${site.url}/${p.dir}/}`,
      `}`
    ].join("\n");
    return `<div class="cite"><div class="sc">Cite the paper</div><pre class="bib">${esc(paper)}</pre><div class="sc">Cite this post</div><pre class="bib">${esc(post)}</pre></div>`;
  }
  const b = `@unpublished{${key},\n  author = {${p.authors.join(" and ")}},\n  title  = {${p.bibTitle ?? plain(p.title)}},\n  year   = {${year}},\n  note   = {${p.venue || p.status || "Manuscript"}},\n  url    = {${site.url}/${p.dir}/}\n}`;
  return `<div class="cite"><div class="sc">Cite</div><pre class="bib">${esc(b)}</pre></div>`;
}

// ---- explainer: a magazine article written in explainer.src.html
function explainer(p) {
  const sections = [];
  const src = read(`${p.dir}/explainer.src.html`).replace(/<h2>([\s\S]*?)<\/h2>/g, (_, t) => { sections.push(t); return `<h2 id="s${sections.length}">${t}</h2>`; });
  const i = papers.indexOf(p), older = papers[i - 1], newer = papers[i + 1];
  const pn = (q, label) => q ? `<a href="../${q.id}/"><small class="sc">${label} · No. ${q.n}</small><span>${q.t(q.display ?? q.title)}</span></a>` : "<span></span>";
  const body = `${crumbs(p)}
<header class="art-head">
  <div>
    <div class="sc kicker">${[kindOf(p), ...(p.tags ?? []).filter(t => t === topic(p) || !kindOf(p).toLowerCase().includes(t.toLowerCase().replace(/s$/, ""))).slice(0, 3)].map(esc).join(" · ")}</div>
    <h1>${p.t(p.headline ?? p.title)}</h1>
    <p class="dek">${p.t(p.dek ?? p.blurb)}</p>
    <div class="sc">${byline(p)} · ${p.minutes} min read</div>
    <div class="links">${links(p, "", { explainer: false })}</div>
  </div>
  ${p.results?.length ? `<aside class="glance"><div class="sc">At a glance</div><ul>${p.results.map(r => `<li>${p.t(r)}</li>`).join("")}</ul></aside>` : ""}
</header>
${sections.length ? `<nav class="toc" aria-label="Sections"><span class="sc">In this explainer</span>${sections.map((t, k) => `<a href="#s${k + 1}"><i>${k + 1}</i>${p.t(t, true)}</a>`).join("")}</nav>` : ""}
<article class="prose">
${tex(src, p.macros, `${p.id}/explainer`, true)}
</article>
<section class="endnote">
  <div class="sc">Read the full paper</div>
  <p>${p.t(p.title)}${p.authors?.length ? " — " + esc(p.authors.join(", ")) : ""}</p>
  <div class="links big">${links(p, "", { explainer: false })}</div>
  ${bibtex(p)}
</section>
<nav class="pn" aria-label="Other entries">${pn(older, "Older")}${pn(newer, "Newer")}</nav>`;
  return page({ title: `${plain(p.headline ?? p.title)} · Explainer`, desc: plain(p.dek ?? p.blurb), rel: "../../", urlPath: `${p.dir}/`, body });
}

// 404 page for GitHub Pages; it is served at any depth, so its links are absolute.
function notFound() {
  const base = new URL(site.url).pathname.replace(/\/$/, "") + "/";
  const body = `
<header class="top">
  <div class="sc"><a href="${site.home}">${esc(site.name)}</a></div>
  <h1>${esc(site.titleMain)} <em>${esc(site.titleSub)}</em></h1>
</header>
<div class="count sc"><span>Error 404</span><span class="right">${themeBtn}</span></div>
<section class="lost">
  <div class="no">404</div>
  <h2>This sheet is not in the drawer</h2>
  <p>The page you asked for does not exist, or it has moved. Every entry is listed on the front page.</p>
  <div class="links big"><a class="lk" href="${base}">Back to the contents</a></div>
</section>`;
  return page({ title: `Page not found · ${site.title}`, desc: "Page not found", rel: base, urlPath: "404.html", body });
}
fs.writeFileSync(P("404.html"), notFound());
fs.writeFileSync(P("index.html"), index());
for (const p of papers) {
  if (p.hasExplainer) fs.writeFileSync(P(p.dir, "index.html"), explainer(p));
}
if (errors.length) { console.error(`${errors.length} problem(s):\n` + errors.map(e => "  - " + e).join("\n")); process.exit(1); }
console.log(`Built index.html and ${papers.length} papers (${papers.filter(p => p.hasExplainer).length} explainers).`);

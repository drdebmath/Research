# Instructions for agents

This repo is the public website for Debasish Pattanayak's research, served at
`https://debasishpattanayak.com/Research` (GitHub Pages, repo `drdebmath/Research`, branch `main`, root folder).
Every paper gets three things: an explainer written as a magazine article, the PDF, and where it helps a
simulator that runs in the browser.

## Publishing rules

- **The repo is public.** Anything committed here is published. Do not commit or push unless Debasish asks.
- **Debasish decides which papers appear and when.** Add, update or remove a paper only when he says so.
  A paper folder that exists in the working tree is not approval to publish it.
- **Every paper has an explainer.** The build fails without `explainer.src.html`.
- **Explainers are drafts until he has reviewed them.** He reviews and rewrites them himself. When you write
  or change one, report the statements he should check; do not present your draft as final.
- **Authors are exactly those in the paper's source.** If the source names none, use `"authors": []` and name
  no author of that paper anywhere on the site.
- **Source repos are read-only.** The papers live in sibling folders of `/Users/debasish/Research/`
  (for example `ExplorationDirectedGraph`, `Rendezvous`, `byzBHS`, `MappingUnknownGraph`). Read them, copy
  from them, never edit them.

## How the site is built

Plain static HTML with no framework. `build.mjs` (Node, one dependency: KaTeX) reads the sources and writes
the pages; the generated pages are committed, so hosting needs no build step.

| Path | Role |
|---|---|
| `site.json` | Site-wide text: headline, tagline, about, links, site address |
| `build.mjs` | Generator. Run with `npm run build` (`npm install` once) |
| `assets/site.css` | All styles |
| `assets/sketch.js` | The brush strokes and drawings, and the script that draws the margins of a page |
| `tools/sketch.mjs` | Writes the static brush images (fallback tile, seal, stroke) into `assets/` |
| `assets/fonts/`, `assets/katex/` | Latin Modern and KaTeX fonts and stylesheet, served locally |
| `papers/<id>/meta.json`, `explainer.src.html` | Sources of one paper (schema in `papers/README.md`) |
| `papers/<id>/index.html`, `/index.html` | Generated. Never edit by hand |
| `designs/` | The mock-ups the layout was chosen from. Not part of the site |

Run `npm run build` after every change to a source, the stylesheet or the generator. The build stops and
names the problem when a formula does not parse, a referenced file is missing, or an explainer is missing.

## Design decisions (settled, do not change unasked)

- **Name:** "Research Notes in Look-Compute-Move".
- **Masthead:** a nameplate. The Look-Compute-Move cycle as a brush-drawn seal (`assets/seal.svg`), then
  "Research Notes" in large upright roman, "in Look-Compute-Move" as an italic oxblood second line, one long
  brush stroke (`assets/stroke.svg`) under it, the tagline, and Debasish's name linked to his website. No
  affiliation. The seal and the stroke are CSS masks, drawn by `tools/sketch.mjs`.
- **Look:** a magazine layout on a sketchbook page. Cream paper, a double-ruled blue frame, oxblood accent,
  small-caps labels, italic entry numbers.
- **Background:** an ink-brush sketch of the area (strokes that swell and taper, dabbed dashes, pale washes):
  graphs with robots, a ring with a black hole, the Look-Compute-Move cycle, robots forming a circle, a
  digraph, a tree walk. `assets/sketch.js` draws it in the browser for the page as it is: as tall as the
  document, one drawing after another down both margins without repetition, seeded by the page's address so
  every page has its own. It follows the scroll bar: a drawing is inked when it scrolls into view, and a
  dashed trail in the right margin is inked as far down as the scroll bar is down its track, with an oxblood
  robot at its end. It is redrawn when the window or the page height changes. The sketch shows only in the
  margins (none when a margin is under 70 px, so none on a phone); the page is opaque, so it is never behind
  text or a figure, and it fades out as it nears the frame. There is no grid. Without scripts the repeating
  tile `assets/sketch.svg` (`sketch-dark.svg`) is shown; `node tools/sketch.mjs` writes it and the other
  static brush images from the same strokes. Never edit the SVG files by hand.
- **Figures sit on a ground:** every figure (hero, column thumbnail, explainer figure) lies on a plain, faintly
  tinted, opaque sheet that fades into the page at its edges. No lines or texture under a figure: they take
  the focus off the picture.
- **Type:** Latin Modern everywhere (the LaTeX font). Math is written as `$...$` in the sources and rendered
  by KaTeX at build time, so pages carry no math script.
- **Front page:** masthead, then a contents index of all entries (number, title, kind) that jumps to each.
  Entries follow newest first. Entry numbers are chronological (oldest is 01) and never change.
- **Heroes are chosen, not positional.** An entry is a hero only if its `meta.json` has `"feature": true`;
  Debasish says which. A hero has its kicker and title first (the largest text of the block), then a figure
  from the paper across the full width with the headline bound as a one-line caption on a dimension line,
  then the blurb and the links ("Read the explainer" with its reading time comes first).
- **Split weights for the other entries.** Entries between heroes are set in rows. An entry's width is its
  split weight: 1 = 100%, 2 = 66%, 3 = 50%, 4 = 33%. `"split"` in `meta.json` fixes it. Without it, a run of
  entries is packed three to a row at 33%; a remainder of two gets 50% each and a remainder of one 100%
  (figure beside the text).
- **Kicker:** every entry says what it is above its title: `kind` from `meta.json` ("Paper" when absent, e.g.
  "Living survey", "Formalisation") and its first topic tag.
- **One page per paper:** the explainer, at `papers/<id>/`. There is no separate overview page. On the front
  page the title and the figure of an entry both open it. Only links that exist are shown; nothing is greyed out.
- **Explainer page:** headline, standfirst, reading time, "At a glance" box, a section index built from the
  `<h2>` headings, then the article with an upright drop cap, automatically numbered figures, one pull quote,
  result boxes, a model note and a table of bounds. It ends with the links to the PDF and simulator, a BibTeX
  entry when the paper has authors, and links to the older and the newer entry.
- **404 page:** `404.html` is generated in the same style, with absolute links.
- **Themes:** cream is the default on every device. Dark is chosen only with the "Dark" switch in the top bar
  and remembered in `localStorage`. There is no automatic dark mode. The dark theme is a warm near-black sheet,
  not blue; figures are shown with their lightness inverted by a CSS filter.
- **No bottom title block.** The front page ends with the About strip.
- The scripts on a page are the theme switch and the margin sketch (`assets/sketch.js`).

## Adding a paper

Follow `papers/README.md` for the folder layout, the `meta.json` schema, the HTML allowed in an explainer,
and the math syntax. In short:

1. Read the paper's TeX source, and the writing rules in its repo (`glossary.md`, `phrases.md`, `writing.md`
   or `AGENTS.md`). Use the paper's own terms.
2. Write `meta.json` and `explainer.src.html`. Every bound, constant, name and year comes from the source,
   quoted exactly. Leave out anything the source marks as unchecked, or flag it in your report.
3. Convert the paper's TikZ figures to SVG: compile each as a `standalone` document with the paper's own
   preamble, then `pdftocairo -svg`. Transparent background, dark ink. Check each one as a PNG.
4. Choose a hero figure at least twice as wide as it is high. If the paper has none, compose one from the
   paper's own figures and say so.
5. Copy the PDF, and a simulator only if it is self-contained and matches the paper as it now stands.
6. `npm run build`, then look at the result (next section).

## Checking your work

Look at the rendered pages, not only the build output. Headless Edge takes screenshots:

```
"/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" --headless=new --hide-scrollbars \
  --window-size=1280,1600 --virtual-time-budget=4000 --screenshot=out.png <url>
```

Check the front page, the new paper's explainer, a phone width (about 500 px wide), and the dark
theme (set `localStorage.theme = "dark"` before loading). Serve the folder over HTTP for this
(`python3 -m http.server` in the repo root), as a visitor's browser would load it.

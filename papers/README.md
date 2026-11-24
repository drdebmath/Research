# Adding a paper

Each paper is one folder `papers/<id>/` (`<id>` is a short kebab-case slug). `npm run build` reads the
sources below, writes the explainer (a magazine-style article) as `index.html` into the same folder, and
rebuilds the front page. Generated files are committed; never edit them by hand.

```
papers/<id>/
  meta.json            source: metadata (schema below)
  explainer.src.html   source: body of the explainer article (an HTML fragment)
  paper.pdf            the paper
  figures/*.svg        figures converted from the paper's TikZ
  simulator.html       optional, self-contained
  index.html           generated: the explainer page
```

## Math

Write math as TeX between dollar signs, in `meta.json` strings and in `explainer.src.html`:
`$O(m/k+R)$` inline, `$$...$$` displayed. The build renders it with KaTeX. A literal dollar is `\$`.
Inside math write `<` and `>` as they are (not `&lt;`). In JSON every backslash is doubled: `"$\\varphi$"`.
Paper-specific macros go in `"macros"`. Only KaTeX-supported commands work; the build fails and names the
formula if one does not parse.

## meta.json

```json
{
  "title": "Full title, math allowed: Exploring Digraphs of Deficiency $\\varphi$ ...",
  "display": "Optional shorter title for the front page (at most about 8 words)",
  "headline": "Optional headline for the explainer, if it differs from the title",
  "kind": "Paper",
  "feature": true,
  "split": 3,
  "authors": ["First Author", "Second Author"],
  "status": "Manuscript",
  "venue": "",
  "updated": "2026-11-10",
  "tags": ["Exploration", "Digraphs"],
  "blurb": "Two or three sentences for the front page.",
  "dek": "One-sentence standfirst under the explainer headline.",
  "bound": "7(\\varphi+1)^4",
  "unit": "what the bound measures, as a short phrase without a final full stop",
  "results": ["Three to five one-sentence results, math allowed."],
  "hero": "figures/overview.svg",
  "heroAlt": "What the hero figure shows, for screen readers.",
  "pdf": "paper.pdf",
  "pdfMobile": "paper-mobile.pdf",
  "simulator": "simulator.html",
  "links": [{ "label": "Website", "href": "https://example.org/" }],
  "extras": [{ "label": "Case tree", "file": "case-tree.html", "note": "optional note" }],
  "macros": { "\\Dmax": "D_{\\max}" }
}
```

- `kind` says what the entry is and is shown above its title: omit it for a paper, or use e.g. "Living survey"
  or "Formalisation" for a project.
- `feature: true` makes the entry a hero on the front page (full-width figure). Omit it otherwise.
- `split` fixes the width of a non-hero entry: 1 = 100%, 2 = 66%, 3 = 50%, 4 = 33%. Omit it to let the build
  choose (33% in rows of three; two left over get 50% each, one left over gets 100%).
- `results` fill the "At a glance" box of the explainer.
- `bound` is TeX without dollar signs: the single headline quantity of the paper. `unit` completes it.
- `authors` is exactly the author list of the paper's source; leave it `[]` if the source names none.
- `hero` is the picture shown beside the highlighted result. It must be wide (width at least twice the height)
  and readable at 600 px width.
- `links` are external links shown after the PDF and simulator links (a project website, a source repository).
  An entry that is a project and not a paper may have `links` and no `pdf`, and may omit `bound` and `unit`.
- Omit optional keys that do not apply (`pdfMobile`, `simulator`, `extras`, `venue`, `display`, `headline`).

## explainer.src.html

An HTML fragment (no `<html>`, `<head>` or `<body>`), 900 to 1500 words, for a reader who knows algorithms
but not this problem. It starts with a `<p>` (it gets a drop cap) and may use only:

| Element | Use |
|---|---|
| `<h2>`, `<h3>` | Section and subsection headings |
| `<p>`, `<ul>`, `<ol>`, `<em>`, `<b>`, `<a>` | Running text |
| `<figure><img class="figimg" src="figures/x.svg" alt="..."><figcaption>...</figcaption></figure>` | A figure in the text column; add `class="wide"` for a full-width figure or `class="small"` for a narrow one |
| `<blockquote class="pull">` | One pull quote: a single sentence that carries the main idea |
| `<div class="result"><b>Theorem.</b> ...</div>` | A stated result |
| `<aside class="note"><b>Model</b> ...</aside>` | A boxed side note (model, notation, history) |
| `<div class="tablewrap"><table>...</table></div>` | A table, e.g. previous bounds against new ones |

No inline styles, no scripts, no other classes.

## Figures

Figures come from the paper's TikZ. Compile each one as a `standalone` document with the paper's own preamble
(packages, colours, macros), then convert with `pdftocairo -svg figure.pdf figure.svg`. The background must
stay transparent and the ink dark: the figures sit directly on the cream page, and the dark theme inverts their lightness.

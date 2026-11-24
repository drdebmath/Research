# Research

A list of research problems I am working on. This repo is public.

The site is plain static HTML: `index.html`, one folder per paper under `papers/`, shared files in `assets/`.
Pages are generated from the sources in each paper folder and committed, so hosting needs no build step.

- Add or edit a paper: see `papers/README.md`.
- Rebuild after any change: `npm install` once, then `npm run build`.
- Site-wide text and links: `site.json`. Styles: `assets/site.css`.

Only the papers listed in `"published"` in `site.json` are built and committed.

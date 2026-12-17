# Heatmaps

A tiny, fully client-side site for building your own GitHub-style activity heatmaps.
No backend, no build step — just static files that run anywhere, including GitHub Pages.
All data lives in your browser's `localStorage`.

## Run locally

Because the app uses ES modules, it must be served over http(s), not opened via `file://`:

    python3 -m http.server 8000

Then open <http://localhost:8000>.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository.
2. Settings → Pages → deploy from the repository's default branch, root (`/`).
3. That's it. Routing is hash-based (`#/`, `#/h/<id>`), so no SPA fallback / 404 config is needed.

## Features

- Create as many named heatmaps as you like.
- Each heatmap gets its own view, reached from the list of heatmaps.
- Add activity events via the **+** button — the date defaults to today, and name +
  description are both optional.
- Cells are colored by how many events landed on that day, in the heatmap's own accent
  color (pick a preset or a custom hue when creating).
- Delete a single event, or delete an entire heatmap.
- Adapts to your light/dark system theme.

## How it's built

- `index.html` — app shell.
- `styles.css` — layout + light/dark theming.
- `src/store.js` — the `localStorage` data layer and CRUD.
- `src/heatmap.js` — the contribution-grid renderer + hover tooltip.
- `src/app.js` — hash router, the list/detail views, and the modals.

Data is stored under a single `localStorage` key (`gh_heatmaps_v1`) as a versioned JSON
object, so the format can evolve without breaking older data.

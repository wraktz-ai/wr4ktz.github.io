# wr4ktz.github.io

An animated ASCII art gallery. Live at https://wraktz-ai.github.io/wr4ktz.github.io/ (or your Pages URL).

## Adding a piece
1. Save the art as plain text in `art/<slug>.txt`.
2. Add an entry to `art/manifest.json`:
   ```json
   { "slug": "dragon", "title": "Dragon", "date": "2026-12-05", "tags": ["fantasy"], "description": "optional" }
   ```
It shows up in the gallery automatically (newest first, with a NEW badge).
Each piece gets a shareable link: `#art/<slug>`.

Preview locally: `python3 -m http.server` and open http://localhost:8000.

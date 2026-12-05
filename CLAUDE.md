# wr4ktz.github.io — ASCII art gallery

Standing instruction from the owner: **whenever they ask you to make an ASCII picture, add it to this site.**

To add a piece:
1. Draw the art. Plain text only, max ~100 columns wide, no trailing whitespace on lines, no tabs.
2. Write it to `art/<slug>.txt` (slug: lowercase, hyphens, unique).
3. Append `{ "slug", "title", "date": "YYYY-MM-DD", "tags": [...], "description" }` to `pieces` in `art/manifest.json` (keep valid JSON).
4. Also show the art in your chat reply.
5. Commit and push.

Don't edit index.html/app.js/style.css when adding art; the gallery reads the manifest.

## Animated pieces
If the request is for something that moves (or a video/TikTok of animated ASCII), make an animated piece:
- `art/<slug>.js` calls `ASCII.register('<slug>', { cols, rows, still, frame(t, g) })`; draw with `g.put(x, y, ch, color, z)` (see `art/christmas-tree.js`, helpers in `ASCII.util`).
- Manifest entry gets `"anim": true`.
- Generate the plain-text snapshot: `node <script that sets global.window=global, matchMedia stub, requires anim.js + the piece, prints ASCII.snapshot(def)> > art/<slug>.txt`.

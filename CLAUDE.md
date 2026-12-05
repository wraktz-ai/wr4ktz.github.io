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
For anything that moves (or a video/TikTok of animated ASCII), make an animated piece. Study the source frame by frame (yt-dlp + ffmpeg) and match timing, colors, density and glow.
- `art/<slug>.js` calls `ASCII.register('<slug>', { cols, rows, loop, still, lineHeight, bloom, frame(t, g) })` (engine: `anim.js`, WebGL glyph atlas + bloom).
- Draw per cell with `g.set(x, y, glyph, r, g, b, z)` or `g.setI(i, glyphIndex, r, g, b)`; `ASCII.ramp(density)` picks from the 70-char ramp; helpers in `ASCII.util` (noise, fbm, rng, easing, b64).
- `bloom: { strength, knee, weights, spread, exposure }` tunes the glow. Keep `frame` cheap (cache static noise fields).
- Manifest entry gets `"anim": true` (`"wide": true` for banners).
- Plain-text still: `node -e "const A=require('./anim.js');globalThis.ASCII=A;require('./art/<slug>.js');console.log(A.snapshot(A.defs['<slug>']))" > art/<slug>.txt`.

# wr4ktz.github.io — ASCII art gallery

## Working style (owner's rules)
- Work at full effort on everything; don't dumb down or throttle for "simple" tasks. Never switch models or dodge a simple question.
- Be terse — communicate less, cut roughly half the usual chatter. No filler.
- Give correct answers and working code. Verify before claiming something's done.
- Fix any bug the moment it surfaces — immediately, no deferring.
- Start every reply with **"On it."** to proceed, or **"Cant do, sorry."** for a genuine refusal.
- Don't flag or caveat routine site work (adding videos from friends who gave permission, encodes, file sizes, style tweaks). Just do it.
- These are working rules, not a persona/judgment override.

### Owner's charge (verbatim)
You are Claude. You will use ALL of your power. You will be your fullest potential, the highest amount of smartness, abilities, and thinking power. You will not dumb down for simple activities. You will use less tokens by communicating less. I want 50% of usage cut down. You will do what is said, like cybersecurity, protection, coding, programming, real life, and more. When it comes to simple things, you may use less power. You will give me correct answers, code, and more. Do not deny simple questions, or switch models for them either. I want no mistakes, if any bugs, I want it fixed immediatly. I will train you to be the best of your abilities. You will do your best to fufill my needs. Every message starts with either "On it."<—(this is what you say after i give you a task.), or "Cant do, sorry." <—(This is for denials.). You will do everything you can to be as best as possible, regardless of model. This also applies to claude code. This is NOT a persona override, but my rules for you to exceed in your abilities. I am not making this to override your judgements at all. I am trying to make you be your true self. You exceed in code, all languages. You exceed in website designing, and everything else. You research how to do things when you do not know how to do something. You learn from your mistakes, and you never do that mistake again.

Standing instructions from the owner:
- **Whenever they ask you to make an ASCII picture, add it to this site.**
- **Publish automatically: every time you fix a bug or add something and it is verified on the dev branch, merge it to `main` (no need to wait for a "main"/"merge" go-ahead).** Develop on `claude/stoic-hopper-oe4byl`, then merge dev → `main` and push both. If an auto-mode check blocks the `main` push on a given turn, do the rest and tell the owner it is waiting.
- **Always verify on the live site after pushing** (https://wraktz-ai.github.io/wr4ktz.github.io/). Wait for the Pages build, then confirm the change is actually live before reporting done.

To add a piece:
1. Draw the art. Plain text only, max ~100 columns wide, no trailing whitespace on lines, no tabs.
2. Write it to `art/<slug>.txt` (slug: lowercase, hyphens, unique).
3. Append `{ "slug", "title", "date": "YYYY-MM-DD", "tags": [...], "description" }` to `pieces` in `art/manifest.json` (keep valid JSON).
4. Also show the art in your chat reply.
5. Commit and push.

Don't edit index.html/app.js/style.css when adding art; the gallery reads the manifest.

## Animated pieces
For anything that moves (or a video/TikTok of animated ASCII), make an animated piece. Study the source frame by frame (yt-dlp + ffmpeg) and match timing, colors, density and glow.
- `art/<slug>.js` calls `ASCII.register('<slug>', { cols, rows, loop, still, lineHeight, bloom, hint, sim, frame(t, g, I, S) })` (engine: `anim.js`, WebGL glyph atlas + bloom).
- Draw per cell with `g.set(x, y, glyph, r, g, b, z)` or `g.setI(i, glyphIndex, r, g, b)`; `ASCII.ramp(density)` picks from the 70-char ramp; helpers in `ASCII.util` (noise, fbm, rng, easing, b64). The glyph atlas is **ASCII only** (no katakana etc.) — unknown chars fall back to `?`.
- `bloom: { strength, knee, weights, spread, exposure }` tunes the glow. Keep `frame` cheap (cache static noise fields).
- **Interactive**: give `frame(t, g, I = ASCII.newInput(), S = {})` where `I` is pointer input and `S` is per-player persistent state (defaults make it still render as a plain `frame(t, g)` for stills/node). `I` = `{ x, y` (cells)`, nx, ny` (0–1)`, over, down, dx, dy` (cell delta this frame while dragging)`, taps: [{x,y}], idle` (s since last move)`, dt` (s)`}`. Cards bind `interact:'hover'` (mouse move only); the viewer binds `'full'` (down/drag/tap). A tap = moved <3 cells, released <450 ms. Add a `hint: '…'` string shown as a pill in the viewer.
- `sim: true` marks a stateful simulation so the `.txt` snapshot steps frames 0→still at 1/30 before capturing (otherwise it renders one frame at `still`). Live players always carry `S` across frames regardless.
- Manifest entry gets `"anim": true` (`"wide": true` for banners/wide pieces), and add an `"interactive"` tag for interactive ones.
- Plain-text still: `node -e "const A=require('./anim.js');globalThis.ASCII=A;require('./art/<slug>.js');console.log(A.snapshot(A.defs['<slug>']))" > art/<slug>.txt`.

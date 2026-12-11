/* "Roblox · Expressions" — a single blocky face cycling its whole mood reel: brows-down fury, dashed
   eyes, a wide shout, star-struck eyes, a cheeky tongue. Black line-art inverted so the outlines glow
   on black. Drag across it to scrub the reel. */
ASCII.register('face-expressions', ASCII.videoDef({
  cols: 130, rows: 117, fps: 30, nframes: 327, src: 'art/face-expressions.bin', still: 2.0,
  hint: 'drag to scrub the reel',
  bloom: { strength: 1.15, knee: 0.4, weights: [0.6, 0.9, 0.85, 0.65], exposure: 1.15, spread: 1.2 },
}));

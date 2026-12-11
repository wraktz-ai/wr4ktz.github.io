/* "Roblox · Expressions" — a single blocky face cycling its whole mood reel: brows-down fury, dashed
   eyes, a wide shout, star-struck eyes, a cheeky tongue, rebuilt in true-colour ASCII. Drag across it
   to scrub the reel. */
ASCII.register('face-expressions', ASCII.videoDef({
  cols: 130, rows: 117, fps: 30, nframes: 327, src: 'art/face-expressions.bin?v=2', still: 2.0,
  hint: 'drag to scrub the reel',
  bloom: { strength: 0.5, knee: 0.55, weights: [0.45, 0.62, 0.5, 0.36], exposure: 1.0, spread: 0.95 },
}));

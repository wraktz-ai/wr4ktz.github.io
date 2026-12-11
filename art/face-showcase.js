/* "Roblox · Showcase" — a reel of classic avatar faces: fanged green grin, star-eyed beam, glowing green
   eyes, a red-star glare, rebuilt in true-colour ASCII. Drag across it to scrub the reel. */
ASCII.register('face-showcase', ASCII.videoDef({
  cols: 130, rows: 65, fps: 30, nframes: 487, src: 'art/face-showcase.bin?v=2', still: 2.0,
  hint: 'drag to scrub the reel',
  bloom: { strength: 0.5, knee: 0.55, weights: [0.45, 0.62, 0.5, 0.36], exposure: 1.0, spread: 0.95 },
}));

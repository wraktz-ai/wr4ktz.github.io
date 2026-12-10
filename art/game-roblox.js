/* "Avatar Roll" — a parade of blocky avatars spinning through their showcase, rebuilt frame by frame
   as colour ASCII. Drag across it to scrub between characters. */
ASCII.register('game-roblox', ASCII.videoDef({
  cols: 160, rows: 40, fps: 8, nframes: 72, src: 'art/game-roblox.bin', wide: true, still: 4.0,
  hint: 'drag to scrub the roll',
  bloom: { strength: 0.9, knee: 0.48, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.02, spread: 1.05 },
}));

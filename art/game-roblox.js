/* "Roblox" — a parade of blocky Roblox avatars posing through their showcase, cropped in close and
   rebuilt frame by frame in true-colour ASCII. Drag across it to scrub between characters. */
ASCII.register('game-roblox', ASCII.videoDef({
  cols: 220, rows: 83, fps: 60, nframes: 300, src: 'art/game-roblox.bin', still: 1.6,
  hint: 'drag to scrub the roll',
  bloom: { strength: 0.9, knee: 0.46, weights: [0.55, 0.82, 0.72, 0.52], exposure: 1.06, spread: 1.12 },
}));

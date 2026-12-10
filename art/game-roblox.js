/* "Roblox" — a parade of blocky Roblox avatars posing through their showcase, cropped in close and
   rebuilt frame by frame in true-colour ASCII. Drag across it to scrub between characters. */
ASCII.register('game-roblox', ASCII.videoDef({
  cols: 176, rows: 66, fps: 10, nframes: 80, src: 'art/game-roblox.bin', still: 3.0,
  hint: 'drag to scrub the roll',
  bloom: { strength: 0.78, knee: 0.52, weights: [0.5, 0.75, 0.62, 0.42], exposure: 0.98, spread: 1.0 },
}));

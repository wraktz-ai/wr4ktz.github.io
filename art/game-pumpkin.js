/* "Roblox · Harvest" — a Roblox avatar with branching antlers cradling a flaming jack-o'-lantern,
   rebuilt in true-colour ASCII at 60fps. Drag across it to scrub. */
ASCII.register('game-pumpkin', ASCII.videoDef({
  cols: 220, rows: 83, fps: 60, nframes: 300, src: 'art/game-pumpkin.bin', still: 1.6,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.0, knee: 0.44, weights: [0.55, 0.85, 0.74, 0.54], exposure: 1.1, spread: 1.14 },
}));

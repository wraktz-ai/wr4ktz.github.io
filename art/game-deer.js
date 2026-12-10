/* "Roblox · Shade" — a shadow Roblox avatar on black morphing through its forms: a green-eyed antlered
   deer, then a winged katana spectre. True-colour ASCII, wide and high-res. Drag across it to scrub. */
ASCII.register('game-deer', ASCII.videoDef({
  cols: 200, rows: 87, fps: 20, nframes: 740, src: 'art/game-deer.bin', wide: true, still: 10.6,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 0.9, 0.84, 0.66], exposure: 1.16, spread: 1.24 },
}));

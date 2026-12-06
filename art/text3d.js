/* "Text 3D" — the WR4KTZ wordmark extruded into solid glowing blocks, tumbling in space.
   The front faces tile into crisp letters; the silhouette edges show the depth.
   Drag to rotate it; tap to fling its spin. */
ASCII.register('text3d', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 48, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2;
  const FONT = {
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  };
  const WORD = 'WR4KTZ', CELLS = [], DEPTH = 2.0, DZ = 0.28;
  (() => {
    const lw = 5, gap = 1.7, total = WORD.length * lw + (WORD.length - 1) * gap, ox = -total / 2, oy = -3.5;
    const on = (li, cx, cy) => { const ch = WORD[li]; return !!(FONT[ch] && FONT[ch][cy] && FONT[ch][cy][cx] === '1'); };
    WORD.split('').forEach((ch, li) => {
      const bx = ox + li * (lw + gap);
      for (let cy = 0; cy < 7; cy++) for (let cx = 0; cx < 5; cx++) if (FONT[ch][cy][cx] === '1') {
        const edge = !(on(li, cx - 1, cy) && on(li, cx + 1, cy) && on(li, cx, cy - 1) && on(li, cx, cy + 1));
        CELLS.push({ x: bx + cx, y: oy + cy, hue: (li * 5 + cx) * 0.11, edge });
      }
    });
  })();
  // fit the whole word across the width, leaving a small margin
  const SC = (COLS * A * 0.94) / (WORD.length * 5 + (WORD.length - 1) * 1.7 + 5);

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.off ??= 0; S.spin ??= 0; S.tilt ??= -0.06;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.spin += 3.0;                   // tap flings a spin that decays away
    S.spin *= Math.pow(0.25, dt);
    if (I.down && I.over) { S.off += -I.dx * 0.016; S.tilt = clamp(S.tilt + I.dy * 0.012, -1.1, 1.1); }
    S.off += S.spin * dt;
    const ry = S.off + Math.sin(t * 0.5) * 0.28, rx = S.tilt + Math.sin(t * 0.73) * 0.06;  // gentle tumble around front-facing
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const rot = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; return [x1, y1, z2]; };

    for (const c of CELLS) {
      const R0 = (0.45 + 0.55 * Math.sin(c.hue + 0.2)) * 255;
      const G0 = (0.55 + 0.45 * Math.sin(c.hue + 2.2)) * 255;
      const B0 = (0.65 + 0.35 * Math.sin(c.hue + 4.2)) * 255;
      // extrusion: silhouette cells draw the full depth column; interior cells only the two caps
      for (let z = -DEPTH; z <= DEPTH + 1e-4; z += DZ) {
        const isCap = z >= DEPTH - DZ || z <= -DEPTH + DZ;
        if (!c.edge && !isCap) continue;
        const [px, py, pz] = rot(c.x, c.y, z);
        const face = (z + DEPTH) / (2 * DEPTH);                      // local depth: 0 back .. 1 front, even across all letters
        const v = 0.34 + Math.pow(face, 1.4) * 1.42;                 // crisp bright leading face, extrusion recedes dark
        const glyph = v > 1.1 ? '█' : v > 0.8 ? '▓' : v > 0.52 ? '▒' : ramp(clamp(0.35 + face * 0.4));
        g.set(CX + px * SC / A, CY - py * SC, glyph, R0 * v, G0 * v, B0 * v, pz);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'drag to rotate · tap to fling the spin',
    bloom: { strength: 1.15, knee: 0.42, weights: [0.55, 0.85, 0.75, 0.55], exposure: 1.0, spread: 1.15 },
  };
})());

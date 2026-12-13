/* "Neon Sign" — a buzzing cocktail sign on a dark wall: a glowing martini glass, a blinking arrow
   and the word OPEN flickering below, reflected on wet pavement. Tap to cut the power and relight it. */
ASCII.register('neon-sign', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const COLS = 104, ROWS = 56, CX = COLS / 2;
  const PINK = [255, 90, 170], CYAN = [90, 220, 255], AMBER = [255, 200, 90], GREEN = [120, 255, 170];

  // 5x5 font for OPEN
  const FONT = {
    O: ['01110', '10001', '10001', '10001', '01110'],
    P: ['11110', '10001', '11110', '10000', '10000'],
    E: ['11111', '10000', '11110', '10000', '11111'],
    N: ['10001', '11001', '10101', '10011', '10001'],
  };

  function init(S) { S.t = 0; S.on = 1; S.relight = 0; }

  function glow(g, x, y, col, v, ch) { if (v <= 0.05) return; g.set(x, y, ch || (v > 0.6 ? '#' : v > 0.3 ? '*' : '.'), col[0] * v, col[1] * v, col[2] * v, v > 0.5 ? 7 : 3); }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    if (I.taps.length) { S.on ^= 1; if (S.on) S.relight = 1; }
    S.relight = Math.max(0, S.relight - dt * 1.5);
    // flicker: overall power + a relight stutter
    const buzz = 0.82 + 0.18 * Math.sin(T * 40);
    const stut = S.relight > 0 ? (h01((T * 30 | 0), 1) > 0.4 ? 1 : 0.2) : 1;
    const power = S.on ? buzz * stut : 0.06;

    // brick wall backdrop
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const brick = ((y >> 1) % 2 ? x + 3 : x) % 10 === 0 || y % 2 === 0;
      if (brick && h01(x, y) > 0.3) g.set(x, y, '.', 24, 20, 22, 0);
    }

    // martini glass (cyan): bowl (V), stem, base, olive, a couple of bubbles
    const gy = 10, gw = 10;
    for (let k = 0; k <= gw; k++) {                         // bowl rim + sides
      const vv = power * (0.7 + 0.3 * Math.sin(k + T * 3));
      glow(g, CX - gw + k, gy, CYAN, power, '_');
      glow(g, CX + k, gy, CYAN, power, '_');
      glow(g, CX - gw + k, gy + k, CYAN, vv, '\\');
      glow(g, CX + gw - k, gy + k, CYAN, vv, '/');
    }
    for (let k = 1; k <= 6; k++) glow(g, CX, gy + gw + k, CYAN, power, '|');   // stem
    for (let k = -5; k <= 5; k++) glow(g, CX + k, gy + gw + 7, CYAN, power, '_'); // base
    glow(g, CX + 3, gy + 4, GREEN, power * (0.8 + 0.2 * Math.sin(T * 5)), 'o'); // olive
    for (let i = 0; i < 3; i++) { const by = gy + 3 - ((T * 3 + i) % 4); glow(g, CX - 2 + i * 2, by, [200, 240, 255], power * 0.7, '.'); }

    // blinking arrow (amber) pointing to the glass, left side
    const blink = S.on ? (Math.sin(T * 4) > 0 ? 1 : 0.25) : 0.06;
    const ay = gy + 6, ax = CX - 26;
    for (let k = 0; k < 10; k++) glow(g, ax + k, ay, AMBER, power * blink, '-');
    for (let k = 0; k < 4; k++) { glow(g, ax + 10 - k, ay - k, AMBER, power * blink, '/'); glow(g, ax + 10 - k, ay + k, AMBER, power * blink, '\\'); }

    // OPEN (pink), 5x5 letters
    const word = 'OPEN', ly = ROWS - 22, lw = 6, startX = CX - (word.length * lw) / 2;
    for (let c = 0; c < word.length; c++) {
      const rows = FONT[word[c]]; const letterLit = S.relight > 0 ? (h01(c, (T * 20 | 0)) > 0.3 ? 1 : 0.15) : 1;
      for (let r = 0; r < 5; r++) for (let col = 0; col < 5; col++) if (rows[r][col] === '1') glow(g, startX + c * lw + col, ly + r, PINK, power * letterLit, '#');
    }

    // reflection on wet pavement (bottom few rows), blurred + wavering
    const reflTop = ROWS - 6;
    for (let y = reflTop; y < ROWS; y++) {
      const srcY = reflTop - (y - reflTop) * 3;
      const sway = Math.sin(y * 0.6 + T * 2) * 2;
      for (let x = 0; x < COLS; x++) {
        const v = power * 0.25 * (1 - (y - reflTop) / 6);
        if (((x + y) % 3 === 0) && h01(x, y) > 0.5) g.set(x + sway, y, '.', PINK[0] * v + CYAN[0] * v, (PINK[1] + CYAN[1]) * v * 0.5, (PINK[2] + CYAN[2]) * v * 0.5, 1);
      }
    }
  }

  return { cols: COLS, rows: ROWS, still: 0.3, sim: true, frame, weight: 'bold',
    hint: 'tap to cut the power · tap again to relight',
    bloom: { strength: 1.7, knee: 0.25, weights: [0.8, 1.0, 0.95, 0.7], exposure: 1.16, spread: 1.4 } };
})());

/* "Hand Cannon" — a heavy revolver in profile: the hammer cocks back, the cylinder clicks round
   a notch, the muzzle flashes and the whole frame rocks with recoil. Fires on its own; tap to
   squeeze one off, move to aim. */
ASCII.register('gun-revolver', (() => {
  const { clamp, rng } = ASCII.util;
  const COLS = 64, ROWS = 30;
  const OX = 6, OY = 7;
  const r = rng(11);
  // key:  = barrel  # topstrap  ^ sight  C cylinder  o chamber  - frame  ( guard
  //   T trigger  h hammer  % grip  * stipple
  const T = [
    '              h                                        ',
    '            ^ hh   ###########################=======  ',
    '            hhh  ##############################======= ',
    '             h  CCCCCC########################======== ',
    '               CCoCCoCC######################=======   ',
    '              CCCoCCCoCC-----------------------        ',
    '              CCCCoCCCoC------                         ',
    '               CCoCCCoCC(((---                         ',
    '                CCCoCCC (T(                            ',
    '                 CCCCC %%%%%%                          ',
    '                 %%%%%%%%*%%%                          ',
    '                %%%*%%%%%%*%%                          ',
    '                %%%%*%%%*%%%%                          ',
    '                 %%%%*%%%*%%                           ',
    '                 %%%%%*%%%*%                           ',
    '                  %%%%%*%%%                            ',
    '                  %%%%%%%%%                            ',
    '                   %%%%%%%                             ',
  ];
  const cells = [];
  let MX = 0, MY = 0, CX = 0, CY = 0, CN = 0;
  for (let y = 0; y < T.length; y++) for (let x = 0; x < T[y].length; x++) {
    const m = T[y][x]; if (m === ' ') continue;
    const cyl = 'Co'.includes(m);
    cells.push({ x, y, m, cyl, hammer: m === 'h' });
    if (m === '=' && x > MX) { MX = x; MY = y; }
    if (cyl) { CX += x; CY += y; CN++; }
  }
  CX = CX / CN; CY = CY / CN;                       // cylinder centre (for spin)
  const H = T.length;
  function mat(m, top, gl) {
    let c, ch;
    switch (m) {
      case '=': c = [112, 118, 132]; ch = '█'; break;
      case '#': c = [126, 134, 150]; ch = '█'; break;
      case '^': c = [58, 64, 74]; ch = '▀'; break;
      case 'C': c = [96, 102, 116]; ch = '█'; break;
      case 'o': c = [30, 33, 40]; ch = '●'; break;
      case '-': c = [56, 59, 68]; ch = '█'; break;
      case '(': c = [64, 68, 78]; ch = '█'; break;
      case 'T': c = [40, 43, 52]; ch = '▐'; break;
      case 'h': c = [44, 47, 56]; ch = '▓'; break;
      case '%': c = [60, 48, 40]; ch = '▓'; break;   // wood grip
      case '*': c = [38, 30, 24]; ch = '▒'; break;
      default: c = [100, 100, 110]; ch = '█';
    }
    const lit = 0.72 + 0.26 * top + gl * 0.5;
    return [ch, clamp(c[0] * lit, 0, 255), clamp(c[1] * lit, 0, 255), clamp(c[2] * lit, 0, 255)];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.smoke) { S.smoke = []; S.last = -9; S.next = 1.4; S.spin = 0; }
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    const aim = I.over ? (I.ny - 0.5) * 3 : 0;
    let fired = false;
    for (const _ of I.taps) { S.last = t; fired = true; }
    if (t - S.last > S.next) { S.last = t; S.next = 1.3 + r() * 1.6; fired = true; }
    if (fired) {
      S.spin += Math.PI / 3;                          // click one chamber (60°)
      for (let k = 0; k < 6; k++) S.smoke.push({ x: OX + MX + 3, y: OY + MY, vx: 3 + r() * 3, vy: -1 + r() * 2 - 0.5, t: 0, s: r() });
    }
    const since = t - S.last;
    const kick = Math.exp(-since * 13) * Math.sin(Math.min(since, 0.24) * 36);
    const rise = kick * 1.6 + aim;                    // big revolver rocks more
    const recoilX = kick * 1.1;
    // hammer cocks back just before a shot, snaps down on fire
    const toShot = clamp(1 - (S.next - since) / 0.5);  // ramps 0->1 in the 0.5s before next shot
    const hammerBack = since < 0.05 ? 0 : toShot * 1.4;
    // smooth spin settling
    const spinEase = S.spin - Math.exp(-since * 10) * (Math.PI / 3);
    const gleam = (px, py) => { const ph = ((px + py * 0.5) - (t * 8 % 60)); return Math.exp(-ph * ph / 6) * 0.4; };

    for (const cl of cells) {
      let x = OX + cl.x + recoilX, y = OY + cl.y + rise;
      if (cl.cyl) {                                   // rotate cylinder chambers around centre
        const rx = cl.x - CX, ry = (cl.y - CY) * 1.9; // cells ~2:1 → scale y for round spin
        const ca = Math.cos(spinEase), sa = Math.sin(spinEase);
        x = OX + CX + (rx * ca - ry * sa) + recoilX;
        y = OY + CY + (rx * sa + ry * ca) / 1.9 + rise;
      }
      if (cl.hammer) y -= hammerBack;                 // hammer lifts
      const top = 1 - cl.y / H;
      const [ch, R_, G_, B_] = mat(cl.m, top, gleam(cl.x, cl.y));
      g.set(x, y, ch, R_, G_, B_, cl.cyl ? 3 : 2);
    }

    // muzzle flash — big cone for a magnum
    const mx = OX + MX + 2, my = OY + MY + rise;
    if (since < 0.11) {
      const f = 1 - since / 0.11;
      for (let i = 0; i < 34; i++) {
        const a = (r() - 0.5) * 1.2, len = (1 + r() * 11) * f;
        const x = mx + Math.cos(a) * len * 1.7, y = my + Math.sin(a) * len;
        const b = (1 - len / 12) * f;
        g.set(x, y, len < 2.2 ? '█' : (r() < 0.5 ? '*' : '+'), 255 * b, (205 + r() * 50) * b, 110 * b, 6);
      }
      for (let i = 0; i < 5; i++) g.set(mx + i, my, '═', 255, 238 * f, 150 * f, 6);
      // side flash from the cylinder gap
      const gx = OX + CX + 5, gy = OY + CY + rise;
      for (let i = 0; i < 6; i++) { const a = (r() - 0.5) * 2.4; g.set(gx + Math.cos(a) * 3 * f, gy + Math.sin(a) * 2 * f, '*', 255 * f, 220 * f, 120 * f, 6); }
    }
    for (const s of S.smoke) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 2 * dt; s.vx *= 0.96; const a = clamp(1 - s.t / 1.2); if (a <= 0.02) continue; const b = a * (0.4 + s.s * 0.3); g.set(s.x, s.y, s.s > 0.5 ? '·' : '░', 150 * b, 150 * b, 160 * b, 1); }
    S.smoke = S.smoke.filter((s) => s.t < 1.2);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 0.4, sim: true, frame, weight: 'bold', wide: true,
    hint: 'tap to fire · move to aim',
    bloom: { strength: 1.05, knee: 0.48, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.06, spread: 1.12 },
  };
})());

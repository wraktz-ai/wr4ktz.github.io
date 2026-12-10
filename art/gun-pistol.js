/* "Sidearm" — a semi-auto pistol in profile: the slide kicks back, the muzzle flashes and a brass
   casing arcs out of the ejection port. It fires on its own; tap to squeeze one off, move to aim. */
ASCII.register('gun-pistol', (() => {
  const { clamp, rng, ease } = ASCII.util;
  const COLS = 64, ROWS = 30;
  const OX = 7, OY = 8;                     // template origin
  const r = rng(5);
  // material template (barrel points right).  key: # slide  : serrations  = barrel  ^ sight
  //   o port/pin  - frame  ( guard  T trigger  % grip  * stipple  _ mag
  const T = [
    '           ^                    ^           ',
    '        ::############o##############======  ',
    '      ::################################===o ',
    '      ::##############o#################===== ',
    '        ############################====      ',
    '        ----------------------------         ',
    '        ---(((------------------             ',
    '        %%%(T(%%%%                           ',
    '        %%*%%*%%%                            ',
    '        %%%*%%*%%                            ',
    '         %*%%*%%%                            ',
    '         %%*%%*%%                            ',
    '         %%%*%%*%                            ',
    '          %*%%*%%                            ',
    '          %%*%%*%                            ',
    '          %%%*%%                             ',
    '           %%%%_                             ',
    '           _____                             ',
  ];
  const cells = [];
  let MX = 0, MY = 0, PORTX = 0, PORTY = 0;
  for (let y = 0; y < T.length; y++) for (let x = 0; x < T[y].length; x++) {
    const m = T[y][x]; if (m === ' ') continue;
    cells.push({ x, y, m, slide: '#:^o='.includes(m) });
    if (m === '=' && x > MX) { MX = x; MY = y; }         // muzzle tip
    if (m === 'o' && y <= 3) { PORTX = x; PORTY = y; }    // ejection port
  }
  const H = T.length;
  function mat(m, x, y, top, gl) {
    let c, ch;
    switch (m) {
      case '#': c = [120, 130, 146]; ch = '█'; break;
      case ':': c = [70, 78, 92]; ch = '▌'; break;
      case '=': c = [104, 112, 128]; ch = '█'; break;
      case '^': c = [58, 64, 74]; ch = '▀'; break;
      case 'o': c = [34, 38, 46]; ch = '█'; break;
      case '-': c = [54, 57, 66]; ch = '█'; break;
      case '(': c = [64, 68, 78]; ch = '█'; break;
      case 'T': c = [40, 43, 52]; ch = '▐'; break;
      case '%': c = [48, 50, 60]; ch = '▓'; break;
      case '*': c = [28, 30, 38]; ch = '▒'; break;
      case '_': c = [66, 68, 78]; ch = '▄'; break;
      default: c = [100, 100, 110]; ch = '█';
    }
    const lit = 0.72 + 0.26 * top + gl * 0.5;
    return [ch, clamp(c[0] * lit, 0, 255), clamp(c[1] * lit, 0, 255), clamp(c[2] * lit, 0, 255)];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.cases) { S.cases = []; S.smoke = []; S.last = -9; S.next = 1.2; }
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    const aim = I.over ? (I.ny - 0.5) * 3 : 0;            // barrel rise/dip toward pointer
    // fire scheduling
    let fired = false;
    for (const _ of I.taps) { S.last = t; fired = true; }
    if (t - S.last > S.next) { S.last = t; S.next = 1.1 + r() * 1.3; fired = true; }
    if (fired) {
      S.cases.push({ x: OX + PORTX, y: OY + PORTY, vx: 7 + r() * 4, vy: -11 - r() * 4, rot: r() * 6, t: 0 });
      for (let k = 0; k < 5; k++) S.smoke.push({ x: OX + MX + 3, y: OY + MY, vx: 3 + r() * 3, vy: -1 + r() * 2 - 0.5, t: 0, s: r() });
    }
    const since = t - S.last;
    const kick = Math.exp(-since * 16) * Math.sin(Math.min(since, 0.2) * 42);   // recoil impulse
    const slideDx = -Math.max(0, Math.exp(-since * 11) * (1 - Math.exp(-since * 60))) * 5.5;
    const rise = kick * 1.2 + aim;
    const gleam = (px, py) => { const ph = ((px + py * 0.5) - (t * 9 % 60)); return Math.exp(-ph * ph / 6) * 0.42; };

    // gun body
    for (const cl of cells) {
      const dx = cl.slide ? slideDx : 0;
      const x = OX + cl.x + dx + kick * 0.6;
      const y = OY + cl.y + rise;
      const top = 1 - (cl.y) / H;
      const [ch, R_, G_, B_] = mat(cl.m, cl.x, cl.y, top, gleam(cl.x, cl.y));
      g.set(x, y, ch, R_, G_, B_, cl.slide ? 3 : 2);
    }

    // muzzle flash
    const mx = OX + MX + slideDx + 2, my = OY + MY + rise;
    if (since < 0.09) {
      const f = 1 - since / 0.09;
      for (let i = 0; i < 26; i++) {
        const a = (r() - 0.5) * 1.1, len = (1 + r() * 9) * f;
        const x = mx + Math.cos(a) * len * 1.6, y = my + Math.sin(a) * len;
        const b = (1 - len / 10) * f;
        g.set(x, y, len < 2 ? '█' : (r() < 0.5 ? '*' : '+'), 255 * b, (210 + r() * 40) * b, (120 * b), 6);
      }
      for (let i = 0; i < 4; i++) g.set(mx + i, my, '═', 255, 240 * f, 160 * f, 6);
    }
    // smoke
    for (const s of S.smoke) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 2 * dt; s.vx *= 0.96; const a = clamp(1 - s.t / 1.1); if (a <= 0.02) continue; const b = a * (0.4 + s.s * 0.3); g.set(s.x, s.y, s.s > 0.5 ? '·' : '░', 150 * b, 150 * b, 160 * b, 1); }
    S.smoke = S.smoke.filter((s) => s.t < 1.1);
    // casings
    for (const c of S.cases) { c.t += dt; c.vy += 34 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 14; if (c.y > ROWS + 2) continue; const sp = 0.6 + 0.4 * Math.sin(c.rot); g.set(c.x, c.y, sp > 0.8 ? '═' : '■', 220, 180 + 30 * sp, 90, 5); }
    S.cases = S.cases.filter((c) => c.y <= ROWS + 2);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 0.35, sim: true, frame, weight: 'bold', wide: true,
    hint: 'tap to fire · move to aim',
    bloom: { strength: 1.0, knee: 0.5, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.05, spread: 1.1 },
  };
})());

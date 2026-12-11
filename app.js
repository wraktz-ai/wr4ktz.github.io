/* wr4ktz ASCII gallery. Pieces live in art/manifest.json + art/<slug>.txt */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLYPHS = '░▒▓█/\\|_-=+*#@%&$<>{}[]~^:;.';
  const rnd = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';

  $('#year').textContent = new Date().getFullYear();

  /* ---------- decode animation: random glyphs resolve into the art ---------- */
  const running = new WeakMap();
  function decode(el, text, { duration = 900, sweep = 0.55 } = {}) {
    if (reduced) { el.textContent = text; return Promise.resolve(); }
    cancelAnimationFrame(running.get(el));
    const chars = [...text];
    const lines = text.split('\n').length;
    const times = new Float32Array(chars.length);
    let row = 0;
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === '\n') { row++; continue; }
      times[i] = (row / Math.max(1, lines - 1)) * sweep * duration + Math.random() * (1 - sweep) * duration;
    }
    const out = chars.slice();
    return new Promise((done) => {
      const t0 = performance.now();
      const frame = (now) => {
        const t = now - t0;
        for (let i = 0; i < chars.length; i++) {
          const c = chars[i];
          if (c === '\n' || c === ' ') continue;
          out[i] = t >= times[i] ? c : (t >= times[i] - duration * 0.35 ? rnd() : ' ');
        }
        el.textContent = out.join('');
        if (t < duration) running.set(el, requestAnimationFrame(frame));
        else { el.textContent = text; done(); }
      };
      running.set(el, requestAnimationFrame(frame));
    });
  }

  /* ---------- hero ---------- */
  const banner = $('#banner');
  const bannerText = banner.textContent;
  decode(banner, bannerText, { duration: 1400, sweep: 0.3 });
  if (!reduced) setInterval(() => {
    banner.classList.remove('glitch'); void banner.offsetWidth; banner.classList.add('glitch');
  }, 7000);
  document.querySelectorAll('.reveal').forEach((el, i) => setTimeout(() => el.classList.add('in'), 250 + i * 120));
  addEventListener('scroll', () => $('.nav').classList.toggle('scrolled', scrollY > 8), { passive: true });

  function countUp(el, to, ms = 1200) {
    if (reduced || !to) { el.textContent = to.toLocaleString(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- background: gentle falling snow ---------- */
  (function snow() {
    const c = $('#rain'), ctx = c.getContext('2d');
    let w, h, dpr = 1, flakes = [];
    const mk = () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: (0.6 + Math.random() * 1.6) * dpr,
      v: (5 + Math.random() * 11) * dpr,          // fall speed, px/sec
      ph: Math.random() * 6.2832, amp: (4 + Math.random() * 9) * dpr,
      a: 0.1 + Math.random() * 0.26,
    });
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
      flakes = Array.from({ length: Math.round(innerWidth / 30) }, mk);
    };
    resize(); addEventListener('resize', resize);
    let last = 0;
    const draw = (now) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v * dt; f.ph += dt * 0.6;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(f.ph) * f.amp, f.y, f.r, 0, 6.2832);
        ctx.fillStyle = `rgba(228,237,246,${f.a})`;
        ctx.fill();
      }
      if (!document.hidden) requestAnimationFrame(draw);
    };
    if (reduced) return;
    requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(draw); });
  })();

  /* ---------- holiday decorations: live ASCII dressing the chrome ---------- */
  (function decorations() {
    if (!window.ASCII) return;
    const touchDeco = matchMedia('(hover: none)').matches;
    const DECO = [
      ['deco-garland', 'garland',    1.4e6],
      ['deco-baubles', 'baubles',    1.6e6],
      ['deco-globe',   'snow-globe', 1.6e6],
      ['deco-candles', 'candles',    1.6e6],
    ];
    // sizes come from the viewport, not the canvas (the Player rewrites the canvas box)
    const box = (id) => {
      const mob = matchMedia('(max-width:640px)').matches;
      switch (id) {
        case 'deco-garland': return [innerWidth, mob ? 48 : 62];
        case 'deco-baubles': return mob ? [96, 168] : [150, 260];
        case 'deco-globe':   return mob ? [92, 150] : [150, 236];
        case 'deco-candles': return [Math.min(innerWidth * 0.88, 680), mob ? 108 : 140];
        default:             return [150, 150];
      }
    };
    const META = Object.fromEntries(DECO.map(([id, slug, max]) => [id, [slug, max]]));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const cv = e.target;
      if (e.isIntersecting) { cv._want = true; cv._pl ? (!document.hidden && cv._pl.start()) : mount(cv); }
      else { cv._want = false; drop(cv); }
    }), { rootMargin: '140px' });
    function bind(cv) {
      const [slug, max] = META[cv.id]; cv._slug = slug; cv._max = max; cv._want = false; cv._dropped = false;
      cv.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); drop(cv); });
    }
    function mount(cv) {
      if (cv._pl || !cv._want || !cv.isConnected) return;
      const slug = cv._slug, max = cv._max;
      ASCII.load(slug, `art/${encodeURIComponent(slug)}.js`).then((def) => {
        if (cv._pl || !cv._want || !cv.isConnected) return;     // state changed while loading
        const pl = new ASCII.Player(cv, def, { fps: 60, maxPixels: max * (touchDeco ? 0.6 : 1), interact: 'hover' });
        cv._pl = pl; pl.resize(...box(cv.id));
        if (!document.hidden) pl.start();
      }).catch((err) => console.error('deco', slug, err));
    }
    // Only on-screen decorations hold a WebGL context, so a tall gallery can't starve the
    // card contexts (the browser caps them ~16 and drops the oldest). On drop we swap in a
    // fresh canvas: a canvas that has lost a WebGL context can't be reused (nor fall back to 2D).
    function drop(cv) {
      if (cv._dropped) return; cv._dropped = true;
      if (cv._pl) { cv._pl.dispose(); cv._pl = null; }
      if (!cv.isConnected) return;
      const n = document.createElement('canvas');
      n.id = cv.id; n.className = cv.className; n.setAttribute('aria-hidden', 'true');
      bind(n); cv.replaceWith(n); io.unobserve(cv); io.observe(n);
    }
    DECO.forEach(([id]) => { const cv = document.getElementById(id); if (!cv) return; bind(cv); io.observe(cv); });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => DECO.forEach(([id]) => {
      const cv = document.getElementById(id); if (cv && cv._pl) cv._pl.resize(...box(id));
    }), 180); });
    document.addEventListener('visibilitychange', () => DECO.forEach(([id]) => {
      const cv = document.getElementById(id), pl = cv && cv._pl; if (!pl) return;
      document.hidden ? pl.stop() : (cv._want && pl.start());
    }));
  })();

  /* ---------- gallery ---------- */
  const grid = $('#grid'), empty = $('#empty'), catsEl = $('#cats');
  let pieces = [];
  const CATS = [['nature', 'Nature'], ['space', 'Space'], ['3d', '3D'], ['scifi', 'Sci-Fi'], ['abstract', 'Abstract'], ['retro', 'Retro'], ['games', 'Games'], ['cars', 'Cars'], ['guns', 'Guns'], ['faces', 'Faces'], ['anime', 'Anime'], ['banners', 'Banners'], ['classic', 'Classics'], ['holiday', 'Holiday']];
  const CAT_LABEL = Object.fromEntries(CATS);
  let activeCat = new URLSearchParams(location.search).get('c') || 'all';

  async function load() {
    try {
      const r = await fetch('art/manifest.json', { cache: 'no-cache' });
      const m = await r.json();
      const list = m.pieces || [];
      const texts = await Promise.all(list.map((p) =>
        fetch(`art/${encodeURIComponent(p.slug)}.txt`, { cache: 'no-cache' }).then((r) => r.ok ? r.text() : '').catch(() => '')));
      const defs = await Promise.all(list.map((p) => p.anim
        ? ASCII.load(p.slug, `art/${encodeURIComponent(p.slug)}.js`).catch((e) => { console.error(e); return null; })
        : null));
      pieces = list.map((p, i) => {
        const def = defs[i];
        const art = (texts[i] || (def ? ASCII.snapshot(def) : '')).replace(/\r/g, '').replace(/^\n+|\s+$/g, '');
        return { ...p, order: i, def, art };
      }).filter((p) => p.art);
    } catch (e) { console.error(e); pieces = []; }

    countUp($('#stat-pieces'), pieces.length);
    countUp($('#stat-chars'), pieces.reduce((n, p) => n + p.art.replace(/\s/g, '').length, 0));
    const newest = [...pieces].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.order - a.order)[0];
    $('#stat-latest').textContent = newest ? newest.title : '—';
    renderCats();
    render();
    openFromHash();
  }

  function sorted() {
    const q = $('#search').value.trim().toLowerCase();
    const by = $('#sort').value;
    let l = pieces.filter((p) => activeCat === 'all' || (p.categories || []).includes(activeCat));
    if (q) l = l.filter((p) => [p.title, p.description, ...(p.tags || []), ...(p.categories || []).map((c) => CAT_LABEL[c] || c)].join(' ').toLowerCase().includes(q));
    const newer = (a, b) => (b.date || '').localeCompare(a.date || '') || b.order - a.order;
    l.sort(by === 'az' ? (a, b) => a.title.localeCompare(b.title) : by === 'old' ? (a, b) => -newer(a, b) : newer);
    return l;
  }

  function renderCats() {
    const counts = {};
    for (const p of pieces) for (const c of (p.categories || [])) counts[c] = (counts[c] || 0) + 1;
    if (activeCat !== 'all' && !counts[activeCat]) activeCat = 'all';
    const chip = (slug, label, n) => `<button class="chip" type="button" data-cat="${esc(slug)}" aria-pressed="${activeCat === slug}">${esc(label)}<span class="n">${n}</span></button>`;
    catsEl.innerHTML = chip('all', 'All', pieces.length) + CATS.filter(([s]) => counts[s]).map(([s, l]) => chip(s, l, counts[s])).join('');
    catsEl.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => setCat(b.dataset.cat)));
  }
  function setCat(slug) {
    if (slug === activeCat) return;
    activeCat = slug;
    catsEl.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === slug));
    const u = new URL(location.href);
    slug === 'all' ? u.searchParams.delete('c') : u.searchParams.set('c', slug);
    history.replaceState(null, '', u);
    render();
  }

  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const card = e.target; io.unobserve(card);
    card.classList.add('in');
    const p = pieces.find((x) => x.slug === card.dataset.slug);
    const pre = $('pre', card);
    if (p && pre) decode(pre, p.art, { duration: 1100 });
    else if (card._player) card._player.restart();
  }), { threshold: 0.15 });

  // animated pieces only run while on screen
  // renderers are created when a card nears the screen and released when it leaves (browsers cap WebGL contexts)
  const players = new Set();
  const touch = matchMedia('(hover: none)').matches;
  function dropPlayer(frame) {
    const pl = frame._player;
    if (!pl) return;
    pl.dispose(); players.delete(pl);
    frame._player = null; const card = frame.closest('.card'); if (card) card._player = null;
    const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    $('canvas', frame).replaceWith(c);
  }
  const animIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    const frame = e.target;
    if (e.isIntersecting) {
      if (!frame._player) {
        const pl = new ASCII.Player($('canvas', frame), frame._piece.def, { fps: 60, maxPixels: touch ? 3e6 : 5e6, interact: 'hover' });
        frame._player = frame.closest('.card')._player = pl; players.add(pl);
        fit(frame);
      }
      frame._player.visible = true;
      if (!dlg.open && !document.hidden) frame._player.start();
    } else dropPlayer(frame);
  }), { rootMargin: '150px' });
  document.addEventListener('visibilitychange', () => players.forEach((pl) => document.hidden ? pl.stop() : pl.visible && !dlg.open && pl.start()));

  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
  function fit(frame) {
    if (frame._player) { frame._player.resize(frame.clientWidth - 16, frame.clientHeight - 16); return; }
    const pre = $('pre', frame);
    if (!pre) return;                       // animated frame whose player isn't up yet
    pre.style.transform = 'none';
    if (!pre.scrollWidth) return;
    const s = Math.min((frame.clientWidth - 32) / pre.scrollWidth, (frame.clientHeight - 32) / pre.scrollHeight, 1.6);
    pre.style.transform = `scale(${s})`;
  }

  function render() {
    document.body.dataset.cat = activeCat;   // lets CSS show category-only extras (the 3D easter egg)
    io.disconnect(); ro.disconnect(); animIO.disconnect();
    players.forEach((pl) => pl.dispose()); players.clear();
    empty.hidden = pieces.length > 0;
    const list = sorted();
    const newestSlug = [...pieces].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.order - a.order)[0]?.slug;
    grid.innerHTML = pieces.length && !list.length ? '<p class="no-results">no pieces match that search</p>' : list.map((p, i) => `
      <article class="card${p.wide ? ' wide' : ''}" data-slug="${esc(p.slug)}" tabindex="0" role="button" aria-label="Open ${esc(p.title)}" style="transition-delay:${Math.min(i, 8) * 60}ms">
        <div class="card-in">
          ${p.slug === newestSlug && pieces.length > 1 ? '<span class="badge">NEW</span>' : ''}
          <div class="frame${p.def ? ' anim' : ''}">${p.def ? '<canvas aria-hidden="true"></canvas><span class="live">● LIVE</span>' : `<pre aria-hidden="true">${esc(p.art)}</pre>`}</div>
          <div class="meta"><h3>${esc(p.title)}</h3><time datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time></div>
          ${p.tags?.length ? `<div class="tags">${p.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        </div>
      </article>`).join('');
    grid.querySelectorAll('.card').forEach((card) => {
      const frame = $('.frame', card);
      const piece = pieces.find((x) => x.slug === card.dataset.slug);
      if (piece?.def) { frame._piece = piece; animIO.observe(frame); }
      fit(frame); ro.observe(frame);
      io.observe(card);
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
      const open = () => openViewer(card.dataset.slug);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }
  $('#search').addEventListener('input', render);
  $('#sort').addEventListener('change', render);

  /* ---------- viewer ---------- */
  const dlg = $('#viewer'), vArt = $('#v-art'), scan = $('.scan'), vFps = $('#v-fps'), vMute = $('#v-mute');
  let vCanvas = $('#v-canvas');
  let current = null, vPlayer = null;

  /* ---------- soundtrack: pieces that ship a song (iOS silent-switch-proof <audio>) ---------- */
  let vAudio = null, muted = localStorage.getItem('wr4ktz-muted') === '1';
  const ensureAudio = () => (vAudio ||= (() => {
    const a = Object.assign(new Audio(), { loop: true, preload: 'auto' });
    a.hidden = true; a.setAttribute('aria-hidden', 'true'); document.body.appendChild(a); return a;
  })());
  function applyMute() {
    if (vAudio) vAudio.muted = muted;
    if (vMute) { vMute.textContent = muted ? '♪ Sound off' : '♪ Sound on'; vMute.setAttribute('aria-pressed', muted ? 'false' : 'true'); vMute.classList.toggle('on', !muted); }
  }
  function startAudio() {
    if (!current?.audio || !vAudio) return;
    try { vAudio.currentTime = 0; const pr = vAudio.play(); if (pr) pr.catch(() => {}); } catch {}
  }
  function stopAudio() { if (vAudio) { try { vAudio.pause(); } catch {} } }
  if (vMute) vMute.onclick = () => {
    muted = !muted; localStorage.setItem('wr4ktz-muted', muted ? '1' : '0'); applyMute();
    if (!muted && current?.audio && vAudio && vAudio.paused) startAudio();
  };
  let renderFps = Math.max(60, +localStorage.getItem('wr4ktz-fps') || 60);   // 60 or 120, remembered across pieces
  function applyFps() {
    if (vFps) { vFps.textContent = `${renderFps} fps`; vFps.setAttribute('aria-pressed', renderFps >= 120 ? 'true' : 'false'); vFps.classList.toggle('on', renderFps >= 120); }
    if (vPlayer) vPlayer.fps = renderFps;
  }
  if (vFps) vFps.onclick = () => { renderFps = renderFps >= 120 ? 60 : 120; localStorage.setItem('wr4ktz-fps', renderFps); applyFps(); };
  const currentText = () => vPlayer ? vPlayer.grid.text() : current.art;

  function play() {
    scan.classList.remove('go'); void scan.offsetWidth; scan.classList.add('go');
    if (vPlayer) vPlayer.restart();
    else decode(vArt, current.art, { duration: 1400, sweep: 0.85 });
    startAudio();
  }
  function sizeViewer() {
    const stage = $('.v-stage');
    const phone = matchMedia('(max-width: 640px)').matches;
    if (vPlayer) {
      phone ? vPlayer.resize(stage.clientWidth - 24, stage.clientHeight - 24)
            : vPlayer.resize(stage.clientWidth - 56, Math.max(240, innerHeight * 0.64));
      return;
    }
    vArt.style.fontSize = '14px';
    const s = Math.min(1.6, (stage.clientWidth - (phone ? 24 : 56)) / vArt.scrollWidth);
    vArt.style.fontSize = `${Math.max(6, 14 * s)}px`;
  }
  function openViewer(slug) {
    const p = pieces.find((x) => x.slug === slug);
    if (!p) return;
    current = p;
    stopAudio();
    if (p.audio) { const a = ensureAudio(); if (a.getAttribute('src') !== p.audio) a.src = p.audio; a.volume = 0.9; applyMute(); }
    $('#v-title').textContent = p.title;
    const lines = p.art.split('\n');
    $('#v-meta').textContent = [fmtDate(p.date), `${Math.max(...lines.map((l) => l.length))}×${lines.length}`, p.description].filter(Boolean).join(' · ');
    if (vPlayer) { vPlayer.dispose(); vPlayer = null; }
    { const c = document.createElement('canvas'); c.id = 'v-canvas'; vCanvas.replaceWith(c); vCanvas = c; }
    vArt.hidden = !!p.def; vCanvas.hidden = !p.def;
    $('#v-hint').hidden = !p.def?.hint; $('#v-hint').textContent = p.def?.hint || '';
    players.forEach((pl) => pl.stop());
    $('.v-stage').classList.toggle('anim', !!p.def);
    if (p.def) { vPlayer = new ASCII.Player(vCanvas, p.def, { fps: renderFps, maxPixels: 8.3e6, interact: 'full' }); vArt.textContent = ''; }
    else vArt.textContent = p.art;
    if (vFps) vFps.hidden = !p.def;
    if (vMute) vMute.hidden = !p.audio;
    applyFps();
    setDownload();
    if (!dlg.open) dlg.showModal();
    vPlayer?.start();
    sizeViewer();
    play();
    history.replaceState(null, '', `#art/${p.slug}`);
  }
  /* ---------- downloads: animated .html, recorded video, or a text frame ---------- */
  const dlBtn = $('#v-download'), dlMenu = $('#dl-menu');
  const VIDEO_TYPE = window.MediaRecorder ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) : null;
  const VIDEO_EXT = VIDEO_TYPE?.startsWith('video/mp4') ? 'mp4' : 'webm';
  $('#dl-vext').textContent = `.${VIDEO_EXT}`;
  if (!VIDEO_TYPE || !HTMLCanvasElement.prototype.captureStream) $('[data-fmt="video"]', dlMenu).remove();
  let recording = null;
  function save(blob, name) {
    const u = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: u, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  }
  function setDownload() {                       // called whenever the viewer opens a piece
    closeMenu();
    dlBtn.textContent = current.def ? 'Download ▾' : 'Download';
    dlBtn.title = current.def ? 'Download the animation' : 'Download as .txt';
    dlBtn.setAttribute('aria-haspopup', current.def ? 'menu' : 'false');
  }
  const openMenu = () => { dlMenu.hidden = false; dlBtn.setAttribute('aria-expanded', 'true'); $('button', dlMenu)?.focus({ preventScroll: true }); };
  function closeMenu() { dlMenu.hidden = true; dlBtn.setAttribute('aria-expanded', 'false'); }
  dlBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (recording) { recording.cancel(); return; }
    if (!current.def) { save(new Blob([currentText() + '\n'], { type: 'text/plain' }), `${current.slug}.txt`); return; }
    dlMenu.hidden ? openMenu() : closeMenu();
  });
  dlMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fmt]'); if (!b) return;
    closeMenu();
    const fmt = b.dataset.fmt;
    if (fmt === 'txt') save(new Blob([currentText() + '\n'], { type: 'text/plain' }), `${current.slug}.txt`);
    else if (fmt === 'html') downloadHTML(current);
    else if (fmt === 'video') recordVideo(current);
  });
  dlMenu.addEventListener('keydown', (e) => {
    const items = [...dlMenu.querySelectorAll('[data-fmt]')], i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); dlBtn.focus(); }
  });
  dlg.addEventListener('click', (e) => { if (!dlMenu.hidden && !e.target.closest('.dl-wrap')) closeMenu(); });

  // A single self-contained page: the engine and the piece inlined, so it plays offline, loops
  // forever and stays interactive, exactly as it looks here.
  const srcCache = {};
  const getSrc = (url) => (srcCache[url] ??= fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.text(); }));
  async function downloadHTML(p) {
    try {
      const [engine, piece] = await Promise.all([getSrc('anim.js'), getSrc(`art/${encodeURIComponent(p.slug)}.js`)]);
      const js = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
      const cap = [p.title, 'wr4ktz ASCII', p.def.hint].filter(Boolean).map(esc).join(' · ');
      const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${esc(p.title)} · wr4ktz</title>
<style>
html,body{margin:0;height:100%;background:#000;overflow:hidden}
body{display:grid;place-items:center}
canvas{display:block;touch-action:none}
.cap{position:fixed;left:14px;bottom:12px;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;color:#8a93a5;pointer-events:none;transition:opacity 1.5s}
.cap.fade{opacity:0}
</style>
</head>
<body>
<canvas id="c" aria-label="${esc(p.title)}"></canvas>
<div class="cap" id="cap">${cap}</div>
<script>
${js(engine)}
</script>
<script>
${js(piece)}
</script>
<script>
ASCII.load(${JSON.stringify(p.slug)}).then(function (def) {
  var pl = new ASCII.Player(document.getElementById('c'), def, { fps: 60, maxPixels: 8.3e6, interact: 'full' });
  var fit = function () { pl.resize(innerWidth - 24, innerHeight - 24); };
  fit(); addEventListener('resize', fit); pl.start();
  document.addEventListener('visibilitychange', function () { document.hidden ? pl.stop() : pl.start(); });
  setTimeout(function () { document.getElementById('cap').classList.add('fade'); }, 4000);
});
</script>
</body>
</html>
`;
      save(new Blob([html], { type: 'text/html' }), `${p.slug}.html`);
      toast('Animated .html saved, open it in any browser');
    } catch (err) { console.error(err); toast('Download failed, try again'); }
  }

  // Record one loop of the live viewer canvas (10s for pieces that never repeat).
  async function recordVideo(p) {
    if (!vPlayer || recording) return;
    const loop = p.def.loop;
    const secs = loop && loop < 1e6 ? Math.min(20, Math.max(3, loop / 0.72)) : 10;   // the engine plays at 0.72x
    let stream, rec;
    try {
      stream = vCanvas.captureStream(60);
      rec = new MediaRecorder(stream, { mimeType: VIDEO_TYPE, videoBitsPerSecond: 16e6 });
    } catch (err) { console.error(err); toast('Video recording isn\u2019t supported here'); return; }
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise((ok) => { rec.onstop = ok; });
    let cancelled = false, timer = 0;
    const end = () => { clearInterval(timer); if (rec.state !== 'inactive') rec.stop(); };
    recording = { cancel: () => { cancelled = true; end(); } };
    dlBtn.classList.add('rec');
    vPlayer.restart();
    rec.start(250);
    const t0 = performance.now();
    timer = setInterval(() => {
      if (!dlg.open || current !== p) { cancelled = true; return end(); }     // viewer closed or switched
      const left = Math.max(0, Math.ceil(secs - (performance.now() - t0) / 1000));
      dlBtn.textContent = `\u25cf Rec ${left}s \u00b7 stop`;
      if (left <= 0) end();
    }, 200);
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    recording = null;
    dlBtn.classList.remove('rec');
    if (dlg.open && current === p) setDownload();
    if (cancelled && (!dlg.open || current !== p)) return;
    const blob = new Blob(chunks, { type: VIDEO_TYPE.split(';')[0] });
    if (!blob.size) { toast('Recording came out empty, try again'); return; }
    save(blob, `${p.slug}.${VIDEO_EXT}`);
    toast(`Video saved (${(blob.size / 1048576).toFixed(1)} MB)`);
  }
  function closeViewer() { stopAudio(); dlg.close(); }
  dlg.addEventListener('close', () => { recording?.cancel(); closeMenu(); if (vPlayer) { vPlayer.dispose(); vPlayer = null; } players.forEach((pl) => pl.visible && !document.hidden && pl.start()); if (location.hash.startsWith('#art/')) history.replaceState(null, '', location.pathname + location.search); });
  dlg.addEventListener('close', stopAudio);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeViewer(); });
  $('#v-close').onclick = closeViewer;
  (() => { // phones: drag the header down to dismiss
    let y0 = null;
    const head = $('.v-head');
    head.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dlg.style.transition = 'none'; }, { passive: true });
    head.addEventListener('touchmove', (e) => {
      if (y0 == null) return;
      const dy = Math.max(0, e.touches[0].clientY - y0);
      dlg.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    head.addEventListener('touchend', (e) => {
      if (y0 == null) return;
      const dy = e.changedTouches[0].clientY - y0; y0 = null;
      dlg.style.transition = 'transform .25s ease';
      if (dy > 90) { dlg.style.transform = 'translateY(100%)'; setTimeout(() => { closeViewer(); dlg.style.transform = ''; dlg.style.transition = ''; }, 230); }
      else dlg.style.transform = '';
    });
  })();
  let rz; addEventListener('orientationchange', () => { clearTimeout(rz); rz = setTimeout(() => dlg.open && sizeViewer(), 250); });
  $('#v-replay').onclick = play;
  addEventListener('resize', () => dlg.open && sizeViewer());

  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800); };
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch { toast('Copy failed — select and copy manually'); }
  }
  $('#v-copy').onclick = () => copy(currentText(), vPlayer ? 'Current frame copied' : 'Art copied to clipboard');
  $('#v-link').onclick = async () => {
    if (navigator.share && matchMedia('(hover: none)').matches) {
      try { await navigator.share({ title: `${current.title} · wr4ktz`, url: location.href }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    copy(location.href, 'Link copied');
  };

  function openFromHash() {
    const m = location.hash.match(/^#art\/(.+)$/);
    if (m) openViewer(decodeURIComponent(m[1]));
  }
  addEventListener('hashchange', openFromHash);

  load();
})();

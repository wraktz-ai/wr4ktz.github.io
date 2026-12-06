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

  /* ---------- background: drifting glyph field ---------- */
  (function rain() {
    const c = $('#rain'), ctx = c.getContext('2d');
    let w, h, cols, drops, size = 16, last = 0;
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
      size = 16 * dpr; cols = Math.ceil(w / size);
      drops = Array.from({ length: cols }, () => ({ y: Math.random() * h, v: 0.3 + Math.random() * 0.9, a: Math.random() }));
      ctx.font = `${size * 0.8}px ui-monospace, monospace`;
    };
    resize(); addEventListener('resize', resize);
    const draw = (now) => {
      if (now - last > 50) {
        last = now;
        ctx.fillStyle = 'rgba(7,8,11,0.18)'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < cols; i++) {
          const d = drops[i];
          if (d.a < 0.55) continue; // sparse columns
          ctx.fillStyle = i % 3 ? 'rgba(129,140,248,0.22)' : 'rgba(94,234,212,0.22)';
          ctx.fillText(rnd(), i * size, d.y);
          d.y += size * d.v;
          if (d.y > h + size) { d.y = -size; d.a = Math.random(); }
        }
      }
      if (!document.hidden) requestAnimationFrame(draw);
    };
    if (reduced) return;
    requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(draw); });
  })();

  /* ---------- gallery ---------- */
  const grid = $('#grid'), empty = $('#empty'), catsEl = $('#cats');
  let pieces = [];
  const CATS = [['nature', 'Nature'], ['space', 'Space'], ['3d', '3D'], ['scifi', 'Sci-Fi'], ['abstract', 'Abstract'], ['retro', 'Retro'], ['classic', 'Classics'], ['holiday', 'Holiday']];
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
  const dlg = $('#viewer'), vArt = $('#v-art'), scan = $('.scan');
  let vCanvas = $('#v-canvas');
  let current = null, dlUrl = null, vPlayer = null;
  const currentText = () => vPlayer ? vPlayer.grid.text() : current.art;

  function play() {
    scan.classList.remove('go'); void scan.offsetWidth; scan.classList.add('go');
    if (vPlayer) vPlayer.restart();
    else decode(vArt, current.art, { duration: 1400, sweep: 0.85 });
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
    $('#v-title').textContent = p.title;
    const lines = p.art.split('\n');
    $('#v-meta').textContent = [fmtDate(p.date), `${Math.max(...lines.map((l) => l.length))}×${lines.length}`, p.description].filter(Boolean).join(' · ');
    if (vPlayer) { vPlayer.dispose(); vPlayer = null; }
    { const c = document.createElement('canvas'); c.id = 'v-canvas'; vCanvas.replaceWith(c); vCanvas = c; }
    vArt.hidden = !!p.def; vCanvas.hidden = !p.def;
    $('#v-hint').hidden = !p.def?.hint; $('#v-hint').textContent = p.def?.hint || '';
    players.forEach((pl) => pl.stop());
    $('.v-stage').classList.toggle('anim', !!p.def);
    if (p.def) { vPlayer = new ASCII.Player(vCanvas, p.def, { fps: 60, maxPixels: 8.3e6, interact: 'full' }); vArt.textContent = ''; }
    else vArt.textContent = p.art;
    setDownload();
    if (!dlg.open) dlg.showModal();
    vPlayer?.start();
    sizeViewer();
    play();
    history.replaceState(null, '', `#art/${p.slug}`);
  }
  function setDownload() {
    if (dlUrl) URL.revokeObjectURL(dlUrl);
    dlUrl = URL.createObjectURL(new Blob([currentText() + '\n'], { type: 'text/plain' }));
    Object.assign($('#v-download'), { href: dlUrl, download: `${current.slug}.txt` });
  }
  $('#v-download').addEventListener('click', setDownload); // animated: grab the frame on screen
  function closeViewer() { dlg.close(); }
  dlg.addEventListener('close', () => { if (vPlayer) { vPlayer.dispose(); vPlayer = null; } players.forEach((pl) => pl.visible && !document.hidden && pl.start()); if (location.hash.startsWith('#art/')) history.replaceState(null, '', location.pathname + location.search); });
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

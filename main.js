(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = (v, a, b) => clamp((v - a) / (b - a));
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = t => 1 - Math.pow(1 - t, 3);
  const moving = document.documentElement.classList.contains('js');
  const YELLOW = [255, 214, 10], INK = [17, 17, 17], WHITE = [255, 255, 255], ORANGE = [255, 83, 17];
  const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const mix = (a, b, t) => [0, 1, 2].map(i => lerp(a[i], b[i], t));
  const isTall = () => innerWidth <= 600 || innerHeight >= innerWidth;

  const pointer = { x: -1e4, y: -1e4, on: false };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') Object.assign(pointer, { x: e.clientX, y: e.clientY, on: true }); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => Object.assign(pointer, { x: -1e4, y: -1e4, on: false }));

  /* ---------- The name: letters trade width with each other ---------- */
  function stretchy(el, height) {
    const text = el.textContent, n = text.length, lo = 62, hi = 125, reach = .13;
    el.textContent = '';
    const letters = [...text].map(c => { const s = document.createElement('span'); s.textContent = c; el.append(s); return s; });
    let natural = 1, focus = .5, born = 0;
    const set = (f, amount) => {
      const g = letters.map((_, i) => Math.exp(-((((i + .5) / n - f) / reach) ** 2)));
      const fix = (n * reach * 1.6) / g.reduce((a, b) => a + b, 0);
      letters.forEach((s, i) => { s.style.fontVariationSettings = `"wdth" ${lerp(lo, hi, Math.min(1, g[i] * fix) * amount).toFixed(1)}, "wght" 900`; });
    };
    return {
      el,
      fit() {
        const room = el.parentElement.clientWidth;
        if (!room) return;
        el.style.transform = 'none'; el.style.fontSize = '100px';
        set(.5, 1);
        const w = el.offsetWidth, size = Math.min(room / w * 100, height());
        el.style.fontSize = size + 'px';
        natural = w * size / 100;
      },
      frame(t, dt) {
        if (!el.offsetWidth) return;
        born ||= t;
        const grow = out(span(t - born, .1, 1.4)), r = el.getBoundingClientRect();
        const near = pointer.on && pointer.y > r.top - 160 && pointer.y < r.bottom + 160;
        const want = near ? clamp((pointer.x - r.left) / r.width) : .5 + .44 * Math.sin(t * .7 - 1);
        focus += (want - focus) * (1 - Math.exp(-dt * (near ? 9 : 3)));
        set(focus, grow);
        el.style.transform = `scaleX(${(natural / el.offsetWidth).toFixed(4)})`;
      }
    };
  }
  const names = $$('.hero .word').map((el, i) => stretchy(el, () => [innerHeight * .5, innerHeight * .24, 1e4][i]));

  const reach = $('#reach'), address = reach.dataset.email.trim();
  if (address) { reach.textContent = address; reach.href = 'mailto:' + address; }

  /* ---------- The projects ----------
     2,048 squares carry the page. They start as a head, fly into a detail of the real thing, take its colours
     and get out of the way. Then the view pulls back until all of it is on screen. */
  const N = 2048;
  const FLY = .9, SHOW = .4, HOLD = .6, PULL = .8, WHOLE = .8, HIDE = .4, LEN = FLY + SHOW + HOLD + PULL + WHOLE + HIDE;
  const FIRST = .15, UNIT = .44;
  const stage = $('.stage'), pin = $('.pin'), heroBox = $('.hero'), headBar = $('.head');
  const canvas = $('#squares'), ctx = canvas.getContext('2d');

  // The wall of edits: name and place of every tile in the video.
  const TILES = [
    ...['Red Cream Kinetic', 'Yellow Band Mono', 'Lime Outline Pop', 'Red Rim Duo', 'Poster Cutout'].map((n, i) => [n, i * 360, 0, 360, 640]),
    ...['Vintage Halftone Card', 'Crumpled Paper Poem', 'Maroon Band Quote', 'Rose Ghost Glow', 'Duotone Window'].map((n, i) => [n, i * 360, 640, 360, 640]),
    ['Red Serif Behind', 1800, 0, 584, 328], ['Cinematic Podcast', 1800, 328, 584, 328], ['Red Strobe Frame', 1800, 656, 584, 332],
    ['Ghost Halftone Stack', 1800, 988, 292, 292], ['Hand Note Mono', 2092, 988, 292, 292]
  ];
  const stops = [
    { id: 'reels', bg: INK, w: 2384, h: 1280, detail: [722, 2, 356, 636] },
    { id: 'algo', bg: YELLOW, w: 1920, h: 1080, detail: [60, 221, 600, 530] },
    { id: 'minutes', bg: WHITE, w: 3760, h: 900, detail: [0, 0, 720, 900] },
    { id: 'fly', bg: INK }
  ].map((s, i) => {
    const el = $('#' + s.id);
    return Object.assign(s, { i, el, start: FIRST + i * LEN, on: el.dataset.on, media: $('.media', el), img: $('img', el), video: $('video', el), say: $('.say', el), note: $('.note', el), a: {}, b: {} });
  });
  const END = stops[3].start + LEN - HIDE;
  const [reels, , , fly] = stops;

  let W = 0, H = 0, tall = false, now = 0;
  const order = new Float32Array(N), side = new Float32Array(N);
  for (let i = 0; i < N; i++) { order[i] = Math.random(); side[i] = Math.random() * 2 - 1; }

  /* The head at the start */
  const S = 480, SKULL = { x: 226, y: 160, rx: 158, ry: 122 };
  function drawHead(c) {
    const cut = () => { c.globalCompositeOperation = 'destination-out'; }, ink = () => { c.globalCompositeOperation = 'source-over'; };
    c.beginPath(); c.moveTo(138, 480);
    c.bezierCurveTo(142, 420, 128, 384, 96, 342); c.bezierCurveTo(56, 292, 42, 236, 48, 180);
    c.bezierCurveTo(58, 74, 140, 6, 236, 6); c.bezierCurveTo(338, 6, 404, 70, 408, 156);
    c.bezierCurveTo(409, 178, 398, 192, 404, 210); c.lineTo(450, 270);
    c.bezierCurveTo(458, 288, 440, 296, 412, 296); c.lineTo(414, 304);
    c.bezierCurveTo(436, 310, 440, 326, 400, 331); c.bezierCurveTo(440, 338, 434, 358, 398, 362);
    c.bezierCurveTo(424, 372, 434, 404, 414, 424); c.bezierCurveTo(388, 446, 338, 426, 304, 404);
    c.bezierCurveTo(290, 424, 288, 452, 292, 480); c.fill();
    cut(); c.beginPath(); c.ellipse(SKULL.x, SKULL.y, SKULL.rx, SKULL.ry, 0, 0, 7); c.fill();
    ink();
    for (const [x, y, r] of [[112, 170, 34], [134, 122, 38], [184, 90, 40], [238, 82, 40], [292, 98, 40], [332, 140, 36], [336, 180, 26], [290, 196, 40], [236, 200, 44], [176, 206, 40], [226, 148, 70]]) {
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    cut(); c.lineWidth = 11; c.lineCap = c.lineJoin = 'round';
    for (const d of ['M364 168C326 150 300 182 262 170S206 190 168 176', 'M214 44C196 74 226 92 208 122S224 146 212 160', 'M272 46C262 70 288 84 276 108S298 128 288 144',
      'M150 88C162 108 140 122 154 142S138 160 144 176', 'M250 248C242 226 262 218 254 198', 'M196 252C204 232 186 222 196 204', 'M334 104C322 116 338 130 326 146']) c.stroke(new Path2D(d));
    ink();
  }
  const face = (() => {                                     // fill the drawing with exactly as many squares as there are
    const o = document.createElement('canvas'); o.width = o.height = S;
    const c = o.getContext('2d', { willReadFrequently: true });
    drawHead(c);
    const a = c.getImageData(0, 0, S, S).data;
    const grab = d => {
      const pts = [];
      for (let x = d / 2; x < S; x += d) for (let y = d / 2; y < S; y += d) if (a[((y | 0) * S + (x | 0)) * 4 + 3] > 128) pts.push([x / S - .5, y / S - .5]);
      return pts;
    };
    let lo = 3, hi = 16;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (grab(m).length > N) lo = m; else hi = m; }
    const pts = grab(hi).map(([x, y]) => {
      const dx = (x + .5) * S - SKULL.x, dy = (y + .5) * S - SKULL.y;
      return { x, y, brain: Math.hypot(dx / SKULL.rx, dy / SKULL.ry) < .97, far: clamp(Math.hypot(dx, dy) / 380) };
    });
    return { pts, d: hi / S };
  })();

  /* A layout holds the place, size and colour of every square. */
  const blank = () => ({ x: new Float32Array(N), y: new Float32Array(N), w: new Float32Array(N), h: new Float32Array(N), c: new Uint8ClampedArray(N * 3) });
  const start = blank();
  stops.forEach(s => { s.a = blank(); s.b = blank(); });

  function layFace(t) {
    const nameTop = names.map(n => n.el).filter(e => e.offsetWidth)[0].getBoundingClientRect().top - pin.getBoundingClientRect().top - heroShift;
    const top = tall ? 112 : 66, room = nameTop + (tall ? 6 : 14) - top;
    const box = Math.min(room, W * (tall ? .86 : .5)), cx = tall ? W / 2 : W - W * .026 - box * .5, cy = top + room - box / 2;
    const n = face.pts.length, rect = pin.getBoundingClientRect(), mx = pointer.x - rect.left, my = pointer.y - rect.top, R = box * .16;
    for (let i = 0; i < N; i++) {
      const q = face.pts[Math.floor(i * n / N)], think = q.brain ? .72 + .28 * Math.sin(t * 4 - q.far * 16) : 1;
      let x = cx + q.x * box, y = cy + q.y * box;
      const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy);
      if (d < R && d > 0) { const push = (R - d) * .8 / d; x += dx * push; y += dy * push; }
      const s = face.d * box * .88 * think * out(span(t - born, order[i] * .5, order[i] * .5 + .5));
      start.x[i] = x; start.y[i] = y; start.w[i] = start.h[i] = s;
      start.c.set(q.brain ? ORANGE : INK, i * 3);
    }
  }
  let born = 0, heroShift = 0;

  function layGrid(L, r) {                                  // squares tile a rectangle, column by column
    const rows = Math.max(1, Math.floor(Math.sqrt(N * r[3] / r[2]))), cols = Math.floor(N / rows), m = rows * cols;
    const cw = r[2] / cols, ch = r[3] / rows;
    for (let i = 0; i < N; i++) {
      const k = Math.floor(i * m / N), spare = i && k === Math.floor((i - 1) * m / N);
      L.x[i] = r[0] + (Math.floor(k / rows) + .5) * cw; L.y[i] = r[1] + (k % rows + .5) * ch;
      L.w[i] = spare ? 0 : cw + .8; L.h[i] = spare ? 0 : ch + .8;
    }
    Object.assign(L, { cols, rows, m, r });
  }

  const tiny = document.createElement('canvas'), tc = tiny.getContext('2d', { willReadFrequently: true });
  tiny.width = tiny.height = 128;
  function colour(s, L, crop) {                             // read the colours off the real thing, as it plays
    if (now - (L.read || -9) < .1) return;
    L.read = now;
    tc.fillStyle = rgb(s.bg); tc.fillRect(0, 0, L.cols, L.rows);
    tc.save();
    tc.beginPath(); tc.rect(0, 0, L.cols, L.rows); tc.clip();
    tc.imageSmoothingQuality = 'medium';
    if (s === fly) tc.drawImage(sky.canvas, L.r[0] * sky.dpr, L.r[1] * sky.dpr, L.r[2] * sky.dpr, L.r[3] * sky.dpr, 0, 0, L.cols, L.rows);
    else {
      tc.scale(L.cols / crop[2], L.rows / crop[3]); tc.translate(-crop[0], -crop[1]);
      if (s.video) { const v = s.video.classList.contains('on') ? s.video : s.img; if (v !== s.img || s.img.naturalWidth) tc.drawImage(v, 0, 0, s.w, s.h); }
      else $$('img', s.media).forEach((im, i) => { if (im.naturalWidth) tc.drawImage(im, i * 760, 0, 720, 900); });
    }
    tc.restore();
    const d = tc.getImageData(0, 0, L.cols, L.rows).data;
    for (let i = 0; i < N; i++) {
      const k = Math.floor(i * L.m / N), o = ((k % L.rows) * L.cols + Math.floor(k / L.rows)) * 4;
      L.c[i * 3] = d[o]; L.c[i * 3 + 1] = d[o + 1]; L.c[i * 3 + 2] = d[o + 2];
    }
  }

  /* Where the real thing sits: a detail beside the text, or all of it across the screen. */
  const box = whole => whole ? (tall ? [16, 64, W - 32, H - 156] : [W * .026, 60, W * .948, H - 120]) : (tall ? [16, 68, W - 32, H * .54] : [W * .46, 76, W * .514, H - 136]);
  const fit = (crop, b) => { const s = Math.min(b[2] / crop[2], b[3] / crop[3]), w = crop[2] * s, h = crop[3] * s; return [b[0] + (b[2] - w) / 2, b[1] + (b[3] - h) / 2, w, h]; };
  function whole(s, pan) {                                  // things too wide for the screen slide past instead of shrinking
    const b = box(true), all = [0, 0, s.w, s.h];
    const h = s.id === 'minutes' ? Math.min(b[3], tall ? 560 : 620) * (tall ? .86 : .92) : tall ? Math.min(b[3], H * .62) : 0, w = h * s.w / s.h;
    if (w <= b[2]) return { crop: all, r: fit(all, b) };
    return { crop: all, r: [lerp(b[0], b[0] + b[2] - w, pan), b[1] + (b[3] - h) / 2, w, h] };
  }
  const between = (A, B, t) => {                            // zoom evenly, and keep the picture's own proportions
    const crop = A.crop.map((v, i) => lerp(v, B.crop[i], t)), s = Math.exp(lerp(Math.log(A.r[2] / A.crop[2]), Math.log(B.r[2] / B.crop[2]), t));
    const w = crop[2] * s, h = crop[3] * s;
    return { crop, r: [lerp(A.r[0] + A.r[2] / 2, B.r[0] + B.r[2] / 2, t) - w / 2, lerp(A.r[1] + A.r[3] / 2, B.r[1] + B.r[3] / 2, t) - h / 2, w, h] };
  };
  const onScreen = v => {                                   // the part of it you can see
    const x0 = Math.max(0, v.r[0]), x1 = Math.min(W, v.r[0] + v.r[2]), k = v.crop[2] / v.r[2];
    return { r: [x0, v.r[1], x1 - x0, v.r[3]], crop: [v.crop[0] + (x0 - v.r[0]) * k, v.crop[1], (x1 - x0) * k, v.crop[3]] };
  };
  const detail = s => ({ crop: s.detail, r: fit(s.detail, box(false)) });

  let open = null, opened = 0;                              // one edit out of the wall, opened by hand
  function place(s, pull, pan, dt) {
    let v = between(detail(s), whole(s, pan), pull);
    if (s === reels) {
      if (pull < 1 && open) shut();
      opened += ((open ? 1 : 0) - opened) * (1 - Math.exp(-dt * 11));
      if (opened > .002 && last_) { const crop = [last_[1] + 2, last_[2] + 2, last_[3] - 4, last_[4] - 4]; v = between(v, { crop, r: fit(crop, box(true)) }, opened); }
    }
    const k = v.r[2] / v.crop[2], [cx, cy, cw, ch] = v.crop;
    s.media.style.transform = `translate(${(v.r[0] - cx * k).toFixed(2)}px,${(v.r[1] - cy * k).toFixed(2)}px) scale(${k.toFixed(5)})`;
    s.media.style.clipPath = cw >= s.w - .5 ? 'none' : `inset(${cy.toFixed(1)}px ${(s.w - cx - cw).toFixed(1)}px ${(s.h - cy - ch).toFixed(1)}px ${cx.toFixed(1)}px)`;
    if (s === reels) { s.media.style.setProperty('--tag', 17 / k + 'px'); s.media.style.setProperty('--edge', 4 / k + 'px'); }
    return v;
  }
  let last_ = null;
  const tiles = $('.tiles'), tip = $('.tip');
  const shut = () => { open = null; tip.textContent = 'Pick one to open it.'; };
  TILES.forEach(t => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', t[0]);
    b.style.cssText = `left:${t[1]}px;top:${t[2]}px;width:${t[3]}px;height:${t[4]}px`;
    b.addEventListener('click', () => { if (open) return shut(); open = last_ = t; tip.textContent = t[0] + '. Tap again to go back.'; });
    tiles.append(b);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) shut(); });

  /* ---------- The sky: real positions, replayed ---------- */
  const sky = { canvas: $('#fly canvas'), dpr: 1, planes: [], from: 0, to: 1, t: 0, lead: null };
  const TYPES = { A20N: 'Airbus A320neo', A21N: 'Airbus A321neo', A320: 'Airbus A320', A321: 'Airbus A321', A333: 'Airbus A330', A359: 'Airbus A350', B77L: 'Boeing 777', B77W: 'Boeing 777', B763: 'Boeing 767', B738: 'Boeing 737', B38M: 'Boeing 737 MAX', B789: 'Boeing 787', B788: 'Boeing 787', AT76: 'ATR 72', AT75: 'ATR 72' };
  const PLANE = new Path2D('M0-232C22-218 30-180 30-140V-72L222 60V102L30 44 24 152 86 200V230L0 206-86 230V200L-24 152-30 44-222 102V60L-30-72V-140C-30-180-22-218 0-232Z');
  const readSky = d => {
    sky.planes = d.planes.map(p => ({ ...p, a: p.p[0][0], b: p.p[p.p.length - 1][0] }));
    sky.lead = sky.planes.find(p => p.f === d.lead) || sky.planes[0];
    sky.from = sky.lead.a; sky.to = sky.lead.b;
  };
  const where = (p, t) => {
    if (t < p.a || t > p.b) return null;
    let i = 1; while (i < p.p.length - 1 && p.p[i][0] < t) i++;
    const a = p.p[i - 1], b = p.p[i], k = span(t, a[0], b[0]);
    return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k), alt: lerp(a[3], b[3], k), gs: lerp(a[4], b[4], k), turn: Math.atan2(b[1] - a[1], b[2] - a[2]) };
  };
  const feet = v => (Math.round(v / 100) * 100).toLocaleString('en') + ' ft';
  function drawSky(r, pull, dt) {
    const c = sky.ctx;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#0b2a3a'; c.fillRect(...r);
    if (!sky.lead) return;
    sky.t = (sky.t + dt * 45) % (sky.to - sky.from);
    const t = sky.from + sky.t, L = where(sky.lead, t) || where(sky.lead, sky.from);
    const s0 = Math.min(r[2], r[3]) / 26, s1 = Math.max(W, H) / 236, s = Math.exp(lerp(Math.log(s0), Math.log(s1), pull));
    const back = s0 === s1 ? 1 : (1 / s - 1 / s0) / (1 / s1 - 1 / s0), ox = L.x * (1 - back), oy = L.y * (1 - back);
    const X = x => r[0] + r[2] / 2 + (x - ox) * s, Y = y => r[1] + r[3] / 2 - (y - oy) * s;
    c.save(); c.beginPath(); c.rect(...r); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.textAlign = 'center';
    for (const km of [30, 60, 90, 120]) { c.beginPath(); c.arc(X(0), Y(0), km * s, 0, 7); c.stroke(); }
    c.fillStyle = rgb(ORANGE); c.fillRect(X(0) - 6, Y(0) - 6, 12, 12);
    c.fillStyle = '#fff'; c.font = '600 16px Archivo, Arial'; c.fillText('Kolkata', X(0), Y(0) + 26);
    const size = lerp(Math.min(r[2], r[3]) * .3, tall ? 26 : 34, ease(span(pull, 0, .8))) / 460, taken = [], drawn = [];
    const spots = sky.planes.map(p => { const q = where(p, t); return q && [p, X(q.x), Y(q.y)]; }).filter(Boolean);
    const free = (p, x0, x1, y) => !spots.some(b => b[0] !== p && b[1] > x0 - 12 && b[1] < x1 + 12 && Math.abs(b[2] - y) < 24);
    for (const p of [sky.lead, ...sky.planes.filter(q => q !== sky.lead)]) {
      const q = where(p, t), lead = p === sky.lead, a = lead ? 1 : span(pull, .3, .7); if (!q || !a) continue;
      const x = X(q.x), y = Y(q.y), dot = lerp(9, tall ? 3 : 4, pull);
      const over = drawn.find(b => Math.hypot(b[0] - x, b[1] - y) < Math.max(24, 420 * size));   // one above the other: one plane, two labels
      drawn.push([x, y]);
      const shy = a * (pull > .5 ? span(y, 46, 76) : 1);         // out of the menu's way
      c.globalAlpha = shy; c.textAlign = 'left';
      c.fillStyle = 'rgba(255,214,10,.55)';                 // the path behind it, in squares
      for (let k = 1; k <= 16; k++) { const b = where(p, t - k * lerp(5, 16, pull)); if (!b) break; const z = dot * (1 - k / 20); c.fillRect(X(b.x) - z / 2, Y(b.y) - z / 2, z, z); }
      if (!over) { c.save(); c.translate(x, y); c.rotate(q.turn); c.scale(size, size); c.fillStyle = rgb(YELLOW); c.fill(PLANE); c.restore(); }
      {
        const gap = 250 * size + 8, ly = over ? over[1] + 36 : y;
        let lx = (over ? over[0] : x) + gap;
        if (!over && !(lead && pull < .5) && !free(p, lx, lx + 62, y)) {   // the other side, or not at all
          if (!free(p, x - gap - 62, x - gap, y)) { c.globalAlpha = 1; continue; }
          lx = x - gap - 62;
        }
        if (!lead && taken.some(b => Math.abs(b[0] - lx) < 80 && Math.abs(b[1] - ly) < 34)) { c.globalAlpha = 1; continue; }
        taken.push([lx, ly]);
        c.fillStyle = '#fff';
        if (lead && pull < .5) {
          c.globalAlpha = 1 - span(pull, .1, .3);
          c.font = '600 24px Archivo, Arial'; c.fillText(p.f, r[0] + 22, r[1] + 40);
          c.font = '400 17px Archivo, Arial'; [TYPES[p.m] || p.m, feet(q.alt), Math.round(q.gs * 1.852) + ' km/h', Math.round(Math.hypot(q.x, q.y)) + ' km from Kolkata'].forEach((v, i) => c.fillText(v, r[0] + 22, r[1] + 68 + i * 24));
        } else { c.font = '600 14px Archivo, Arial'; c.fillText(p.f, lx, ly - 1); c.font = '400 13px Archivo, Arial'; c.fillText(feet(q.alt), lx, ly + 15); }
        c.globalAlpha = 1;
      }
    }
    if (pull > .7) {
      c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.65)'; c.font = '500 14px Archivo, Arial';
      for (const km of [30, 60, 90]) { const y = Y(km) - 6; if (y > 76 && !taken.some(b => Math.abs(b[0] + 30 - X(0)) < 66 && Math.abs(b[1] - y) < 32)) c.fillText(km + ' km', X(0), y); }
    }
    c.restore();
  }

  /* ---------- One frame of the scene ---------- */
  let sp = -1, shownBg = '', clean = false, bar = '';
  function paint(A, B, k) {                                 // squares on their way from one layout to the next
    const lift = Math.min(W, H) * .22;
    for (let i = 0; i < N; i++) {
      const d = (order[i] * .35 + (1 - B.x[i] / W) * .2), e = ease(span(k, d, d + .45)), m = Math.sin(Math.PI * e);
      const x = lerp(A.x[i], B.x[i], e) + side[i] * m * lift, y = lerp(A.y[i], B.y[i], e) - Math.abs(side[i]) * m * lift;
      const g = 1 - m * .35, w = Math.max(lerp(A.w[i], B.w[i], e) * g, m * 3), h = Math.max(lerp(A.h[i], B.h[i], e) * g, m * 3), j = i * 3;
      if (w < .3) continue;
      ctx.fillStyle = `rgb(${lerp(A.c[j], B.c[j], e) | 0},${lerp(A.c[j + 1], B.c[j + 1], e) | 0},${lerp(A.c[j + 2], B.c[j + 2], e) | 0})`;
      ctx.fillRect(x - w / 2, y - h / 2, w, h);
    }
  }
  function cover(L, k) {                                    // squares in place: k = 1 hides the picture, 0 has let it through
    for (let i = 0; i < N; i++) {
      const g = ease(span(k, order[i] * .6, order[i] * .6 + .4)); if (g < .02) continue;
      const w = L.w[i] * g, h = L.h[i] * g, j = i * 3;
      ctx.fillStyle = `rgb(${L.c[j]},${L.c[j + 1]},${L.c[j + 2]})`;
      ctx.fillRect(L.x[i] - w / 2, L.y[i] - h / 2, w, h);
    }
  }
  const rest = s => s === fly ? { r: box(false) } : onScreen(detail(s));
  const full = s => onScreen(whole(s, 1));

  function frameStage(t, dt) {
    const want = clamp(-stage.getBoundingClientRect().top / (innerHeight * UNIT), 0, END + .4);
    sp = sp < 0 || Math.abs(want - sp) > 3 ? want : sp + (want - sp) * (1 - Math.exp(-dt * 11));
    const p = sp, at = Math.floor((p - FIRST) / LEN), s = stops[clamp(at, 0, 3)], before = stops[s.i - 1], u = p - s.start;
    const flying = clamp(u / FLY), show = clamp((u - FLY) / SHOW), pull = ease(clamp((u - FLY - SHOW - HOLD) / PULL)), pan = clamp((u - FLY - SHOW - HOLD - PULL) / WHOLE), hide = s === fly ? 0 : clamp((u - LEN + HIDE) / HIDE);

    heroShift = -Math.min(1, p / .85) * H;
    heroBox.style.transform = `translateY(${heroShift.toFixed(1)}px)`;
    heroBox.style.visibility = p > .85 ? 'hidden' : '';
    if (p < 1.1) names.forEach(n => n.frame(t, dt));

    const bg = rgb(mix(before ? before.bg : YELLOW, s.bg, ease(span(flying, before ? .3 : .5, before ? .7 : .8))));
    if (bg !== shownBg) { pin.style.backgroundColor = bg; shownBg = bg; }
    const on = flying > .5 ? s.on : before ? before.on : 'light';
    if (on !== bar) { headBar.dataset.on = bar = on; }

    const up = flying === 1;
    stops.forEach(q => {
      const mine = q === s;
      q.media.classList.toggle('up', mine && up);
      q.say.classList.toggle('on', mine && show > .25 && pull < .25);
      q.note.classList.toggle('on', mine && pull > .85 && hide < .4);
      if (q.video) {                                        // fetch the next film early, play only what is on screen
        if (q.video.preload === 'none' && !saving && p > q.start - 2.2) { q.video.preload = 'auto'; q.video.load(); }
        const play = p > q.start - .1 && p < q.start + LEN + FLY;
        if (play && q.video.paused && q.video.readyState > 1) q.video.play().then(() => q.video.classList.add('on'), () => {});
        else if (!play && !q.video.paused) q.video.pause();
      }
    });
    tiles.classList.toggle('live', s === reels && pull === 1 && hide === 0);

    if (s === fly) {
      const a = box(false), b = [0, 0, W, H];
      drawSky(a.map((v, i) => lerp(v, b[i], pull)), pull, dt);
    } else place(s, pull, pan, dt);

    const busy = flying < 1 || show < 1 || hide > 0;
    if (busy || !clean) ctx.clearRect(0, 0, W, H);
    clean = !busy;
    if (!busy) return;
    if (flying < 1) {
      const from = before ? before.b : start;
      if (before) { const v = full(before); layGrid(from, v.r); colour(before, from, v.crop); } else layFace(t);
      const v = rest(s); layGrid(s.a, v.r);
      if (flying > 0) colour(s, s.a, v.crop);
      paint(from, s.a, flying);
    } else if (show < 1) { const v = rest(s); layGrid(s.a, v.r); colour(s, s.a, v.crop); cover(s.a, 1 - show); }
    else { const v = full(s); layGrid(s.b, v.r); colour(s, s.b, v.crop); cover(s.b, hide); }
  }
  const saving = !!navigator.connection?.saveData;

  function resize() {
    W = pin.clientWidth; H = pin.clientHeight; tall = isTall();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [canvas, sky.canvas]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
    sky.ctx = sky.canvas.getContext('2d'); sky.dpr = dpr; clean = false;
    stage.style.height = `calc(${((END + .5) * UNIT * 100).toFixed(1)}svh + 100svh)`;
  }

  /* ---------- Links into the scene ---------- */
  function go(id, behavior) {
    const s = stops.find(q => q.id === id); if (!s) return false;
    scrollTo({ top: stage.offsetTop + (s.start + FLY + SHOW + HOLD * .5) * innerHeight * UNIT, behavior });
    return true;
  }

  /* ---------- The last word: a line is drawn under it as it arrives ---------- */
  const quote = $('#quote'), more = $('.more'), end = $('.last-word');
  function frameRest() {
    const r = quote.getBoundingClientRect();
    if (r.top < innerHeight) {
      const below = end.getBoundingClientRect().bottom - r.bottom;
      quote.style.setProperty('--draw', ease(span(innerHeight - r.bottom, -r.height * .1, Math.min(innerHeight * .3, below * .85))).toFixed(3));
    }
    const m = more.getBoundingClientRect(), white = m.top <= 30 && m.bottom > 30;
    headBar.toggleAttribute('data-solid', white);
    if (m.top <= 30) { const on = white ? 'light' : 'dark'; if (on !== bar) headBar.dataset.on = bar = on; }
  }

  let last = 0;
  function tick(ms) {
    const t = ms / 1000, dt = Math.min(.05, t - last || .016);
    last = now = t; born ||= t;
    if (stage.getBoundingClientRect().bottom > 0) frameStage(t, dt); else stops.forEach(s => s.video && !s.video.paused && s.video.pause());
    frameRest();
    requestAnimationFrame(tick);
  }

  const layout = () => { names.forEach(n => n.fit()); if (moving) resize(); };
  async function begin() {
    try { await Promise.race([Promise.all([document.fonts.load('900 100px Archivo', 'Ujan'), document.fonts.ready]), new Promise(r => setTimeout(r, 2500))]); } catch { /* system type */ }
    if (moving) {
      $$('.media', stage).forEach((m, i) => { if (stops[i].w) { m.style.width = stops[i].w + 'px'; m.style.height = stops[i].h + 'px'; } });
      $$('.cards img').forEach((im, i) => im.style.setProperty('--i', i));
      fetch('assets/work/sky.json').then(r => r.json()).then(readSky).catch(() => {});
      addEventListener('click', e => {
        const a = e.target.closest?.('a[href^="#"]');
        if (a && go(a.hash.slice(1), 'smooth')) { e.preventDefault(); history.replaceState(null, '', a.hash); }
      });
    }
    layout();
    if (moving) { if (location.hash) go(location.hash.slice(1), 'instant'); requestAnimationFrame(tick); }
    document.fonts.addEventListener?.('loadingdone', layout);
    let width = innerWidth;                                 // phones fire resize when the address bar hides: refit only on a new width
    addEventListener('resize', () => { if (innerWidth !== width || !matchMedia('(pointer: coarse)').matches) { width = innerWidth; layout(); } });
  }
  begin();
})();

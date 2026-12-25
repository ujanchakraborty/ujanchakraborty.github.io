(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = (v, a, b) => clamp((v - a) / (b - a));
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = t => 1 - Math.pow(1 - t, 3);
  const moving = document.documentElement.classList.contains('js');
  const YELLOW = '#ffd60a', INK = '#111111', WHITE = '#ffffff', ORANGE = '#ff5311', SILVER = '#d5dadb';

  const pointer = { x: -1e4, y: -1e4, on: false };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.on = false; pointer.x = pointer.y = -1e4; });

  /* ---------- Type that stretches: a line whose letters trade width with each other ---------- */
  function stretchy(el, { lo, hi, reach, height }) {
    const dot = $('.dot', el);
    const text = el.textContent;
    el.textContent = '';
    const letters = [...text].map(c => {
      const s = document.createElement('span');
      s.textContent = c;
      el.append(s);
      return s;
    });
    if (dot) el.append(dot);
    const n = letters.length;
    let natural = 1, focus = .5, grow = moving ? 0 : 1, born = 0;

    function set(f, amount) {
      const g = letters.map((_, i) => Math.exp(-((((i + .5) / n - f) / reach) ** 2)));
      const fix = (n * reach * 1.6) / g.reduce((a, b) => a + b, 0);
      letters.forEach((s, i) => {
        const w = lerp(lo, hi, Math.min(1, g[i] * fix) * amount);
        s.style.fontVariationSettings = `"wdth" ${w.toFixed(1)}, "wght" 900`;
      });
    }
    function fit() {
      const room = el.parentElement.getBoundingClientRect().width;
      el.style.transform = 'none';
      el.style.fontSize = '100px';
      set(.5, 1);
      const w = el.offsetWidth;
      const size = Math.min(room / w * 100, height ? height() : 1e4);
      el.style.fontSize = size + 'px';
      natural = w * size / 100;
      return size;
    }
    function frame(t, dt) {
      if (!born) born = t;
      grow = out(span(t - born, .1, 1.5));
      const r = el.getBoundingClientRect();
      const near = pointer.on && pointer.y > r.top - 160 && pointer.y < r.bottom + 160;
      const want = near ? clamp((pointer.x - r.left) / r.width) : .5 + .44 * Math.sin(t * .8 - 1);
      focus += (want - focus) * (1 - Math.exp(-dt * (near ? 9 : 3)));
      set(focus, grow);
      el.style.transform = `scaleX(${lerp(1, natural / el.offsetWidth, grow).toFixed(4)})`;
    }
    return { fit, frame, el, dot };
  }

  // The contact line shows GitHub until the page carries an address in data-email.
  const address = $('#reach').dataset.email.trim();
  if (address) {
    $('#mail').textContent = address;
    $('.mail').href = $('#write').href = 'mailto:' + address;
    $('.mail').setAttribute('aria-label', 'Email ' + address);
    $('#write').textContent = 'Email me';
    $('#copy').hidden = false;
  }

  const portrait = () => innerWidth <= 860 || innerHeight > innerWidth;
  const hero = stretchy($('#everything'), { lo: 62, hi: 125, reach: .15, height: () => portrait() ? 1e4 : innerHeight * .44 });
  const mail = stretchy($('#mail'), { lo: 62, hi: 120, reach: .1 });
  const ido = $('.ido');

  /* ---------- The skill line: words get heavier as you scroll ---------- */
  const skill = $('#skill');
  const words = skill.textContent.trim().split(/\s+/).map(w => {
    const s = document.createElement('span');
    s.textContent = w;
    return s;
  });
  skill.textContent = '';
  words.forEach((w, i) => { if (i) skill.append(' '); skill.append(w); });

  /* ---------- Swarm: 2,048 squares are one human head, then a machine, then everything it builds ---------- */
  const stage = $('.stage'), heroBox = $('.hero'), caps = $$('.cap');
  const canvas = $('#swarm'), ctx = canvas.getContext('2d');
  const N = 2048;
  const px = new Float32Array(N), py = new Float32Array(N), ps = new Float32Array(N), pace = new Float32Array(N);
  for (let i = 0; i < N; i++) pace[i] = 4.5 + Math.random() * 6;
  let W = 0, H = 0, tall = false, rank = null, grid = null;
  const BEATS = [[1.05, 1.85], [1.85, 3], [3, 3.9], [3.9, 4.8], [4.8, 5.7], [5.7, 6.6], [6.6, 7.5], [7.5, 99]];

  const S = 480;
  const CROWD = [0, 1, 2, 3].flatMap(r => [...Array(5 - r % 2)].map((_, i) => [48 + (r % 2) * 48 + i * 96, 6 + r * 120]));
  const SKULL = { x: 226, y: 160, rx: 158, ry: 122 };
  const shapes = [
    c => { // a human head from the side, with the brain showing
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
      const fold = d => c.stroke(new Path2D(d));
      fold('M364 168C326 150 300 182 262 170S206 190 168 176');
      fold('M214 44C196 74 226 92 208 122S224 146 212 160');
      fold('M272 46C262 70 288 84 276 108S298 128 288 144');
      fold('M150 88C162 108 140 122 154 142S138 160 144 176');
      fold('M250 248C242 226 262 218 254 198');
      fold('M196 252C204 232 186 222 196 204');
      fold('M334 104C322 116 338 130 326 146');
      ink();
    },
    c => { // candles
      for (const [x, y, h] of [[8, 316, 104], [108, 232, 128], [208, 266, 84], [308, 128, 150], [408, 48, 168]]) {
        c.fillRect(x, y, 64, h); c.fillRect(x + 24, y - 38, 16, h + 76);
      }
    },
    c => { // aeroplane from above
      c.translate(240, 240); c.rotate(Math.PI / 4); c.translate(-240, -240);
      c.beginPath();
      c.moveTo(240, 8);
      c.bezierCurveTo(262, 22, 270, 60, 270, 100); c.lineTo(270, 168);
      c.lineTo(462, 300); c.lineTo(462, 342); c.lineTo(270, 284);
      c.lineTo(264, 392); c.lineTo(326, 440); c.lineTo(326, 470); c.lineTo(240, 446);
      c.lineTo(154, 470); c.lineTo(154, 440); c.lineTo(216, 392); c.lineTo(210, 284);
      c.lineTo(18, 342); c.lineTo(18, 300); c.lineTo(210, 168); c.lineTo(210, 100);
      c.bezierCurveTo(210, 60, 218, 22, 240, 8);
      c.fill();
    },
    c => { // front page
      c.fillRect(62, 20, 356, 440);
      c.globalCompositeOperation = 'destination-out';
      c.fillRect(92, 52, 296, 46);
      c.fillRect(92, 124, 296, 18);
      c.fillRect(92, 172, 166, 130);
      for (let y = 172; y < 302; y += 36) c.fillRect(284, y, 104, 18);
      for (let y = 332; y < 440; y += 36) { c.fillRect(92, y, 134, 18); c.fillRect(254, y, 134, 18); }
      c.globalCompositeOperation = 'source-over';
      c.beginPath(); c.moveTo(104, 290); c.lineTo(156, 212); c.lineTo(190, 254); c.lineTo(212, 230); c.lineTo(246, 290); c.fill();
    },
    c => { // vertical clip
      c.beginPath(); c.roundRect(112, 10, 256, 460, 34); c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.roundRect(134, 34, 212, 412, 16); c.fill();
      c.globalCompositeOperation = 'source-over';
      c.beginPath(); c.moveTo(190, 130); c.lineTo(308, 204); c.lineTo(190, 278); c.fill();
      c.fillRect(160, 330, 160, 26); c.fillRect(186, 376, 108, 26);
    },
    c => { // two screens, one cursor
      const screen = (x, y, w, h) => {
        c.fillRect(x, y, w, h);
        c.globalCompositeOperation = 'destination-out'; c.fillRect(x + 18, y + 18, w - 36, h - 36);
        c.globalCompositeOperation = 'source-over';
        c.fillRect(x + w / 2 - 14, y + h, 28, 40); c.fillRect(x + w / 2 - 52, y + h + 34, 104, 18);
      };
      screen(4, 110, 226, 170); screen(250, 110, 226, 170);
      c.save(); c.translate(196, 158); c.scale(1.5, 1.5);
      c.globalCompositeOperation = 'destination-out'; c.fillRect(-8, -12, 74, 104);
      c.globalCompositeOperation = 'source-over';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 74); c.lineTo(18, 57); c.lineTo(31, 86); c.lineTo(45, 80); c.lineTo(32, 52); c.lineTo(56, 52); c.fill();
      c.restore();
    },
    c => { // an audience
      for (const [x, y] of CROWD) {
        c.beginPath(); c.arc(x, y + 27, 25, 0, 7); c.fill();
        c.beginPath(); c.roundRect(x - 41, y + 60, 82, 46, [34, 34, 0, 0]); c.fill();
      }
    }
  ];
  let targets = [];

  const blend = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');

  function sample(draw) {
    const o = document.createElement('canvas');
    o.width = o.height = S;
    const c = o.getContext('2d', { willReadFrequently: true });
    c.save(); draw(c); c.restore();
    const a = c.getImageData(0, 0, S, S).data;
    const grab = d => {
      const pts = [];
      for (let y = d / 2; y < S; y += d) for (let x = d / 2; x < S; x += d)
        if (a[((y | 0) * S + (x | 0)) * 4 + 3] > 128) pts.push([x / S - .5, y / S - .5]);
      return pts;
    };
    let lo = 3, hi = 16;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (grab(m).length > N) lo = m; else hi = m; }
    const pts = grab(hi).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    return { pts, d: hi / S };
  }

  function resizeStage() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tall = H > W;
    const cols = tall ? 32 : 64, rows = N / cols;
    grid = new Float32Array(N * 2);
    rank = new Uint16Array(N);
    for (let i = 0; i < N; i++) {                           // column by column, the order the shapes are sorted in
      grid[i * 2] = Math.floor(i / rows) - (cols - 1) / 2; grid[i * 2 + 1] = i % rows - (rows - 1) / 2;
      rank[i] = i;
    }
  }

  let shown = -1;
  function frameStage(t, dt) {
    const p = -stage.getBoundingClientRect().top / (innerHeight * .7);
    const beat = BEATS.findIndex(b => p >= b[0] && p < b[1]);
    if (beat !== shown) { caps.forEach((c, i) => c.classList.toggle('on', i === beat)); shown = beat; }
    stage.dataset.on = p > .97 ? 'dark' : 'light';
    heroBox.style.visibility = p > 1.02 ? 'hidden' : '';
    ctx.clearRect(0, 0, W, H);
    if (p <= 0) return;

    // The full stop swallows the screen.
    if (p < 1.02) {
      const r = hero.dot.getBoundingClientRect(), o = canvas.getBoundingClientRect();
      const e = Math.pow(clamp(p), 2.4);
      const l = lerp(r.left - o.left, -2, e), top = lerp(r.top - o.top, -2, e);
      const rt = lerp(r.right - o.left, W + 2, e), b = lerp(r.bottom - o.top, H + 2, e);
      ctx.fillStyle = INK; ctx.fillRect(l, top, rt - l, b - top);
      for (let i = 0; i < N; i++) { px[i] = W / 2; py[i] = H * .42; ps[i] = 0; }
      return;
    }
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);

    const cx = W / 2, cy = H * .42;
    const cols = tall ? 32 : 64, rows = tall ? 64 : 32;
    const cell = Math.min(W * .94 / cols, H * .66 / rows);
    if (p < 3) {
      const human = targets[0], m = human.pts.length, box = Math.min(W * .9, H * .7);
      const born = out(span(p, 1.02, 1.36)), burst = span(p, 1.8, 2.6), k = 1 - Math.exp(-dt * 13);
      for (const brain of [false, true]) {
        ctx.fillStyle = brain ? blend(ORANGE, YELLOW, span(burst, .35, .9)) : YELLOW;
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const q = human.pts[Math.floor(rank[i] * m / N)];
          if (q.brain !== brain) continue;
          const f = ease(span(burst, (1 - q.far) * .5, (1 - q.far) * .5 + .5));      // the face goes first, the brain last
          const gx = grid[i * 2] * cell, gy = grid[i * 2 + 1] * cell;
          const think = brain ? .74 + .26 * Math.sin(t * 4 - q.far * 16) : 1;
          const pulse = .72 + .28 * Math.sin(t * 3.2 - Math.hypot(gx, gy) / cell * .42);
          const size = lerp(human.d * box * .86 * born * think, cell * .9 * pulse, f);
          px[i] += (cx + lerp(q[0] * box * born, gx, f) - px[i]) * k;
          py[i] += (cy + lerp(q[1] * box * born, gy, f) - py[i]) * k;
          ps[i] += (size - ps[i]) * k;
          ctx.rect(px[i] - ps[i] / 2, py[i] - ps[i] / 2, ps[i], ps[i]);
        }
        ctx.fill();
      }
      return;
    }
    ctx.fillStyle = YELLOW;
    ctx.beginPath();
    {
      const shape = targets[clamp(beat - 1, 1, targets.length - 1)];
      const box = Math.min(W * .9, H * .7), size = shape.d * box * .86, m = shape.pts.length;
      const sway = Math.sin(t * 1.1) * box * .012, rect = canvas.getBoundingClientRect();
      const mx = pointer.x - rect.left, my = pointer.y - rect.top, R = box * .17;
      for (let i = 0; i < N; i++) {
        const q = shape.pts[Math.floor(rank[i] * m / N)];
        let tx = cx + q[0] * box, ty = cy + q[1] * box + (q[2] === undefined ? sway : Math.abs(Math.sin(t * 2.6 + q[2])) * box * -.022);
        const dx = tx - mx, dy = ty - my, d = Math.hypot(dx, dy);
        if (d < R && d > 0) { const push = (R - d) * .9 / d; tx += dx * push; ty += dy * push; }
        const k = 1 - Math.exp(-dt * pace[i]);
        px[i] += (tx - px[i]) * k; py[i] += (ty - py[i]) * k; ps[i] += (size - ps[i]) * k;
        ctx.rect(px[i] - ps[i] / 2, py[i] - ps[i] / 2, ps[i], ps[i]);
      }
    }
    ctx.fill();
  }

  /* ---------- Project scenes ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (box, inner) => {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', box);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = inner;
    return s;
  };
  const at = (el, x, y, more = '') => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) ${more}`);

  const scenes = {
    /* The algo at work: it buys a breakout, trails a stop loss under it, and gets out when the stop is hit. */
    trade(root) {
      const M = 160, V = 36, DX = 16.4, TOP = 96, BOT = 470, TAU = 2 * Math.PI / M;
      const noise = i => { const x = Math.sin((((i % M) + M) % M) * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
      const price = i => 100 + 9 * Math.sin(i * TAU * 2 + .6) + 6 * Math.sin(i * TAU * 5 + 2) + 3.2 * Math.sin(i * TAU * 13) + 3.4 * (noise(i) - .5);
      const candle = i => { const o = price(i), c = price(i + 1); return { o, c, h: Math.max(o, c) + noise(i + 40) * 1.7, l: Math.min(o, c) - noise(i + 80) * 1.7 }; };
      const C = [...Array(M).keys()].map(candle), at_ = i => C[((i % M) + M) % M];
      const least = (i, n) => { let v = 1e9; for (let k = 0; k < n; k++) v = Math.min(v, at_(i - k).l); return v; };
      const most = (i, n) => { let v = -1e9; for (let k = 1; k <= n; k++) v = Math.max(v, at_(i - k).h); return v; };
      const plan = [];
      let stop = null;
      for (let i = 0; i < M * 2; i++) {                        // twice round, so the loop joins up
        const now = { stop: null, buy: false, out: false };
        if (stop !== null) {
          if (at_(i).l <= stop) { now.out = true; now.stop = stop; stop = null; }
          else { stop = Math.max(stop, least(i - 1, 6)); now.stop = stop; }
        } else if (at_(i).c > most(i, 12)) { stop = least(i, 5); now.buy = true; now.stop = stop; }
        plan[i % M] = now;
      }
      const s = svg('0 0 640 600', `
        <g>${[...Array(V)].map(() => `<g class="bar"><rect class="vol" width="11" fill="#3a3a3a"/><rect class="wick" x="4.5" width="2"/><rect class="body" width="11"/><rect class="stop" x="-3" width="${DX + .6}" height="5" fill="${ORANGE}"/></g>`).join('')}</g>
        <line class="now" x2="672" stroke="${WHITE}" stroke-width="2" stroke-dasharray="3 7"/><circle class="tip" r="7" fill="${WHITE}"/>
        ${[0, 1, 2, 3].map(() => `<g class="mark"><path/><text text-anchor="middle" font-size="26" fill="${WHITE}"></text></g>`).join('')}
        <text class="state" x="0" y="44" font-size="34" fill="${WHITE}"></text>
        <text class="lab" font-size="26" text-anchor="end" fill="${ORANGE}">stop loss</text>`);
      root.append(s);
      const bars = $$('.bar', s).map(g => ({ g, vol: $('.vol', g), wick: $('.wick', g), body: $('.body', g), stop: $('.stop', g) }));
      const marks = $$('.mark', s).map(g => ({ g, path: $('path', g), text: $('text', g) }));
      const now = $('.now', s), tip = $('.tip', s), state = $('.state', s), lab = $('.lab', s);
      let lo = null, hi = null;
      const box = (r, y1, y2) => { r.setAttribute('y', Math.min(y1, y2).toFixed(1)); r.setAttribute('height', Math.max(2, Math.abs(y2 - y1)).toFixed(1)); };
      return t => {
        const f = t * 2.4 + 20, base = Math.floor(f), part = f - base, live = base + V - 1;
        let a = 1e9, b = -1e9;
        for (let k = 0; k < V; k++) { const c = at_(base + k); a = Math.min(a, c.l); b = Math.max(b, c.h); }
        lo = lo === null ? a : lo + (a - lo) * .06; hi = hi === null ? b : hi + (b - hi) * .06;
        const Y = v => TOP + (hi - v) / (hi - lo) * (BOT - TOP);
        let used = 0, tipY = 0, tipX = 0;
        bars.forEach((r, k) => {
          const i = base + k, c = at_(i), p = plan[((i % M) + M) % M], forming = i === live, x = (k - part) * DX;
          const close = forming ? lerp(c.o, c.c, part) + Math.sin(t * 9) * .25 * (1 - part) : c.c, up = close >= c.o;
          at(r.g, x, 0);
          r.g.style.opacity = k === 0 ? 1 - part : 1;
          const tone = up ? YELLOW : WHITE;
          r.body.setAttribute('fill', tone); r.wick.setAttribute('fill', tone);
          box(r.body, Y(c.o), Y(close));
          box(r.wick, Y(forming ? Math.max(c.o, close) : c.h), Y(forming ? Math.min(c.o, close) : c.l));
          const vol = (18 + noise(i + 11) * 62) * (forming ? part : 1);
          box(r.vol, 590 - vol, 590);
          r.stop.style.display = p.stop !== null && !forming ? '' : 'none';
          if (p.stop !== null) r.stop.setAttribute('y', (Y(p.stop) - 2.5).toFixed(1));
          if ((p.buy || p.out) && !forming && used < marks.length) {
            const m = marks[used++], y = Y(p.buy ? c.l : c.h);
            m.g.style.display = ''; m.g.style.opacity = clamp(k / 2);
            at(m.g, x + 5.5, p.buy ? Math.max(y, Y(p.stop)) + 14 : y - 14);
            m.path.setAttribute('d', p.buy ? 'M0 0l13 20h-26z' : 'M0 0l13-20h-26z');
            m.path.setAttribute('fill', p.buy ? YELLOW : ORANGE);
            m.text.textContent = p.buy ? 'Long' : 'Exit';
            m.text.setAttribute('y', p.buy ? 48 : -29);
          }
          if (forming) { tipX = x + 5.5; tipY = Y(close); }
        });
        for (let k = used; k < marks.length; k++) marks[k].g.style.display = 'none';
        tip.setAttribute('cx', tipX + 14); tip.setAttribute('cy', tipY);
        now.setAttribute('x1', tipX + 14); now.setAttribute('y1', tipY); now.setAttribute('y2', tipY);
        const last = plan[((live - 1) % M + M) % M], inside = last.stop !== null && !last.out;
        const says = inside ? 'Position open' : 'Scanning for a setup';
        if (state.textContent !== says) state.textContent = says;
        const fresh = [1, 2, 3, 4, 5, 6, 7].some(k => plan[((live - k) % M + M) % M].buy);   // leave room for the Long marker
        lab.style.opacity = inside && !fresh ? 1 : 0;
        if (inside) { lab.setAttribute('x', 640); lab.setAttribute('y', Math.min(496, Y(last.stop) + 32).toFixed(1)); }
      };
    },

    /* One raw clip, rendered in all 22 styles. Every tile plays the same person. */
    reels(root) {
      const r = (x, y, w, h, c, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`;
      const who = (c, more = '') => `<use href="#reel-who" fill="${c}" ${more}/>`;
      const small = (c, x = 20, y = 62, z = .6) => `<g transform="translate(${x} ${y}) scale(${z})">${who(c)}</g>`;
      const word = (w, x, y, z, c, more = '') => `<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="middle" style="font-weight:900;font-stretch:62%" ${more}>${w}</text>`;
      const lines = (x, y, ws, c, h = 6, gap = 11) => ws.map((w, i) => r(x, y + i * gap, w, h, c)).join('');
      const chart = c => [0, 1, 2, 3, 4, 5, 6].map(i => r(15 + i * 10, 40 - [4, 12, 8, 18, 14, 24, 28][i], 5, 14, i % 3 === 1 ? '#e2443f' : c)).join('');
      const styles = [                                       // the real 22, in miniature
        ['#0b0b0b', word('YES', 49, 70, 68, '#dd1c2e') + who('#cfa587')],
        ['#f4ece6', `<g transform="translate(12 -10)">${who('#dccfca')}</g>` + who('#cd8b92')],
        ['#ffffff', r(12, 14, 74, 10, '#111') + who('#d0601f', 'stroke="#2b1208" stroke-width="5" paint-order="stroke"')],
        ['#520f18', r(12, 34, 74, 88, '#f5e5a8') + `<svg x="12" y="34" width="74" height="88" viewBox="0 20 98 116">${who('#8a5c32')}</svg><circle cx="12" cy="122" r="10" fill="#d8414a"/><circle cx="26" cy="130" r="8" fill="#f0dcc0"/>`],
        ['#1b2320', who('#8f6c4f') + lines(6, 54, [22, 16, 20], '#efe3c8') + lines(72, 60, [20, 14], '#efe3c8')],
        ['#f2ede6', who('#5d1427') + r(22, 52, 54, 11, '#f8b4c5')],
        ['#0b0b0b', r(0, 22, 98, 98, '#fff') + r(0, 58, 98, 22, '#ffd60a') + `<svg y="22" width="98" height="98" viewBox="0 30 98 98">${who('#4b4b4b')}</svg>`],
        ['#6c2bd9', who('#c08c69', 'stroke="#b8ff2c" stroke-width="9" paint-order="stroke"') + r(18, 118, 62, 12, '#b8ff2c')],
        ['#f5f5f3', `<g transform="translate(-26 -44) scale(1.5)">${who('#d3d3d1')}</g><g transform="translate(-14 14) scale(.92)">${who('#d1742c')}</g>` + lines(62, 26, [30, 24, 28], '#111', 8, 13)],
        ['#efc4c4', `<path d="M0 0l40 30L10 70zM98 20L60 60l38 30zM0 142l50-40 30 40z" fill="#e3adae"/><path d="M40 30l58-10V0H0z" fill="#f8d9d8"/>` + who('#741e2e')],
        ['#000000', `<g transform="translate(-17 22) scale(.86)">${who('#b98a6c', 'stroke="#e0202f" stroke-width="6" paint-order="stroke"')}</g><g transform="translate(31 22) scale(.86)">${who('#8c664d', 'stroke="#e0202f" stroke-width="6" paint-order="stroke"')}</g>`],
        ['#0a0a0a', r(0, 34, 98, 78, '#efe6d2') + r(0, 62, 98, 20, '#7b1a2b') + `<svg y="34" width="98" height="78" viewBox="0 36 98 78">${who('#3c3c3c')}</svg>` + r(20, 14, 58, 8, '#fff')],
        ['#ffffff', who('#2b2b2b') + `<path d="M12 30q6-14 12 0t12 0 12 0 12 0 12 0" fill="none" stroke="#111" stroke-width="3.5" stroke-linecap="round"/>`],
        ['#080808', `<g transform="translate(-20 6)">${who('#6e4a34')}</g><g class="strobe">${word('NOW', 70, 74, 44, '#ee1f30')}</g>`],
        ['#d5202a', `<path d="M98 0v142H30z" fill="#f2e6cf"/>` + who('#e2b28d')],
        ['#141414', r(8, 10, 82, 52, '#20302a') + chart('#35c27b') + small('#9a8f8c')],
        ['#000000', r(0, 30, 98, 82, '#14181c') + `<svg y="30" width="98" height="82" viewBox="0 34 98 82">${who('#c99e7d')}</svg><path d="M30 44h38v40H30zM68 44l22-22M30 84L8 104" fill="none" stroke="#8effc1" stroke-width="2" stroke-dasharray="5 4"/>`],
        ['#000000', r(0, 30, 98, 82, '#1d1a18') + `<svg y="30" width="98" height="82" viewBox="0 34 98 82">${who('#c99e7d')}</svg>` + r(24, 118, 50, 9, '#fff')],
        ['#0a1233', `<g fill="none" stroke="#4a68d8" stroke-width="2"><circle cx="49" cy="58" r="36"/>${[...Array(12)].map((_, i) => `<path d="M49 58v-36" transform="rotate(${i * 30} 49 58)"/>`).join('')}</g>` + who('#bd9170') + r(20, 10, 20, 4, '#ff9933') + r(40, 10, 20, 4, '#fff') + r(60, 10, 20, 4, '#138808')],
        ['#171717', r(6, 8, 86, 54, '#2a2a2a') + lines(14, 18, [54, 66, 40], '#e9e9e9', 5, 12) + word('BIG', 49, 98, 46, '#e3202e') + small('#b58e72', 20, 64)],
        ['#efe5cf', `<path d="M17 58a32 32 0 0 1 64 0" fill="none" stroke="#1a1a1a" stroke-width="5"/><path d="M49 58L70 34" stroke="#c9202c" stroke-width="5"/>` + small('#3a3230', 20, 52) + r(0, 126, 98, 16, '#111')],
        ['#000000', r(8, 12, 82, 62, '#f4f4f4', 'rx="6"') + lines(16, 24, [48, 60, 34, 52], '#222', 5, 11) + small('#8d8d8d', 27, 78, .45)]
      ];
      const W = 98, H = 142, spots = [];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) if (!(y === 1 && (x === 2 || x === 3))) spots.push([6 + x * 106, 4 + y * 150]);
      const mid = [271, 225];
      const order = spots.map((p, i) => [i, Math.hypot(p[0] + W / 2 - mid[0] - 49, p[1] + H / 2 - mid[1])]).sort((a, b) => a[1] - b[1]).map(p => p[0]);
      const s = svg('0 0 640 600', `
        <defs><g id="reel-who"><g class="nod"><ellipse cx="49" cy="66" rx="16" ry="20"/><path d="M4 150c0-36 16-46 34-49V86h22v15c18 3 34 13 34 49z"/></g></g></defs>
        ${spots.map(p => `<rect x="${p[0] + 2}" y="${p[1] + 2}" width="${W - 4}" height="${H - 4}" fill="none" stroke="${INK}" stroke-width="3" opacity=".3"/>`).join('')}
        <g class="raw"><svg x="218" y="154" width="204" height="142" viewBox="0 0 204 142">${r(0, 0, 204, 142, '#7f8a8e')}${r(0, 0, 60, 142, '#717c80')}<g transform="translate(43 -14) scale(1.12)">${who('#c79f83')}</g>${r(0, 108, 204, 34, INK)}<text x="102" y="133" text-anchor="middle" font-size="26" fill="${YELLOW}">raw clip</text></svg></g>
        ${styles.map((d, i) => `<g class="tile"><svg x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${r(0, 0, W, H, d[0])}${d[1]}</svg><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" fill="none" stroke="${INK}" stroke-width="2"/></g>`).join('')}`);
      root.append(s);
      const nod = $('.nod', s), tiles = $$('.tile', s), strobe = $('.strobe', s);
      return t => {
        const u = t % 14;
        nod.setAttribute('transform', `translate(${(Math.sin(t * 2) * 2).toFixed(2)} ${(Math.sin(t * 4.6) * 2.4).toFixed(2)})`);
        strobe.style.opacity = Math.floor(t * 7) % 4 === 1 ? .15 : 1;
        order.forEach((spot, n) => {
          const from = .5 + n * .2, a = out(span(u, from, from + .55)), z = a * (1 - ease(span(u, 12.9 + n * .02, 13.4 + n * .02)));
          const p = spots[spot];
          at(tiles[n], lerp(320, p[0] + W / 2, a), lerp(225, p[1] + H / 2, a), `scale(${z.toFixed(3)})`);
          tiles[n].style.display = z > .002 ? '' : 'none';
        });
      };
    },

    /* A jet crosses. The message lands 60 s early, the sound lands late. */
    fly(root) {
      const DEEP = '#d63c00';
      const s = svg('0 0 640 600', `
        <g fill="${DEEP}">
          <path d="M-20 540V452h48v-34h44v52h38v-96h56v70h34v96zM432 540v-74h42v-58h50v36h44v-62h48v92h44v66z"/>
        </g>
        <g fill="none" stroke="${WHITE}" stroke-width="4"><circle class="w"/><circle class="w"/><circle class="w"/></g>
        <line class="up" x1="320" x2="320" y1="150" y2="410" stroke="${INK}" stroke-width="4" stroke-dasharray="3 13" stroke-linecap="round"/>
        <rect x="-30" y="540" width="760" height="60" fill="${INK}"/>
        <g class="man" fill="${INK}">
          <circle cx="320" cy="452" r="15"/>
          <path d="M302 472h36a7 7 0 0 1 7 7v35h-10v28h-13v-24h-4v24h-13v-28h-10v-35a7 7 0 0 1 7-7z"/>
          <path d="M344 474l22 16-7 9-20-13z"/><rect x="360" y="470" width="13" height="24" rx="3" fill="${YELLOW}"/>
        </g>
        <g class="say"><path class="bub" fill="${WHITE}"/><text text-anchor="middle" font-size="27" fill="${INK}"></text></g>
        <g class="jet" fill="${INK}">
          <path d="M-88-8l-14-46h22l30 42z"/>
          <path d="M-92-6c0-7 16-9 34-9H62c22 0 40 9 40 16S84 13 62 13h-110c-26 0-44-8-44-19z"/>
          <path d="M-80 0l-26 12h20l34-10z"/>
          <rect x="4" y="16" width="36" height="14" rx="7"/>
          <path d="M30 4l-62 44h22L56 6z" stroke="${ORANGE}" stroke-width="2.5"/>
          <path d="M84-7c6 1 10 3 13 6H80z" fill="${ORANGE}"/>
          <path d="M-46-5H70" stroke="${ORANGE}" stroke-width="4" stroke-dasharray="4 7"/>
        </g>
        <text class="count" text-anchor="middle" font-size="30" fill="${INK}"></text>`);
      root.append(s);
      const jet = $('.jet', s), count = $('.count', s), say = $('.say', s), bub = $('.bub', s), line = $('text', say), up = $('.up', s), waves = $$('.w', s);
      waves.forEach(w => { w.setAttribute('cx', 320); w.setAttribute('cy', 104); });
      let was = '';
      return t => {
        const sec = -70 + (t % 12) * 10.5, x = 320 + sec * 5.2;
        at(jet, x, 100 - sec * .12);
        at(count, clamp(x, 70, 570), 186);
        count.textContent = sec < -1 ? `${Math.ceil(-sec)} s away` : sec < 5 ? '' : `${Math.floor(sec)} s past`;
        const msg = sec > -60 && sec < -24 ? 'Overhead in 60 s' : sec > -6 && sec < 12 ? 'Look up' : sec > 29 && sec < 50 ? 'Now you hear it' : '';
        if (msg && msg !== was) {
          line.textContent = msg;
          const w = msg.length * 14.5 + 44;
          bub.setAttribute('d', `M${-w / 2}-62H${w / 2}V-14H12L0 2-12-14H${-w / 2}z`);
          line.setAttribute('y', -29);
        }
        was = msg || was;
        const size = msg ? out(span(sec, msg[0] === 'O' ? -60 : msg[0] === 'L' ? -6 : 29, (msg[0] === 'O' ? -60 : msg[0] === 'L' ? -6 : 29) + 3)) : 0;
        at(say, 320, 424, `scale(${size.toFixed(3)})`);
        up.style.opacity = sec > -6 && sec < 12 ? 1 : 0;
        waves.forEach((w, i) => {
          const r = (sec - i * 2.6) / 29 * 345;
          w.setAttribute('r', Math.max(0, r).toFixed(1));
          w.style.opacity = r > 0 ? clamp(1.25 - r / 360) : 0;
        });
      };
    },

    /* Five city cards dealt round and round. */
    minutes(root) {
      const arch = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z"/>`;
      const spire = (x, y, w, h) => `<path d="M${x - w / 2} ${y}c0-${h * .5} ${w * .2}-${h * .8} ${w / 2 - 3}-${h}h6c${w * .3} ${h * .2} ${w / 2 - 3} ${h * .5} ${w / 2 - 3} ${h}z"/><rect x="${x - 1.5}" y="${y - h - 14}" width="3" height="16"/>`;
      const cities = [
        ['Kolkata', YELLOW, INK, (f) => `<g fill="none" stroke="${f}" stroke-width="7"><path d="M8 236h244"/><path d="M8 230Q58 214 76 132Q130 210 184 132Q202 214 252 230"/><path d="M76 132V262M184 132V262"/><path stroke-width="4" d="M30 222v14M48 202v34M98 172v64M116 188v48M144 188v48M162 172v64M212 202v34M230 222v14"/></g>`],
        ['Mumbai', ORANGE, INK, (f, b) => `<g fill="${f}"><path d="M44 262V160h172v102z"/><path d="M38 150h184v12H38z"/>${[56, 100, 160, 204].map(x => `<rect x="${x - 9}" y="126" width="18" height="26"/><path d="M${x - 11} 128a11 13 0 0 1 22 0z"/>`).join('')}</g>${arch(100, 178, 60, 84, b)}${arch(56, 200, 28, 62, b)}${arch(176, 200, 28, 62, b)}`],
        ['Delhi', INK, WHITE, (f, b) => `<g fill="${f}"><path d="M74 262V148h112v114z"/><path d="M64 136h132v13H64zM84 122h92v15H84zM100 112h60v11h-60z"/></g>${arch(102, 172, 56, 90, b)}`],
        ['Varanasi', SILVER, INK, (f, b) => `<g fill="${f}">${spire(78, 212, 54, 76)}${spire(136, 212, 66, 98)}${spire(196, 212, 46, 62)}<path d="M36 212h188v10h10v10h10v10h10v8H6v-8h10v-10h10v-10h10z"/></g><path d="M60 254h92l-14 14H78z" fill="${b}" stroke="${f}" stroke-width="5"/>`],
        ['Amravati', WHITE, INK, (f, b) => `<g fill="${f}">${spire(130, 226, 96, 112)}<path d="M42 262v-44h176v44zM34 208h192v12H34z"/><path d="M131 100h34l-9 9 9 9h-34z"/></g>${arch(114, 226, 32, 36, b)}`]
      ];
      const s = svg('0 0 640 600', cities.map(([name, bg, fg, art]) => `
        <g class="card"><rect x="-130" y="-170" width="260" height="340" fill="${bg}" stroke="${INK}" stroke-width="4"/>
          <g transform="translate(-130 -170)">
            <text x="20" y="62" font-size="50" fill="${fg}" style="font-stretch:62%;font-weight:900">${name}</text>
            <text x="20" y="92" font-size="24" fill="${fg}" style="font-weight:600">minutes</text>
            ${art(fg, bg)}
            <rect x="20" y="284" width="220" height="12" fill="${fg}"/><rect x="20" y="306" width="150" height="12" fill="${fg}"/>
          </g></g>`).join(''));
      root.append(s);
      const cards = $$('.card', s);
      let order = '';
      return t => {
        const step = t / 1.9, move = Math.floor(step) + ease(span(step % 1, .45, 1));
        const pos = cards.map((c, i) => {
          const q = (((i - move + 2.5) % 5) + 5) % 5 - 2.5, d = Math.abs(q);
          at(c, 344 + q * 114, 300 + q * q * 17, `rotate(${(q * 7).toFixed(2)}) scale(${(1.18 - d * .2).toFixed(3)})`);
          c.style.opacity = clamp((2.5 - d) * 4);
          return [i, d];
        });
        const now = pos.sort((a, b) => b[1] - a[1]).map(p => p[0]).join('');
        if (now !== order) { order = now; [...now].forEach(i => s.append(cards[i])); }
      };
    },

    /* A long recording runs past; the good bits drop out as vertical clips. */
    clips(root) {
      const says = [['nobody', 'does', 'this'], ['wait', 'for', 'it'], ['clip', 'that', 'now']];
      const tones = [ORANGE, WHITE, SILVER], X = [16, 226, 436], BAR = 13;
      const s = svg('0 0 640 600', `
        <rect x="-30" y="24" width="760" height="124" fill="${INK}"/>
        <g class="bars">${[...Array(62)].map(() => `<rect width="7" rx="1"/>`).join('')}</g>
        <path d="M262 36V8h28M378 36V8h-28M262 136v28h28M378 136v28h-28" fill="none" stroke="${INK}" stroke-width="7"/>
        ${tones.map((c, i) => `<g class="cut"><rect class="bg" fill="${INK}"/><g class="who">
          <clipPath id="cl${i}"><rect width="188" height="334"/></clipPath>
          <g clip-path="url(#cl${i})" fill="${c}"><g class="nod"><ellipse cx="94" cy="122" rx="42" ry="51"/><path d="M-6 334c0-94 40-136 78-142v-26h44v26c38 6 78 48 78 142z"/><path d="M50 116c-6-60 94-66 88 0-10-26-30-30-44-30s-34 4-44 30z" fill="${INK}"/></g></g>
          <rect class="plate" y="246" height="52" fill="${YELLOW}"/><text x="94" y="283" text-anchor="middle" font-size="36" fill="${INK}" style="font-weight:900;font-stretch:75%"></text></g></g>`).join('')}`);
      root.append(s);
      const bars = $$('.bars rect', s), cuts = $$('.cut', s);
      const parts = cuts.map(c => ({ bg: $('.bg', c), who: $('.who', c), nod: $('.nod', c), plate: $('.plate', c), text: $('text', c), c }));
      return t => {
        const loop = 10, u = t % loop, off = t * 78;
        bars.forEach((b, i) => {
          const n = i + Math.floor(off / BAR), x = -70 + i * BAR - off % BAR;
          const world = (x - 320) / 78 + u;                       // when this bar reaches the finder
          const hot = says.some((_, j) => Math.abs(world - (1 + j * 2.2)) < .42);
          const h = (14 + 40 * Math.abs(Math.sin(n * 1.7) * Math.cos(n * .61))) * (hot ? 1.9 : 1);
          b.setAttribute('x', x.toFixed(1)); b.setAttribute('y', (86 - h / 2).toFixed(1)); b.setAttribute('height', h.toFixed(1));
          b.setAttribute('fill', x < -26 ? 'none' : hot ? YELLOW : '#7a7a7a');
        });
        parts.forEach((q, j) => {
          const start = 1.1 + j * 2.2, e = ease(span(u, start, start + .8)), leave = ease(span(u, loop - .9, loop - .1));
          q.c.style.opacity = u > start ? 1 : 0;
          const x = lerp(286, X[j], e), y = lerp(36, 206, e) + leave * 460, w = lerp(68, 188, e), h = lerp(100, 334, e);
          for (const [k, v] of [['x', x], ['y', y], ['width', w], ['height', h]]) q.bg.setAttribute(k, v.toFixed(1));
          at(q.who, x, y, `scale(${(w / 188).toFixed(3)} ${(h / 334).toFixed(3)})`);
          at(q.nod, Math.sin(t * 2.1 + j) * 3, Math.sin(t * 5.2 + j * 2) * 3);
          const word = says[j][Math.floor(t * 2.6 + j) % 3];
          if (q.text.textContent !== word) {
            q.text.textContent = word;
            const pw = word.length * 19 + 32;
            q.plate.setAttribute('x', 94 - pw / 2); q.plate.setAttribute('width', pw);
          }
        });
      };
    },

    /* Pick up text on one PC, slide across, put it down on the other. */
    desk(root) {
      const lines = (id, x, y) => [96, 128, 78, 112].map((w, i) => `<rect class="${id}" x="${x}" y="${y + i * 26}" width="${w}" height="14" fill="${INK}"/>`).join('');
      const s = svg('0 0 640 600', `
        <rect x="-30" y="430" width="760" height="190" fill="#aab2b4"/>
        <path d="M-30 430h760v10H-30z" fill="#8c9698"/>
        <path d="M130 380h56l10 50h-76z" fill="${INK}"/><path d="M92 424h132v12H92z" fill="${INK}"/>
        <rect x="0" y="120" width="316" height="266" fill="${INK}"/><rect x="14" y="134" width="288" height="230" fill="${WHITE}"/>
        <rect x="14" y="134" width="288" height="26" fill="${YELLOW}"/>
        <path d="M356 232h268v182H356z" fill="${INK}"/><path d="M368 244h244v158H368z" fill="${WHITE}"/><path d="M368 244h244v22H368z" fill="${ORANGE}"/>
        <path d="M336 414h308l14 20H322z" fill="${INK}"/>
        <rect class="sel" x="38" y="184" height="110" fill="${YELLOW}"/>
        ${lines('la', 46, 192)}${lines('lb', 388, 286)}
        <g><rect x="60" y="484" width="300" height="78" rx="6" fill="${INK}"/>${[0, 1, 2].map(r => [...Array(11)].map((_, k) => `<rect x="${72 + k * 25.4}" y="${494 + r * 21}" width="21" height="16" fill="${(r + k) % 9 === 4 ? YELLOW : '#4a4f50'}"/>`).join('')).join('')}</g>
        <g class="mouse"><rect x="-24" y="-38" width="48" height="76" rx="24" fill="${INK}"/><rect x="-3" y="-26" width="6" height="18" rx="3" fill="${YELLOW}"/></g>
        <g class="cur"><g class="load"><rect x="26" y="26" width="104" height="44" fill="${YELLOW}" stroke="${INK}" stroke-width="4"/><text x="78" y="57" font-size="27" text-anchor="middle" fill="${INK}">2 MB</text></g>
          <path d="M0 0v50l12-11 9 20 11-5-9-19h17z" fill="${INK}" stroke="${WHITE}" stroke-width="4" stroke-linejoin="round"/></g>`);
      root.append(s);
      const cur = $('.cur', s), load = $('.load', s), sel = $('.sel', s), mouse = $('.mouse', s), lb = $$('.lb', s);
      const way = [[0, 40, 182], [1.3, 176, 292], [1.9, 176, 292], [3.9, 404, 296], [4.6, 404, 296], [5.6, 520, 366], [6.4, 520, 366], [8, 40, 182]];
      return t => {
        const u = t % 8;
        let k = 0;
        while (k < way.length - 2 && u >= way[k + 1][0]) k++;
        const a = way[k], b = way[k + 1], e = ease(span(u, a[0], b[0])), x = lerp(a[1], b[1], e), y = lerp(a[2], b[2], e);
        at(cur, x, y);
        at(mouse, 440 + (x - 40) * .27, 510 + (y - 182) * .1);
        sel.setAttribute('width', (u < 5.6 ? 144 * ease(span(u, .1, 1.3)) : 0).toFixed(1));
        const held = out(span(u, 1.5, 1.9)) * (1 - span(u, 4.1, 4.3));
        load.setAttribute('transform', `scale(${held.toFixed(3)})`);
        lb.forEach((l, i) => { l.style.opacity = u > 4.2 + i * .09 && u < 7.6 ? 1 : 0; });
      };
    },

    /* Ten minutes in a loop. Ask late, and the slice you missed comes out. */
    dvr(root) {
      const M = 72, CX = 320, CY = 300, R = 246, TAKE = 13;
      const s = svg('0 0 640 600', `
        <g>${[...Array(M)].map(() => `<rect class="seg" x="-7" y="-27" width="14" height="54"/>`).join('')}</g>
        <g class="head"><path d="M0-52L-15-80h30z" fill="${ORANGE}"/><rect x="-3" y="-52" width="6" height="96" fill="${ORANGE}"/></g>
        <g>${[...Array(TAKE)].map(() => `<rect class="cut" x="-7" y="-27" width="14" height="54" fill="${WHITE}"/>`).join('')}</g>
        <text class="note" x="${CX}" y="${CY - 58}" text-anchor="middle" font-size="32" fill="${WHITE}"></text>
        <text class="sub" x="${CX}" y="${CY + 78}" text-anchor="middle" font-size="26" fill="${YELLOW}">Saved.</text>`);
      root.append(s);
      const segs = $$('.seg', s), head = $('.head', s), cut = $$('.cut', s), note = $('.note', s), sub = $('.sub', s);
      const ring = a => [CX + Math.sin(a) * R, CY - Math.cos(a) * R];
      segs.forEach((g, i) => { const a = i / M * 6.28318, p = ring(a); at(g, p[0], p[1], `rotate(${i / M * 360})`); });
      const shade = [YELLOW, '#e2be0d', '#b89b10', '#8c7713', '#625517', '#433c18'];
      return t => {
        const turn = 14, now = t / turn * M, h = now % M;
        segs.forEach((g, i) => {
          const age = (((h - i) % M) + M) % M / M;
          g.setAttribute('fill', shade[Math.min(5, Math.floor(age * 6))]);
        });
        const p = ring(h / M * 6.28318);
        at(head, p[0], p[1], `rotate(${(h / M * 360).toFixed(2)})`);
        const cycle = 7, u = t % cycle, base = Math.floor((t - u + 1.6) / turn * M) - TAKE - 5;
        const e = ease(span(u, 1.6, 2.8)), gone = span(u, 5.8, 6.4);
        cut.forEach((c, i) => {
          const a = (base + i) / M * 6.28318, q = ring(a);
          const x = lerp(q[0], CX + (i - (TAKE - 1) / 2) * 17, e), y = lerp(q[1], CY, e);
          const deg = ((base + i) / M * 360) % 360, near = deg > 180 ? deg - 360 : deg;
          at(c, x, y, `rotate(${(near * (1 - e)).toFixed(2)})`);
          c.style.opacity = u > 1.6 ? 1 - gone : 0;
        });
        note.textContent = u < 1.6 || u > 6.4 ? 'Recording' : 'Clip that';
        sub.style.opacity = u > 3 && u < 5.8 ? 1 : 0;
      };
    }
  };

  const live = $$('[data-scene]').map((el, i) => ({ el, run: scenes[el.dataset.scene](el), on: false, t: i * .7 + 1 }));
  live.forEach(s => s.run(moving ? s.t : s.el.dataset.scene === 'reels' ? 9 : 3.4));
  const watch = new IntersectionObserver(es => es.forEach(e => { live.find(s => s.el === e.target).on = e.isIntersecting; }));
  live.forEach(s => watch.observe(s.el));

  /* ---------- Scale: one square splits into exactly as many as there are ---------- */
  const many = $$('.many').map(el => ({ el, n: +el.dataset.n, canvas: $('canvas', el), was: -1 }));

  function sizeMany() {
    many.forEach(m => {
      m.canvas.style.height = '';
      const w = m.canvas.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
      let h = m.canvas.clientHeight;
      m.cell = 0;
      for (let rows = 1; rows < 400; rows++) {
        const cols = Math.ceil(m.n / rows), cell = Math.min(w / cols, h / rows);
        if (cell > m.cell) Object.assign(m, { cell, cols, rows });
      }
      m.side = m.cell * .88;
      if (m.n > 1000) {                                     // tiny squares: whole pixels, so they stay sharp
        m.cell = Math.floor(m.cell * dpr) / dpr; m.side = m.cell - 1;
        m.cols = Math.floor(w / m.cell); m.rows = Math.ceil(m.n / m.cols);
        h = m.rows * m.cell; m.canvas.style.height = h + 'px';
      }
      m.canvas.width = Math.round(w * dpr); m.canvas.height = Math.round(h * dpr);
      m.ctx = m.canvas.getContext('2d'); m.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      m.w = w; m.h = h; m.top = (h - m.rows * m.cell) / 2; m.was = -1;
    });
  }
  function frameMany() {
    many.forEach(m => {
      const r = m.el.getBoundingClientRect();
      if (moving && (r.bottom < 0 || r.top > innerHeight)) return;
      const p = moving ? span(innerHeight * .96 - r.top, 0, innerHeight * .5) : 1;
      if (p === m.was) return;
      m.was = p;
      const c = m.ctx, start = Math.min(m.h, m.w) * (m.n > 1000 ? .22 : 1);
      c.clearRect(0, 0, m.w, m.h);
      c.fillStyle = INK;
      const size = lerp(start * .88, m.side, ease(span(p, 0, .5)));
      for (let i = m.n - 1; i >= 0; i--) {
        const e = ease(span(p, i / m.n * .5, i / m.n * .5 + .5));
        if (e === 0 && i > 0) continue;                     // still hidden under the first square
        const x = (i % m.cols) * m.cell * e, y = lerp((m.h - size) / 2, m.top + Math.floor(i / m.cols) * m.cell, e);
        c.fillRect(x, y, size, size);
      }
    });
  }

  /* ---------- "Everything is temporary.": the line comes apart, square by square, as you scroll on ---------- */
  const creed = $('#creed'), dust = { tiles: [], was: -1 };
  if (moving) {
    creed.innerHTML = creed.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
    dust.canvas = document.createElement('canvas');
    dust.canvas.setAttribute('aria-hidden', 'true');
    creed.append(dust.canvas);
  }
  function sizeDust() {
    const w = creed.clientWidth, h = creed.clientHeight, fs = parseFloat(getComputedStyle(creed).fontSize);
    const dpr = Math.min(devicePixelRatio || 1, 2), pad = Math.round(fs * 1.2), tile = Math.max(6, Math.round(fs / 15));
    Object.assign(dust, { w, h, pad, tile, was: -1, tiles: [] });
    dust.canvas.style.height = h + pad * 2 + 'px'; dust.canvas.style.top = -pad + 'px';
    dust.canvas.width = Math.round(w * dpr); dust.canvas.height = Math.round((h + pad * 2) * dpr);
    dust.ctx = dust.canvas.getContext('2d'); dust.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // A rough copy of the letters says which tiles hold ink.
    const o = document.createElement('canvas'); o.width = w; o.height = h + pad;
    const c = o.getContext('2d', { willReadFrequently: true }), box = creed.getBoundingClientRect();
    c.font = `900 ${fs}px Archivo, Impact, sans-serif`;
    $$('span', creed).forEach(s => {
      const r = s.getBoundingClientRect();
      c.save(); c.translate(r.left - box.left, r.top - box.top + fs * .764); c.scale(r.width / c.measureText(s.textContent).width, 1);
      c.fillText(s.textContent, 0, 0); c.restore();
    });
    const a = c.getImageData(0, 0, o.width, o.height).data;
    for (let y = 0; y < h + fs * .25; y += tile) for (let x = 0; x < w; x += tile) {
      const mx = Math.min(o.width - 1, x + (tile >> 1)), my = Math.min(o.height - 1, y + (tile >> 1));
      const ink = a[(my * o.width + mx) * 4 + 3] > 128;
      const go = (x / w * .5 + y / h * .2 + Math.random() * .3) * .62;
      dust.tiles.push({ x, y, ink, go, dx: (.25 + Math.random()) * fs * .9, dy: -(.1 + Math.random()) * fs * 1.1, r: Math.random() });
    }
  }
  function frameDust() {
    const top = creed.getBoundingClientRect().top;
    if (top > innerHeight || top + dust.h + dust.pad < 0) return;
    const p = span(-top, -innerHeight * .3, dust.h * .75);
    if (p === dust.was) return;
    dust.was = p;
    const c = dust.ctx, s = dust.tile;
    c.clearRect(0, 0, dust.w, dust.h + dust.pad * 2);
    if (p === 0) return;
    c.fillStyle = WHITE;
    for (const d of dust.tiles) if (p > d.go) c.fillRect(d.x, d.y + dust.pad, s + .5, s + .5);
    c.fillStyle = INK;
    for (const d of dust.tiles) {
      if (!d.ink || p <= d.go) continue;
      const u = clamp((p - d.go) / .38);
      if (u === 1) continue;
      const k = s * (1 - u * u);
      c.fillRect(d.x + d.dx * u * u + (s - k) / 2, d.y + dust.pad + d.dy * u + Math.sin(u * 5 + d.r * 6) * s * u + (s - k) / 2, k, k);
    }
  }

  /* ---------- The last word: a line is drawn under it as it arrives ---------- */
  const quote = $('#quote');
  function frameQuote() {
    const r = quote.getBoundingClientRect();
    if (r.top > innerHeight) return;
    const below = quote.closest('section').getBoundingClientRect().bottom - r.bottom;   // finish before the page does
    quote.style.setProperty('--draw', ease(span(innerHeight - r.bottom, -r.height * .1, Math.min(innerHeight * .3, below * .85))).toFixed(3));
  }

  /* ---------- Layout ---------- */
  const panels = $$('.panel'), titles = panels.map(p => $('h3', p));
  const tones = $$('main [data-on]').map(el => ({ el, bg: el === stage ? 'transparent' : getComputedStyle(el).backgroundColor })), head = $('.head');
  let lastWidth = 0;

  function layout() {
    const size = hero.fit();
    if (portrait()) {
      ido.style.fontSize = '100px'; ido.style.width = 'max-content';
      const room = ido.parentElement.getBoundingClientRect().width;
      const fs = Math.min(room / ido.offsetWidth * 100, innerHeight * .34);
      ido.style.fontSize = fs + 'px'; ido.style.width = '';
    } else ido.style.fontSize = size + 'px';
    mail.fit();
    words.forEach(w => { w.style.width = ''; w.style.fontVariationSettings = '"wdth" 62, "wght" 900'; });
    const wide = words.map(w => w.getBoundingClientRect().width);
    words.forEach((w, i) => { w.style.width = Math.ceil(wide[i]) + 'px'; });
    titles.forEach(h => {                                   // every project name fills its column
      h.style.fontVariationSettings = '"wdth" 62, "wght" 900';
      h.style.width = 'max-content'; h.style.fontSize = '100px';
      const w = h.offsetWidth, room = h.parentElement.clientWidth;
      h.style.width = '';
      h.style.fontSize = Math.min(room / w * 100, innerHeight * (portrait() ? .17 : .36)) + 'px';
    });
    panels.forEach(p => p.style.setProperty('--stick', Math.min(0, innerHeight - p.offsetHeight) + 'px'));
    if (moving) { resizeStage(); sizeDust(); }
    sizeMany();
    if (!moving) frameMany();
  }

  function frameWords() {
    const r = skill.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = span(innerHeight * .92 - r.top, 0, r.height + innerHeight * .28);
    words.forEach((w, i) => {
      const k = ease(span(p * (words.length + 2), i, i + 2.4));
      w.style.fontVariationSettings = `"wdth" 62, "wght" ${Math.round(lerp(160, 900, k))}`;
    });
  }
  function frameTitles() {
    panels.forEach((p, i) => {
      const top = p.getBoundingClientRect().top;
      if (top > innerHeight) return;
      const k = out(1 - clamp(top / (innerHeight * .85)));
      titles[i].style.fontVariationSettings = `"wdth" 62, "wght" ${Math.round(lerp(150, 900, k))}`;
    });
  }
  function frameHead() {
    // The menu takes the colour of whatever section is under it, so headings never run through it.
    let on = 'light', bg = 'transparent';
    for (const s of tones) { const r = s.el.getBoundingClientRect(); if (r.top <= 36 && r.bottom > 36) { on = s.el.dataset.on; bg = s.bg; } }
    if (head.dataset.on !== on) head.dataset.on = on;
    if (head.dataset.bg !== bg) { head.dataset.bg = bg; head.style.backgroundColor = bg; }
  }
  const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  let last = 0;
  function tick(ms) {
    const t = ms / 1000, dt = Math.min(.05, t - last || .016);
    last = t;
    if (seen(stage)) {
      if (heroBox.style.visibility !== 'hidden') hero.frame(t, dt);
      frameStage(t, dt);
    }
    if (seen(mail.el)) mail.frame(t, dt);
    live.forEach(s => { if (s.on) { s.t += dt; s.run(s.t); } });
    frameTitles(); frameWords(); frameMany(); frameDust(); frameQuote(); frameHead();
    requestAnimationFrame(tick);
  }

  /* ---------- Small things ---------- */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(address); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Couldn’t copy'; }
    setTimeout(() => { copy.textContent = 'Copy the address'; }, 1800);
  });

  async function start() {
    try {
      await Promise.race([
        Promise.all([document.fonts.load('900 100px Archivo', 'everything'), document.fonts.ready]),
        new Promise(r => setTimeout(r, 2500))
      ]);
    } catch { /* fall back to system type */ }
    layout();
    lastWidth = innerWidth;
    if (moving) {
      targets = shapes.map(sample);
      targets[0].pts.forEach(q => {
        const x = (q[0] + .5) * S - SKULL.x, y = (q[1] + .5) * S - SKULL.y;
        q.brain = Math.hypot(x / SKULL.rx, y / SKULL.ry) < .97;
        q.far = clamp(Math.hypot(x, y) / 380);
      });
      targets[targets.length - 1].pts.forEach(q => {        // everyone in the crowd jumps in their own time
        const x = (q[0] + .5) * S, y = (q[1] + .5) * S;
        q[2] = CROWD.findIndex(([a, b]) => Math.abs(x - a) < 48 && y >= b - 6 && y < b + 114) * 2.4;
      });
      requestAnimationFrame(tick);
    } else {
      frameHead();
      addEventListener('scroll', () => { frameHead(); frameMany(); }, { passive: true });
    }
    document.fonts.addEventListener?.('loadingdone', layout);
    // Phones fire resize when the address bar hides: only refit when the width changes.
    addEventListener('resize', () => {
      if (innerWidth !== lastWidth || !matchMedia('(pointer: coarse)').matches) { lastWidth = innerWidth; layout(); }
    });
  }
  start();
})();

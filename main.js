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

  /* ---------- Swarm: one square becomes 2,048, which build things ---------- */
  const stage = $('.stage'), heroBox = $('.hero'), caps = $$('.cap');
  const canvas = $('#swarm'), ctx = canvas.getContext('2d');
  const BITS = 11, N = 1 << BITS;
  const px = new Float32Array(N), py = new Float32Array(N), ps = new Float32Array(N), pace = new Float32Array(N);
  for (let i = 0; i < N; i++) pace[i] = 4.5 + Math.random() * 6;
  let W = 0, H = 0, tall = false, rank = null, blocks = [];
  const BEATS = [[1.05, 1.85], [1.85, 3], [3, 3.9], [3.9, 4.8], [4.8, 5.7], [5.7, 6.6], [6.6, 99]];

  function blockAt(i, level) {
    let a = 0, b = 0;
    for (let k = 0; k < level; k++) {
      const bit = (i >> (BITS - 1 - k)) & 1;
      if (k % 2 === 0) a = a * 2 + bit; else b = b * 2 + bit;
    }
    const na = 1 << Math.ceil(level / 2), nb = 1 << (level >> 1);
    const x = a - (na - 1) / 2, y = b - (nb - 1) / 2;
    return tall ? [y, x] : [x, y];
  }

  const S = 480;
  const shapes = [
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
    c => { // 365
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 278px Archivo, Impact, sans-serif';
      const w = c.measureText('365').width;
      c.translate(240, 240); c.scale(470 / w, 1.35);
      c.fillText('365', 0, 14);
    }
  ];
  let targets = [];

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
    blocks = [...Array(BITS + 1).keys()].map(level => {
      const xy = new Float32Array(N * 2);
      for (let i = 0; i < N; i++) { const b = blockAt(i, level); xy[i * 2] = b[0]; xy[i * 2 + 1] = b[1]; }
      return xy;
    });
    const at = [...Array(N).keys()].map(i => [i, ...blockAt(i, BITS)]);
    at.sort((p, q) => p[1] - q[1] || p[2] - q[2]);
    rank = new Uint16Array(N);
    at.forEach((p, r) => { rank[p[0]] = r; });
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
    const cell = Math.min(W * .94 / cols, H * .66 / rows), first = Math.min(W, H) * .24;
    ctx.fillStyle = YELLOW;
    ctx.beginPath();
    if (p < 3) {
      const born = out(span(p, 1.02, 1.3));
      const level = span(p, 1.4, 2.75) * BITS, a = Math.min(BITS, Math.floor(level)), b = Math.min(BITS, a + 1), f = ease(level - a);
      const ca = first * Math.pow(cell / first, a / BITS), cb = first * Math.pow(cell / first, b / BITS);
      const size = lerp(ca, cb, f) * .86 * born, k = 1 - Math.exp(-dt * 16);
      const A = blocks[a], B = blocks[b];
      for (let i = 0; i < N; i++) {
        px[i] += (cx + lerp(A[i * 2] * ca, B[i * 2] * cb, f) - px[i]) * k;
        py[i] += (cy + lerp(A[i * 2 + 1] * ca, B[i * 2 + 1] * cb, f) - py[i]) * k;
        ps[i] += (size - ps[i]) * k;
        ctx.rect(px[i] - ps[i] / 2, py[i] - ps[i] / 2, ps[i], ps[i]);
      }
    } else {
      const shape = targets[clamp(beat - 2, 0, targets.length - 1)];
      const box = Math.min(W * .9, H * .7), size = shape.d * box * .86, m = shape.pts.length;
      const sway = Math.sin(t * 1.1) * box * .012, rect = canvas.getBoundingClientRect();
      const mx = pointer.x - rect.left, my = pointer.y - rect.top, R = box * .17;
      for (let i = 0; i < N; i++) {
        const q = shape.pts[Math.floor(rank[i] * m / N)];
        let tx = cx + q[0] * box, ty = cy + q[1] * box + sway;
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
  live.forEach(s => s.run(moving ? s.t : 3.4));
  const watch = new IntersectionObserver(es => es.forEach(e => { live.find(s => s.el === e.target).on = e.isIntersecting; }));
  live.forEach(s => watch.observe(s.el));

  /* ---------- Layout ---------- */
  const panels = $$('.panel'), titles = panels.map(p => $('h3', p));
  const tones = $$('[data-on]'), head = $('.head');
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
    if (moving) resizeStage();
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
    let on = 'light';
    for (const s of tones) { const r = s.getBoundingClientRect(); if (r.top <= 36 && r.bottom > 36) on = s.dataset.on; }
    if (head.dataset.on !== on) head.dataset.on = on;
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
    frameTitles(); frameWords(); frameHead();
    requestAnimationFrame(tick);
  }

  /* ---------- Small things ---------- */
  const day = Math.floor((Date.now() - Date.parse('2026-12-01T00:00:00+05:30')) / 864e5) + 1;
  if (day >= 1 && day <= 365) $('#day').textContent = `Day ${day} of 365`;

  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(address); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Couldn’t copy'; }
    setTimeout(() => { copy.textContent = 'Copy the address'; }, 1800);
  });

  async function start() {
    try {
      await Promise.race([
        Promise.all([document.fonts.load('900 100px Archivo', 'everything365'), document.fonts.ready]),
        new Promise(r => setTimeout(r, 2500))
      ]);
    } catch { /* fall back to system type */ }
    layout();
    lastWidth = innerWidth;
    if (moving) {
      targets = shapes.map(sample);
      requestAnimationFrame(tick);
    } else {
      frameHead();
      addEventListener('scroll', frameHead, { passive: true });
    }
    document.fonts.addEventListener?.('loadingdone', layout);
    // Phones fire resize when the address bar hides: only refit when the width changes.
    addEventListener('resize', () => {
      if (innerWidth !== lastWidth || !matchMedia('(pointer: coarse)').matches) { lastWidth = innerWidth; layout(); }
    });
  }
  start();
})();

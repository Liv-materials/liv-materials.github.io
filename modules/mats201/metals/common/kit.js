/* MATS201 simulation kit: formatting, special functions, SVG axes. Inlined into every page by build.py */
const K = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const sup = s => String(s).split('').map(c => SUP[c] || c).join('');
  // significant-figure formatting; html=true uses <sup>, else unicode superscripts
  function fmt(x, sig = 3, html = true) {
    if (x === null || x === undefined || !isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e-3 && a < 1e5) {
      const v = Number(x.toPrecision(sig));
      return v.toLocaleString('en-GB', { maximumSignificantDigits: sig, useGrouping: a >= 1e4 });
    }
    let e = Math.floor(Math.log10(a));
    let m = Number((x / 10 ** e).toPrecision(sig));
    if (Math.abs(m) >= 10) { m = m / 10; e += 1; }
    const ms = m.toLocaleString('en-GB', { maximumSignificantDigits: sig });
    return html ? `${ms}×10<sup>${e}</sup>` : `${ms}×10${sup(e)}`;
  }
  const fmtT = (x, sig = 3) => fmt(x, sig, false);
  const fix = (x, d = 1) => isFinite(x) ? x.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';

  // error function (Abramowitz & Stegun 7.1.26, |error| < 1.5e-7)
  function erf(x) {
    const s = Math.sign(x); x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  // scaled complementary error function exp(x^2) erfc(x), x >= 0
  function erfcx(x) {
    if (x < 0) return 2 * Math.exp(x * x) - erfcx(-x);
    if (x < 3) {
      const t = 1 / (1 + 0.3275911 * x);
      return (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
    }
    let f = x; // continued fraction
    for (let k = 12; k >= 1; k--) f = x + (k / 2) / f;
    return 1 / (Math.sqrt(Math.PI) * f);
  }
  const erfc = x => x < 0 ? 2 - erfc(-x) : Math.exp(-x * x) * erfcx(x);
  function erfinv(y) {
    if (y <= -1) return -Infinity; if (y >= 1) return Infinity;
    let x = 0;
    for (let i = 0; i < 60; i++) {
      const d = (erf(x) - y) / (2 / Math.sqrt(Math.PI) * Math.exp(-x * x));
      x -= d; if (Math.abs(d) < 1e-12) break;
    }
    return x;
  }

  // ticks
  function nice(a, b, n = 5) {
    const span = b - a; if (!(span > 0)) return [a];
    const raw = span / n, mag = 10 ** Math.floor(Math.log10(raw));
    const st = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= raw) || mag * 10;
    const out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-9; v += st) out.push(+v.toPrecision(12));
    return out;
  }
  function logTicks(a, b) {
    const out = []; for (let e = Math.ceil(Math.log10(a) - 1e-9); e <= Math.floor(Math.log10(b) + 1e-9); e++) out.push(10 ** e);
    return out;
  }

  // plotting frame on an <svg> element sized by CSS
  function frame(svg, c) {
    const W = svg.clientWidth || 600, H = svg.clientHeight || 360;
    const narrow = W < 520;
    const m = Object.assign({ l: narrow ? 50 : 62, r: 18, t: 16, b: 48 }, c.m || {});
    const iw = Math.max(10, W - m.l - m.r), ih = Math.max(10, H - m.t - m.b);
    const mk = (d, r, lg) => {
      const f = lg ? v => r[0] + (Math.log10(v) - Math.log10(d[0])) / (Math.log10(d[1]) - Math.log10(d[0])) * (r[1] - r[0])
                   : v => r[0] + (v - d[0]) / (d[1] - d[0]) * (r[1] - r[0]);
      const inv = lg ? p => 10 ** (Math.log10(d[0]) + (p - r[0]) / (r[1] - r[0]) * (Math.log10(d[1]) - Math.log10(d[0])))
                     : p => d[0] + (p - r[0]) / (r[1] - r[0]) * (d[1] - d[0]);
      return [f, inv];
    };
    const [sx, ix] = mk(c.x, [m.l, m.l + iw], c.xlog);
    const [sy, iy] = mk(c.y, [m.t + ih, m.t], c.ylog);
    const id = 'clip' + Math.random().toString(36).slice(2, 8);
    return { W, H, m, iw, ih, sx, sy, ix, iy, narrow, c, id, x0: m.l, x1: m.l + iw, y0: m.t + ih, y1: m.t };
  }
  function axes(f, o = {}) {
    const c = f.c; let s = `<defs><clipPath id="${f.id}"><rect x="${f.x0}" y="${f.y1}" width="${f.iw}" height="${f.ih}"/></clipPath></defs>`;
    const xt = o.xticks || (c.xlog ? logTicks(...c.x) : nice(c.x[0], c.x[1], f.narrow ? 4 : 6));
    const yt = o.yticks || (c.ylog ? logTicks(...c.y) : nice(c.y[0], c.y[1], 5));
    const xf = o.xf || (c.xlog ? v => '10' + sup(Math.round(Math.log10(v))) : v => fmtT(v, 4));
    const yf = o.yf || (c.ylog ? v => '10' + sup(Math.round(Math.log10(v))) : v => fmtT(v, 4));
    const xs = f.narrow && xt.length > 6 ? xt.filter((_, i) => i % 2 === 0) : xt;
    const ys = f.narrow && yt.length > 7 ? yt.filter((_, i) => i % 2 === 0) : yt;
    xs.forEach(v => { const X = f.sx(v); if (X < f.x0 - 1 || X > f.x1 + 1) return;
      if (o.grid !== false) s += `<line class="gl" x1="${X}" x2="${X}" y1="${f.y1}" y2="${f.y0}"/>`;
      s += `<text class="tk" x="${X}" y="${f.y0 + 18}" text-anchor="middle">${xf(v)}</text>`; });
    ys.forEach(v => { const Y = f.sy(v); if (Y < f.y1 - 1 || Y > f.y0 + 1) return;
      if (o.grid !== false) s += `<line class="gl" x1="${f.x0}" x2="${f.x1}" y1="${Y}" y2="${Y}"/>`;
      s += `<text class="tk" x="${f.x0 - 7}" y="${Y + 4}" text-anchor="end">${yf(v)}</text>`; });
    s += `<path class="ax" d="M${f.x0},${f.y1}V${f.y0}H${f.x1}"/>`;
    if (c.xlab) s += `<text class="al" x="${f.x0 + f.iw / 2}" y="${f.H - 8}" text-anchor="middle">${c.xlab}</text>`;
    if (c.ylab) s += `<text class="al" transform="translate(14,${f.y1 + f.ih / 2}) rotate(-90)" text-anchor="middle">${c.ylab}</text>`;
    return s;
  }
  // polyline through data points, breaking on non-finite values
  function path(f, pts, attr = '') {
    let d = '', pen = false;
    for (const [x, y] of pts) {
      const X = f.sx(x), Y = f.sy(y);
      if (!isFinite(X) || !isFinite(Y)) { pen = false; continue; }
      const Yc = Math.max(f.y1 - 2000, Math.min(f.y0 + 2000, Y));
      d += (pen ? 'L' : 'M') + X.toFixed(1) + ',' + Yc.toFixed(1); pen = true;
    }
    return `<path clip-path="url(#${f.id})" fill="none" d="${d}" ${attr}/>`;
  }
  const area = (f, pts, attr = '') => {
    const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + f.sx(x).toFixed(1) + ',' + f.sy(y).toFixed(1)).join('') + 'Z';
    return `<path clip-path="url(#${f.id})" d="${d}" ${attr}/>`;
  };
  const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const logRange = (a, b, n) => range(Math.log10(a), Math.log10(b), n).map(v => 10 ** v);

  // hot-metal colour ramp, t in [0,1] (cold steel grey -> dull red -> orange -> yellow-white)
  const STOPS = [[0, [58, 66, 76]], [0.3, [120, 30, 20]], [0.55, [200, 50, 15]], [0.75, [245, 125, 25]], [0.9, [255, 200, 70]], [1, [255, 245, 200]]];
  function heat(t) {
    t = Math.max(0, Math.min(1, t));
    for (let i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], u = (t - a) / (b - a);
      return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * u)).join(',')})`;
    }
    return 'rgb(255,245,200)';
  }
  const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  // resolve a CSS colour (for canvas) via a probe element
  function color(v) { const p = document.createElement('i'); p.style.color = v; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; }
  function rng(seed = 7) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }

  // range input binding: updates the <output> next to it and calls fn
  function slider(id, fn, show) {
    const el = document.getElementById(id), out = document.getElementById(id + '-o');
    const upd = () => { if (out) out.innerHTML = show ? show(+el.value) : el.value; fn && fn(+el.value); };
    el.addEventListener('input', upd); return { el, upd, set(v) { el.value = v; upd(); } };
  }
  function seg(id, fn) {
    const box = document.getElementById(id);
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v); });
    return v => { box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); };
  }
  function watch(el, draw) { const ro = new ResizeObserver(() => draw()); ro.observe(el); return ro; }
  // pointer drag on a plot: cb(dataX, dataY, event) with the current frame supplied by getF()
  function drag(svg, getF, cb) {
    let on = false;
    const go = e => { const f = getF(); if (!f) return; const r = svg.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top; cb(f.ix(px), f.iy(py), e); };
    svg.addEventListener('pointerdown', e => { on = true; svg.setPointerCapture(e.pointerId); go(e); });
    svg.addEventListener('pointermove', e => { if (on) go(e); });
    svg.addEventListener('pointerup', () => on = false); svg.addEventListener('pointercancel', () => on = false);
  }
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { $, fmt, fmtT, fix, sup, erf, erfc, erfcx, erfinv, nice, logTicks, frame, axes, path, area, range, logRange, heat, cssv, color, rng, slider, seg, watch, drag, reduced };
})();

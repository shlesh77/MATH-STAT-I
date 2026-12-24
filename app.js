window.startMathStat = function (DATA) {
'use strict';
document.getElementById('tpl').innerHTML = DATA.lessons;

/* ---------- data ---------- */
const CH = [
  { n: 1, title: 'What is Statistics?', src: 'Handout 01', color: '--c1' },
  { n: 2, title: 'Probability', src: 'Handouts 02–04', color: '--c2' },
  { n: 3, title: 'Discrete Random Variables', src: 'Handouts 05–09', color: '--c3' },
  { n: 4, title: 'Continuous Random Variables', src: 'Handouts 10–14', color: '--c4' },
  { n: 5, title: 'Multivariate Distributions', src: 'Handouts 15–21', color: '--c5' },
  { n: 6, title: 'Functions of Random Variables', src: 'Handouts 22–23', color: '--c6' },
  { n: 7, title: 'Sampling Distributions', src: 'Handouts 24–26', color: '--c7' }
];
const LESSONS = Array.from(document.querySelectorAll('template[data-lesson]')).map((t, i) => {
  const c = t.content;
  return {
    i, id: t.dataset.lesson, ch: +t.dataset.ch, title: t.dataset.title, src: t.dataset.src, tpl: t,
    nq: c.querySelectorAll('[data-s="quiz"] .q').length,
    nc: c.querySelectorAll('[data-s="cards"] .fc').length
  };
});
const byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const chColor = n => 'var(' + CH[n - 1].color + ')';

const TOOLS = [
  { id: 'summary', ch: 1, name: 'Data Summary Lab', desc: 'Mean, variance, median, histogram with adjustable bins' },
  { id: 'coin', ch: 1, name: 'Is the Coin Fair?', desc: 'Simulate repeated experiments and see how surprising your data is' },
  { id: 'count', ch: 2, name: 'Counting Calculator', desc: 'n!, permutations, combinations, multinomial coefficients' },
  { id: 'bayes', ch: 2, name: 'Bayes Test Calculator', desc: '1,000-person picture of total probability and Bayes’ rule' },
  { id: 'pmf', ch: 3, name: 'PMF & MGF Builder', desc: 'Enter any pmf: get E[Y], V(Y), and its MGF' },
  { id: 'discrete', ch: 3, name: 'Discrete Distribution Explorer', desc: 'Binomial, geometric, hypergeometric, Poisson' },
  { id: 'continuous', ch: 4, name: 'Continuous Distribution Explorer', desc: 'Uniform, normal, exponential, gamma, χ², beta: areas and percentiles' },
  { id: 'joint', ch: 5, name: 'Joint Table Lab', desc: 'Marginals, conditionals, covariance, independence check' },
  { id: 'corr', ch: 5, name: 'Correlation Playground', desc: 'See why covariance depends on units and correlation doesn’t' },
  { id: 'transform', ch: 6, name: 'Transformation Simulator', desc: 'Monte Carlo check of the CDF method' },
  { id: 'sampling', ch: 7, name: 'Sampling Distribution Lab', desc: 'Draw samples from any population and watch the mean, minimum or maximum' }
];

/* ---------- storage ---------- */
const KEY = 'mathstat1-progress-v1';
let S = { done: {}, quiz: {}, mastered: {}, last: null, answered: 0, correct: 0 };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}
const PRI = { H: ['High', 'High priority: study this first'], M: ['Medium', 'Medium priority'], L: ['Low', 'Low priority: study this last'] };
const badge = p => PRI[p] ? h('span', { class: 'pri pri-' + p, title: PRI[p][1] }, PRI[p][0]) : null;
// Priority filter, shared by practice, problems and cards
function priFilter(cur, onpick) {
  const w = h('div', { class: 'filter pf', role: 'group', 'aria-label': 'Priority' });
  [['', 'Any priority'], ['H', 'High'], ['M', 'Medium'], ['L', 'Low']].forEach(([k, t]) => w.append(h('button', { class: (k ? 'pf-' + k : '') + (k === cur ? ' on' : ''), 'aria-pressed': String(k === cur), onclick: () => onpick(k) }, t)));
  return w;
}
const cssv = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const fmt = (x, d = 4) => {
  if (!isFinite(x)) return '—';
  if (Math.abs(x) >= 1e6 || (Math.abs(x) < 1e-4 && x !== 0)) return x.toExponential(3);
  return (+x.toFixed(d)).toString();
};
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let mjReady = false; const mjQueue = [];
function typeset(el) {
  if (mjReady && window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([el]).catch(() => {});
  else mjQueue.push(el);
}
(function waitMJ() {
  if (window.MathJax && MathJax.startup && MathJax.startup.promise && MathJax.typesetPromise) {
    MathJax.startup.promise.then(() => { mjReady = true; mjQueue.splice(0).forEach(el => { if (el.isConnected) typeset(el); }); });
  } else setTimeout(waitMJ, 120);
})();

/* ---------- math ---------- */
const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1; let a = 0.99999999999980993; const t = x + 7.5;
  for (let i = 0; i < 8; i++) a += LG[i] / (x + i + 1);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
const lchoose = (n, k) => (k < 0 || k > n) ? -Infinity : lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
function Phiinv(p) {
  if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425; let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  q = p - 0.5; r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function integrate(f, a, b, n = 3000) { if (b <= a) return 0; const hh = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) { const v = f(a + (i + 0.5) * hh); if (isFinite(v)) s += v; } return s * hh; }
const randn = () => { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

/* ---------- canvas helpers ---------- */
const redrawers = new Set();
function canvasCtx(cv, hgt) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(240, cv.clientWidth || cv.parentElement.clientWidth || 320);
  cv.width = Math.round(w * dpr); cv.height = Math.round(hgt * dpr); cv.style.height = hgt + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, hgt);
  ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
  return { ctx, w, h: hgt };
}
function niceTicks(lo, hi, n = 5) {
  const span = hi - lo; if (span <= 0) return [lo];
  const step0 = span / n; const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const err = step0 / mag; const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}
function frame(ctx, w, hh, xmin, xmax, ymax, opts = {}) {
  const P = { l: opts.l ?? 38, r: 10, t: 10, b: 24 };
  const X = x => P.l + (x - xmin) / (xmax - xmin) * (w - P.l - P.r);
  const Y = y => hh - P.b - (y / ymax) * (hh - P.t - P.b);
  ctx.strokeStyle = cssv('--line'); ctx.fillStyle = cssv('--muted'); ctx.lineWidth = 1;
  const yt = niceTicks(0, ymax, 4);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  yt.forEach(v => { const y = Y(v); ctx.globalAlpha = .6; ctx.beginPath(); ctx.moveTo(P.l, y); ctx.lineTo(w - P.r, y); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillText(fmt(v, 3), P.l - 5, y); });
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const xt = opts.xticks || niceTicks(xmin, xmax, Math.max(3, Math.floor((w - 60) / 60)));
  xt.forEach(v => { if (v < xmin - 1e-9 || v > xmax + 1e-9) return; ctx.fillText(opts.xfmt ? opts.xfmt(v) : fmt(v, 3), X(v), hh - P.b + 6); });
  ctx.strokeStyle = cssv('--muted'); ctx.globalAlpha = .7; ctx.beginPath(); ctx.moveTo(P.l, hh - P.b + .5); ctx.lineTo(w - P.r, hh - P.b + .5); ctx.stroke(); ctx.globalAlpha = 1;
  return { X, Y, P };
}

/* ---------- control builders ---------- */
let uid = 0;
function slider(label, min, max, step, val, oninput, fmtv) {
  const id = 'c' + (++uid);
  const out = h('output', null, fmtv ? fmtv(val) : fmt(val));
  const inp = h('input', { type: 'range', id, min, max, step, value: val });
  inp.addEventListener('input', () => { out.textContent = fmtv ? fmtv(+inp.value) : fmt(+inp.value); oninput(+inp.value); });
  const wrap = h('div', { class: 'ctrl' }, h('label', { for: id }, h('span', null, label), out), inp);
  wrap.set = (v, silent) => { inp.value = v; out.textContent = fmtv ? fmtv(+v) : fmt(+v); if (!silent) oninput(+v); };
  wrap.setRange = (mn, mx, st) => { inp.min = mn; inp.max = mx; if (st) inp.step = st; };
  wrap.get = () => +inp.value; wrap.input = inp;
  return wrap;
}
function select(label, options, val, onchange) {
  const id = 'c' + (++uid);
  const sel = h('select', { id }, options.map(([v, t]) => h('option', { value: v, selected: v === val }, t)));
  sel.addEventListener('change', () => onchange(sel.value));
  const wrap = h('div', { class: 'ctrl' }, h('label', { for: id }, label), sel); wrap.sel = sel; return wrap;
}
function readout(items) {
  return h('div', { class: 'readout' }, items.map(([k, v, hl]) => h('div', { class: hl ? 'hl' : '' }, h('span', null, k), h('b', null, v))));
}
function toolShell(def, badge) {
  return h('div', { class: 'th' }, h('b', null, def.name), badge ? h('span', { class: 'badge' }, badge) : null);
}

/* ================= TOOLS ================= */
const TOOL_IMPL = {};

/* ----- Data summary ----- */
TOOL_IMPL.summary = function (root) {
  const SETS = {
    'Weights (H01)': '96.2 97.5 99.5 92.8 104.4 101.4 94.4 91.6 106.3 99.7 105.6 102.9 98.9 94.7 93.9 101.9 106.6 98.4 95.4 101.6',
    'Incomes (H01)': '300 350 400 475 450 250 200 350 300 500 800 500 650 350 450 175 275 350 600 550',
    'Set 1': '3.2 2.8 4.0 2.0 3.1', 'Set 2': '0.02 8 0.28 2.8 4'
  };
  const ta = h('textarea', { id: 'c' + (++uid), 'aria-label': 'Data values', spellcheck: 'false' }, SETS['Weights (H01)']);
  const chips = h('div', { class: 'filter' }, Object.keys(SETS).map((k, i) => h('button', { class: i === 0 ? 'on' : '', onclick: e => { $$('button', chips).forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); ta.value = SETS[k]; draw(); } }, k)));
  let bins = 6, bands = true;
  const sl = slider('Number of bins', 2, 15, 1, bins, v => { bins = v; draw(); }, v => v);
  const cbId = 'c' + (++uid);
  const cb = h('input', { type: 'checkbox', id: cbId, checked: true, onchange: () => { bands = cb.checked; draw(); } });
  const cv = h('canvas', { role: 'img', 'aria-label': 'Relative frequency histogram' });
  const ro = h('div');
  root.append(toolShell({ name: 'Data Summary Lab' }, 'Ch 1'), h('p', { class: 'muted', style: 'margin:0 0 8px;font-size:13.5px' }, 'Paste numbers separated by spaces or commas, or load a handout data set.'), chips, ta,
    h('div', { class: 'ctrls' }, sl, h('div', { class: 'ctrl' }, h('label', { for: cbId }, 'Show mean ± s and ± 2s'), cb)), cv, ro,
    h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'relative frequency'), h('span', null, h('i', { style: 'background:' + cssv('--accent') }), 'mean ± s / ± 2s')));
  ta.addEventListener('input', draw);
  function draw() {
    const d = ta.value.split(/[\s,;]+/).map(Number).filter(x => x === x && ta.value.trim() !== '');
    const n = d.length;
    if (n < 2) { ro.replaceChildren(h('p', { class: 'muted' }, 'Enter at least two numbers.')); canvasCtx(cv, 200); return; }
    const mean = d.reduce((a, b) => a + b, 0) / n;
    const s2 = d.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1), s = Math.sqrt(s2);
    const so = d.slice().sort((a, b) => a - b);
    const med = n % 2 ? so[(n - 1) / 2] : (so[n / 2 - 1] + so[n / 2]) / 2;
    const cnt = {}; d.forEach(x => cnt[x] = (cnt[x] || 0) + 1); const mx = Math.max(...Object.values(cnt));
    const modes = mx > 1 ? Object.keys(cnt).filter(k => cnt[k] === mx).join(', ') : 'none';
    const w1 = d.filter(x => x > mean - s && x < mean + s).length / n, w2 = d.filter(x => x > mean - 2 * s && x < mean + 2 * s).length / n;
    ro.replaceChildren(readout([['n', n], ['Mean ȳ', fmt(mean)], ['Median', fmt(med)], ['Mode', modes], ['Variance s²', fmt(s2)], ['SD s', fmt(s)], ['Within ȳ ± s', fmt(w1 * 100, 1) + '%', true], ['Within ȳ ± 2s', fmt(w2 * 100, 1) + '%', true]]));
    const lo = so[0], hi = so[n - 1]; const width = (hi - lo) / bins || 1;
    const freq = new Array(bins).fill(0); d.forEach(x => { let k = Math.floor((x - lo) / width); if (k >= bins) k = bins - 1; freq[k]++; });
    const rel = freq.map(f => f / n); const ymax = Math.max(...rel) * 1.15;
    const pad = width * 0.6;
    const xmin = Math.min(lo - pad, bands ? mean - 2 * s : Infinity), xmax = Math.max(hi + pad, bands ? mean + 2 * s : -Infinity);
    const { ctx, w, h: hh } = canvasCtx(cv, 220);
    const { X, Y } = frame(ctx, w, hh, xmin, xmax, ymax);
    if (bands) {
      ctx.fillStyle = cssv('--accent'); ctx.globalAlpha = .08; ctx.fillRect(X(mean - 2 * s), Y(ymax), X(mean + 2 * s) - X(mean - 2 * s), Y(0) - Y(ymax));
      ctx.globalAlpha = .12; ctx.fillRect(X(mean - s), Y(ymax), X(mean + s) - X(mean - s), Y(0) - Y(ymax)); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = cssv('--mass');
    rel.forEach((r, k) => { const x0 = X(lo + k * width), x1 = X(lo + (k + 1) * width); ctx.fillRect(x0 + 1, Y(r), x1 - x0 - 2, Y(0) - Y(r)); });
    ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(mean), Y(0)); ctx.lineTo(X(mean), Y(ymax)); ctx.stroke();
    ctx.fillStyle = cssv('--accent'); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('ȳ', X(mean) + 4, Y(ymax) + 2);
  }
  draw(); return draw;
};

/* ----- Coin ----- */
TOOL_IMPL.coin = function (root) {
  let n = 20, obs = 2, sims = null;
  const cv = h('canvas', { role: 'img', 'aria-label': 'Distribution of heads for a fair coin' }); const ro = h('div'); const verdict = h('p', { style: 'margin:10px 0 0' });
  const sObs = slider('Heads you observed', 0, n, 1, obs, v => { obs = v; draw(); }, v => v);
  const sN = slider('Flips per experiment (n)', 5, 60, 1, n, v => { n = v; sObs.setRange(0, n); if (obs > n) sObs.set(n, true), obs = n; sims = null; draw(); }, v => v);
  const btn = h('button', { class: 'btn primary sm', onclick: () => { sims = new Array(n + 1).fill(0); for (let e = 0; e < 1000; e++) { let k = 0; for (let i = 0; i < n; i++) if (Math.random() < .5) k++; sims[k]++; } draw(); } }, 'Simulate 1,000 fair-coin experiments');
  root.append(toolShell({ name: 'Is the Coin Fair?' }, 'Ch 1'), h('p', { class: 'muted', style: 'margin:0 0 8px;font-size:13.5px' }, 'Flip a coin n times and count heads. How often would a fair coin give a result this extreme?'), h('div', { class: 'ctrls' }, sN, sObs), h('div', { class: 'row' }, btn), cv, ro, verdict,
    h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + cssv('--muted') }), 'exact fair-coin probability'), h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'as or more extreme than yours')));
  function draw() {
    const pm = []; for (let k = 0; k <= n; k++) pm.push(Math.exp(lchoose(n, k) - n * Math.LN2));
    const dev = Math.abs(obs - n / 2);
    const extreme = k => Math.abs(k - n / 2) >= dev - 1e-9;
    const pTwo = pm.reduce((a, p, k) => a + (extreme(k) ? p : 0), 0);
    const pLow = pm.slice(0, obs + 1).reduce((a, b) => a + b, 0);
    const simP = sims ? sims.reduce((a, c, k) => a + (extreme(k) ? c : 0), 0) / 1000 : null;
    ro.replaceChildren(readout([['P(Y ≤ ' + obs + ')', fmt(pLow)], ['P(as extreme, both sides)', fmt(pTwo), true], ['Simulated', simP == null ? 'press simulate' : fmt(simP, 3)]]));
    verdict.innerHTML = pTwo < 0.05 ? '<b>Surprising.</b> A fair coin rarely does this, so the data cast doubt on fairness.' : '<b>Not surprising.</b> A fair coin produces results like this fairly often.';
    const ymax = Math.max(...pm, sims ? Math.max(...sims) / 1000 : 0) * 1.15;
    const { ctx, w, h: hh } = canvasCtx(cv, 210);
    const { X, Y } = frame(ctx, w, hh, -0.7, n + 0.7, ymax, { xticks: niceTicks(0, n, 6).filter(v => Number.isInteger(v)) });
    const bw = Math.max(2, (X(1) - X(0)) * 0.7);
    for (let k = 0; k <= n; k++) {
      const v = sims ? sims[k] / 1000 : pm[k];
      ctx.fillStyle = extreme(k) ? cssv('--mass') : cssv('--line');
      ctx.fillRect(X(k) - bw / 2, Y(v), bw, Y(0) - Y(v));
      if (sims) { ctx.fillStyle = cssv('--ink'); ctx.beginPath(); ctx.arc(X(k), Y(pm[k]), 2.2, 0, 7); ctx.fill(); }
    }
    ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(obs), Y(0)); ctx.lineTo(X(obs), Y(ymax)); ctx.stroke(); ctx.setLineDash([]);
  }
  draw(); return draw;
};

/* ----- Counting ----- */
TOOL_IMPL.count = function (root) {
  const fact = n => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
  const show = b => { const s = b.toString(); return s.length > 18 ? s.slice(0, 6) + '…×10^' + (s.length - 1) + ' (' + s.length + ' digits)' : s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  const nId = 'c' + (++uid), rId = 'c' + (++uid), mId = 'c' + (++uid);
  const nI = h('input', { type: 'number', id: nId, min: 0, max: 200, value: 5 }), rI = h('input', { type: 'number', id: rId, min: 0, max: 200, value: 2 });
  const mI = h('input', { type: 'text', id: mId, value: '1, 2, 3', inputmode: 'numeric' });
  const ro = h('div'), ro2 = h('div');
  root.append(toolShell({ name: 'Counting Calculator' }, 'Ch 2'),
    h('div', { class: 'ctrls' }, h('div', { class: 'ctrl' }, h('label', { for: nId }, 'n (objects)'), nI), h('div', { class: 'ctrl' }, h('label', { for: rId }, 'r (chosen)'), rI)), ro,
    h('h4', null, 'Multinomial coefficient'), h('div', { class: 'ctrl' }, h('label', { for: mId }, 'Group sizes n₁, n₂, …, nₖ'), mI), ro2);
  function draw() {
    const n = Math.max(0, Math.min(200, Math.floor(+nI.value || 0))), r = Math.max(0, Math.floor(+rI.value || 0));
    if (r > n) { ro.replaceChildren(h('p', { class: 'muted' }, 'r must be ≤ n.')); }
    else ro.replaceChildren(readout([['n!', show(fact(n))], ['Permutations P(n,r) (order matters)', show(fact(n) / fact(n - r)), true], ['Combinations C(n,r) (order doesn’t)', show(fact(n) / (fact(r) * fact(n - r))), true]]));
    const g = mI.value.split(/[\s,;]+/).filter(Boolean).map(x => Math.floor(+x)).filter(x => x >= 0 && x <= 200);
    if (!g.length) { ro2.replaceChildren(); return; }
    const N = g.reduce((a, b) => a + b, 0);
    if (N > 200) { ro2.replaceChildren(h('p', { class: 'muted' }, 'Keep the total at 200 or less.')); return; }
    ro2.replaceChildren(readout([['n = Σnᵢ', N], [N + '! / (' + g.map(x => x + '!').join(' ') + ')', show(g.reduce((a, x) => a / fact(x), fact(N))), true]]));
  }
  [nI, rI, mI].forEach(i => i.addEventListener('input', draw)); draw(); return null;
};

/* ----- Bayes ----- */
TOOL_IMPL.bayes = function (root) {
  let prev = 0.02, sens = 0.95, fpr = 0.10;
  const pc = v => fmt(v * 100, 1) + '%';
  const cv = h('canvas', { role: 'img', 'aria-label': '1000 people grid' }); const ro = h('div'); const story = h('p', { style: 'font-size:14px' });
  root.append(toolShell({ name: 'Bayes Test Calculator' }, 'Ch 2'),
    h('div', { class: 'ctrls' },
      slider('Prevalence P(D)', 0.001, 0.5, 0.001, prev, v => { prev = v; draw(); }, pc),
      slider('Sensitivity P(+ | D)', 0.5, 1, 0.01, sens, v => { sens = v; draw(); }, pc),
      slider('False-positive rate P(+ | Dᶜ)', 0, 0.5, 0.005, fpr, v => { fpr = v; draw(); }, pc)),
    cv, h('div', { class: 'legend' },
      h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'sick, test +'), h('span', null, h('i', { style: 'background:' + cssv('--mass-soft') + ';outline:1px solid ' + cssv('--mass') }), 'sick, test −'),
      h('span', null, h('i', { style: 'background:' + cssv('--accent') }), 'healthy, test +'), h('span', null, h('i', { style: 'background:' + cssv('--line') }), 'healthy, test −')),
    ro, story);
  function draw() {
    const pPos = sens * prev + fpr * (1 - prev); const post = sens * prev / pPos; const negPost = (1 - sens) * prev / (1 - pPos);
    ro.replaceChildren(readout([['P(+) total probability', fmt(pPos)], ['P(D | +) Bayes', fmt(post), true], ['P(D | −)', fmt(negPost)]]));
    const sick = Math.round(prev * 1000), tp = Math.round(sens * sick), fp = Math.round(fpr * (1000 - sick));
    story.innerHTML = `Out of <b>1,000</b> people: <b>${sick}</b> are sick and <b>${tp}</b> of them test positive. Of the <b>${1000 - sick}</b> healthy people, <b>${fp}</b> test positive anyway. So only <b>${tp}</b> of <b>${tp + fp}</b> positives are actually sick (≈ <b>${fmt(100 * tp / Math.max(1, tp + fp), 1)}%</b>).`;
    const cols = 40, rows = 25; const { ctx, w } = canvasCtx(cv, 0 + Math.round((Math.max(240, cv.clientWidth || 320)) * rows / cols));
    const cell = w / cols; const r = cell * 0.36;
    for (let i = 0; i < 1000; i++) {
      const cx = (i % cols + .5) * cell, cy = (Math.floor(i / cols) + .5) * cell;
      let col; if (i < sick) col = i < tp ? cssv('--mass') : cssv('--mass-soft'); else col = (i - sick) < fp ? cssv('--accent') : cssv('--line');
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
      if (i < sick && i >= tp) { ctx.strokeStyle = cssv('--mass'); ctx.lineWidth = 1; ctx.stroke(); }
    }
  }
  draw(); return draw;
};

/* ----- PMF builder ----- */
TOOL_IMPL.pmf = function (root, preset) {
  const [v0, p0] = (preset || '0,1,2|0.6,0.3,0.1').split('|');
  const vId = 'c' + (++uid), pId = 'c' + (++uid);
  const vI = h('input', { type: 'text', id: vId, value: v0.replace(/,/g, ', ') }), pI = h('input', { type: 'text', id: pId, value: p0.replace(/,/g, ', ') });
  const cv = h('canvas', { role: 'img', 'aria-label': 'pmf bar chart' }), cv2 = h('canvas', { role: 'img', 'aria-label': 'moment generating function' });
  const ro = h('div'), mtxt = h('p', { class: 'mono', style: 'font-size:13px;overflow-wrap:anywhere' });
  root.append(toolShell({ name: 'PMF & MGF Builder' }, 'Ch 3'),
    h('div', { class: 'ctrls' }, h('div', { class: 'ctrl' }, h('label', { for: vId }, 'Values y'), vI), h('div', { class: 'ctrl' }, h('label', { for: pId }, 'Probabilities p(y) (fractions like 1/6 work)'), pI)),
    ro, cv, h('h4', null, 'Moment-generating function'), mtxt, cv2,
    h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + cssv('--accent') }), 'm(t)'), h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'tangent at t = 0, slope = E[Y]')));
  const num = s => { s = s.trim(); if (s.includes('/')) { const [a, b] = s.split('/'); return +a / +b; } return +s; };
  function draw() {
    const ys = vI.value.split(/[\s,;]+/).filter(Boolean).map(num), ps = pI.value.split(/[\s,;]+/).filter(Boolean).map(num);
    if (!ys.length || ys.length !== ps.length || ys.some(isNaN) || ps.some(x => isNaN(x) || x < 0)) { ro.replaceChildren(h('p', { class: 'muted' }, 'Enter the same number of values and non-negative probabilities.')); return; }
    const tot = ps.reduce((a, b) => a + b, 0);
    const E = ys.reduce((a, y, i) => a + y * ps[i], 0) / tot, E2 = ys.reduce((a, y, i) => a + y * y * ps[i], 0) / tot;
    ro.replaceChildren(readout([['Σ p(y)', fmt(tot) + (Math.abs(tot - 1) < 1e-3 ? ' ✓' : ' ✗ (should be 1)')], ['E[Y]', fmt(E), true], ['E[Y²]', fmt(E2)], ['V(Y)', fmt(E2 - E * E), true], ['SD', fmt(Math.sqrt(Math.max(0, E2 - E * E)))]]));
    mtxt.textContent = 'm(t) = ' + ys.map((y, i) => fmt(ps[i] / tot, 4) + (y === 0 ? '' : '·e^(' + (y === 1 ? '' : fmt(y)) + 't)')).join(' + ');
    const lo = Math.min(...ys), hi = Math.max(...ys), pad = Math.max(0.6, (hi - lo) * 0.08);
    let { ctx, w, h: hh } = canvasCtx(cv, 180);
    let F = frame(ctx, w, hh, lo - pad, hi + pad, Math.max(...ps) / tot * 1.2, { xticks: ys.length <= 12 ? ys : null });
    const bw = Math.max(4, Math.min(36, (w - 60) / (ys.length * 2)));
    ys.forEach((y, i) => { ctx.fillStyle = cssv('--mass'); ctx.fillRect(F.X(y) - bw / 2, F.Y(ps[i] / tot), bw, F.Y(0) - F.Y(ps[i] / tot)); });
    ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(F.X(E), F.Y(0)); ctx.lineTo(F.X(E), 10); ctx.stroke();
    const m = t => ys.reduce((a, y, i) => a + Math.exp(t * y) * ps[i], 0) / tot;
    const T = 1; const mvals = []; for (let i = 0; i <= 120; i++) { const t = -T + 2 * T * i / 120; mvals.push([t, m(t)]); }
    const ymax = Math.max(...mvals.map(v => v[1])) * 1.1;
    ({ ctx, w, h: hh } = canvasCtx(cv2, 170));
    F = frame(ctx, w, hh, -T, T, ymax);
    ctx.strokeStyle = cssv('--mass'); ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(F.X(-T), F.Y(Math.max(0, 1 - E * T))); ctx.lineTo(F.X(T), F.Y(Math.min(ymax, 1 + E * T))); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2.2; ctx.beginPath(); mvals.forEach(([t, v], i) => i ? ctx.lineTo(F.X(t), F.Y(v)) : ctx.moveTo(F.X(t), F.Y(v))); ctx.stroke();
    ctx.fillStyle = cssv('--ink'); ctx.beginPath(); ctx.arc(F.X(0), F.Y(1), 3.5, 0, 7); ctx.fill(); ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('m(0) = 1', F.X(0) + 6, F.Y(1) - 4);
  }
  [vI, pI].forEach(i => i.addEventListener('input', draw)); draw(); return draw;
};

/* ----- Discrete explorer ----- */
const DISC = {
  binom: { name: 'Binomial(n, p)', params: [['n', 1, 40, 1, 10], ['p', 0.01, 0.99, 0.01, 0.5]], sup: P => [0, P.n], pmf: (y, P) => Math.exp(lchoose(P.n, y) + y * Math.log(P.p) + (P.n - y) * Math.log(1 - P.p)), mean: P => P.n * P.p, vr: P => P.n * P.p * (1 - P.p) },
  geom: { name: 'Geometric(p)', params: [['p', 0.03, 0.95, 0.01, 0.3]], sup: P => [1, Math.min(60, Math.max(8, Math.ceil(Math.log(0.002) / Math.log(1 - P.p))))], pmf: (y, P) => Math.pow(1 - P.p, y - 1) * P.p, mean: P => 1 / P.p, vr: P => (1 - P.p) / (P.p * P.p) },
  hyper: { name: 'Hypergeometric(N, r, n)', params: [['N', 2, 60, 1, 20], ['r', 0, 60, 1, 8], ['n', 1, 60, 1, 5]], fix: P => { P.r = Math.min(P.r, P.N); P.n = Math.min(P.n, P.N); }, sup: P => [Math.max(0, P.n - (P.N - P.r)), Math.min(P.n, P.r)], pmf: (y, P) => Math.exp(lchoose(P.r, y) + lchoose(P.N - P.r, P.n - y) - lchoose(P.N, P.n)), mean: P => P.n * P.r / P.N, vr: P => P.N > 1 ? P.n * (P.r / P.N) * (1 - P.r / P.N) * (P.N - P.n) / (P.N - 1) : 0 },
  pois: { name: 'Poisson(λ)', params: [['λ', 0.1, 25, 0.1, 3]], sup: P => { let k = 0, c = 0; while (c < 0.9995 && k < 80) { c += Math.exp(k * Math.log(P['λ']) - P['λ'] - lgamma(k + 1)); k++; } return [0, Math.max(8, k)]; }, pmf: (y, P) => Math.exp(y * Math.log(P['λ']) - P['λ'] - lgamma(y + 1)), mean: P => P['λ'], vr: P => P['λ'] }
};
const DISC_PRESET = {
  binom: { d: 'binom', P: { n: 5, p: 0.25 }, a: 4, b: 5 },
  geom: { d: 'geom', P: { p: 0.1 }, a: 5, b: 5 },
  hyper: { d: 'hyper', P: { N: 6, r: 2, n: 3 }, a: 2, b: 2 },
  pois: { d: 'pois', P: { 'λ': 1 }, a: 4, b: 9 }
};
TOOL_IMPL.discrete = function (root, preset) {
  const pr = DISC_PRESET[preset] || DISC_PRESET.binom;
  let d = pr.d, P = Object.assign({}, pr.P), A = pr.a, B = pr.b;
  const pbox = h('div', { class: 'ctrls' }), rbox = h('div', { class: 'ctrls' });
  const cv = h('canvas', { role: 'img', 'aria-label': 'Probability mass function' }); const ro = h('div');
  const sel = select('Distribution', Object.entries(DISC).map(([k, v]) => [k, v.name]), d, v => { d = v; P = {}; DISC[d].params.forEach(p => P[p[0]] = p[4]); const s = DISC[d].sup(P); A = s[0]; B = s[0]; build(); });
  root.append(toolShell({ name: 'Discrete Distribution Explorer' }, 'Ch 3'), h('div', { class: 'ctrls' }, sel), pbox, rbox, cv, ro,
    h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'P(a ≤ Y ≤ b)'), h('span', null, h('i', { style: 'background:' + cssv('--accent') }), 'mean E[Y]')));
  let sa, sb;
  function build() {
    const D = DISC[d]; DISC[d].params.forEach(p => { if (P[p[0]] == null) P[p[0]] = p[4]; });
    pbox.replaceChildren(...D.params.map(([k, mn, mx, st]) => slider(k, mn, mx, st, P[k], v => { P[k] = v; D.fix && D.fix(P); clampRange(); draw(); }, st < 1 ? (v => fmt(v, 2)) : (v => v))));
    sa = slider('a (from)', 0, 1, 1, A, v => { A = v; if (A > B) { B = A; sb.set(B, true); } draw(); }, v => v);
    sb = slider('b (to)', 0, 1, 1, B, v => { B = v; if (B < A) { A = B; sa.set(A, true); } draw(); }, v => v);
    rbox.replaceChildren(sa, sb); clampRange(); draw();
  }
  function clampRange() {
    const [lo, hi] = DISC[d].sup(P);
    [sa, sb].forEach(s => s.setRange(lo, hi, 1));
    A = Math.min(Math.max(A, lo), hi); B = Math.min(Math.max(B, lo), hi); if (A > B) A = B;
    sa.set(A, true); sb.set(B, true);
  }
  function draw() {
    const D = DISC[d]; D.fix && D.fix(P); const [lo, hi] = D.sup(P);
    const ys = [], ps = []; for (let y = lo; y <= hi; y++) { ys.push(y); ps.push(D.pmf(y, P)); }
    const inR = ps.reduce((a, p, i) => a + (ys[i] >= A && ys[i] <= B ? p : 0), 0);
    const mu = D.mean(P), vr = D.vr(P);
    let mode = ys[ps.indexOf(Math.max(...ps))];
    ro.replaceChildren(readout([['P(' + A + ' ≤ Y ≤ ' + B + ')', fmt(inR), true], ['P(Y ≤ ' + B + ')', fmt(ps.reduce((a, p, i) => a + (ys[i] <= B ? p : 0), 0))], ['E[Y]', fmt(mu)], ['V(Y)', fmt(vr)], ['SD', fmt(Math.sqrt(vr))], ['Mode', mode]]));
    const { ctx, w, h: hh } = canvasCtx(cv, 220);
    const ymax = Math.max(...ps) * 1.15 || 1;
    const F = frame(ctx, w, hh, lo - 0.7, hi + 0.7, ymax, { xticks: niceTicks(lo, hi, Math.min(10, Math.floor((w - 60) / 34))).filter(Number.isInteger) });
    const bw = Math.max(2, (F.X(1) - F.X(0)) * 0.72);
    ys.forEach((y, i) => { ctx.fillStyle = (y >= A && y <= B) ? cssv('--mass') : cssv('--line'); ctx.fillRect(F.X(y) - bw / 2, F.Y(ps[i]), bw, F.Y(0) - F.Y(ps[i])); });
    ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(F.X(mu), F.Y(0)); ctx.lineTo(F.X(mu), F.Y(ymax)); ctx.stroke();
    ctx.fillStyle = cssv('--accent'); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('μ = ' + fmt(mu, 3), F.X(mu) + 5, F.Y(ymax) + 2);
  }
  build(); return draw;
};

/* ----- Continuous explorer ----- */
const CONT = {
  uniform: { name: 'Uniform(θ₁, θ₂)', params: [['θ₁', -5, 10, 0.25, 1], ['θ₂', -4, 15, 0.25, 4]], fix: P => { if (P['θ₂'] <= P['θ₁']) P['θ₂'] = P['θ₁'] + 0.25; }, range: P => { const w = P['θ₂'] - P['θ₁']; return [P['θ₁'] - w * 0.25, P['θ₂'] + w * 0.25]; }, pdf: (y, P) => (y >= P['θ₁'] && y <= P['θ₂']) ? 1 / (P['θ₂'] - P['θ₁']) : 0, cdf: (y, P) => Math.min(1, Math.max(0, (y - P['θ₁']) / (P['θ₂'] - P['θ₁']))), mean: P => (P['θ₁'] + P['θ₂']) / 2, vr: P => (P['θ₂'] - P['θ₁']) ** 2 / 12 },
  normal: { name: 'Normal(μ, σ)', params: [['μ', -10, 120, 0.5, 0], ['σ', 0.2, 30, 0.1, 1]], range: P => [P['μ'] - 4 * P['σ'], P['μ'] + 4 * P['σ']], pdf: (y, P) => Math.exp(-((y - P['μ']) ** 2) / (2 * P['σ'] ** 2)) / (P['σ'] * Math.sqrt(2 * Math.PI)), cdf: (y, P) => Phi((y - P['μ']) / P['σ']), q: (p, P) => P['μ'] + P['σ'] * Phiinv(p), mean: P => P['μ'], vr: P => P['σ'] ** 2 },
  exp: { name: 'Exponential(β)', params: [['β (mean)', 0.1, 10, 0.1, 0.5]], range: P => [0, P['β (mean)'] * 7], pdf: (y, P) => y < 0 ? 0 : Math.exp(-y / P['β (mean)']) / P['β (mean)'], cdf: (y, P) => y < 0 ? 0 : 1 - Math.exp(-y / P['β (mean)']), q: (p, P) => -P['β (mean)'] * Math.log(1 - p), mean: P => P['β (mean)'], vr: P => P['β (mean)'] ** 2 },
  gamma: { name: 'Gamma(α, β)', params: [['α', 0.5, 12, 0.1, 2], ['β', 0.2, 6, 0.1, 1]], range: P => [0, P['α'] * P['β'] + 5 * Math.sqrt(P['α']) * P['β']], pdf: (y, P) => y <= 0 ? 0 : Math.exp((P['α'] - 1) * Math.log(y) - y / P['β'] - lgamma(P['α']) - P['α'] * Math.log(P['β'])), mean: P => P['α'] * P['β'], vr: P => P['α'] * P['β'] ** 2 },
  chisq: { name: 'Chi-square(ν)', params: [['ν', 1, 30, 1, 3]], range: P => [0, P['ν'] + 5 * Math.sqrt(2 * P['ν'])], pdf: (y, P) => y <= 0 ? 0 : Math.exp((P['ν'] / 2 - 1) * Math.log(y) - y / 2 - lgamma(P['ν'] / 2) - (P['ν'] / 2) * Math.LN2), mean: P => P['ν'], vr: P => 2 * P['ν'] },
  beta: { name: 'Beta(α, β)', params: [['α', 0.5, 15, 0.5, 3], ['β', 0.5, 15, 0.5, 8]], range: () => [0, 1], pdf: (y, P) => (y <= 0 || y >= 1) ? 0 : Math.exp((P['α'] - 1) * Math.log(y) + (P['β'] - 1) * Math.log(1 - y) - (lgamma(P['α']) + lgamma(P['β']) - lgamma(P['α'] + P['β']))), mean: P => P['α'] / (P['α'] + P['β']), vr: P => { const s = P['α'] + P['β']; return P['α'] * P['β'] / (s * s * (s + 1)); } }
};
const CONT_PRESET = {
  normal: { d: 'normal', P: { 'μ': 0, 'σ': 1 }, a: -0.52, b: 0.52 },
  normal80: { d: 'normal', P: { 'μ': 80, 'σ': 4 }, a: 76, b: 90 },
  uniform: { d: 'uniform', P: { 'θ₁': 1, 'θ₂': 4 }, a: 1.25, b: 1.5 },
  gamma: { d: 'exp', P: { 'β (mean)': 0.5 }, a: 0, b: 3 },
  beta: { d: 'beta', P: { 'α': 3, 'β': 8 }, a: 0, b: 0.4 }
};
function contCdf(D, P, y) {
  if (D.cdf) return D.cdf(y, P);
  const [lo] = D.range(P); return integrate(t => D.pdf(t, P), Math.min(lo, 0), y, 4000);
}
TOOL_IMPL.continuous = function (root, preset) {
  const pr = CONT_PRESET[preset] || CONT_PRESET.normal;
  let d = pr.d, P = Object.assign({}, pr.P), A = pr.a, B = pr.b, qp = 0.95;
  const pbox = h('div', { class: 'ctrls' }), rbox = h('div', { class: 'ctrls' });
  const cv = h('canvas', { role: 'img', 'aria-label': 'Probability density with shaded area' }); const ro = h('div');
  const sel = select('Distribution', Object.entries(CONT).map(([k, v]) => [k, v.name]), d, v => { d = v; P = {}; CONT[d].params.forEach(p => P[p[0]] = p[4]); const [lo, hi] = CONT[d].range(P); A = +(lo + (hi - lo) * 0.3).toFixed(2); B = +(lo + (hi - lo) * 0.6).toFixed(2); build(); });
  const qOut = h('b');
  const qs = slider('Percentile p', 0.01, 0.99, 0.01, qp, v => { qp = v; draw(); }, v => fmt(v, 2));
  root.append(toolShell({ name: 'Continuous Distribution Explorer' }, 'Ch 4'), h('div', { class: 'ctrls' }, sel), pbox, rbox, cv, ro,
    h('div', { class: 'ctrls' }, qs, h('div', { class: 'readout', style: 'margin:0' }, h('div', { class: 'hl' }, h('span', null, 'φₚ such that F(φₚ) = p'), qOut))),
    h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'area = P(a < Y < b)'), h('span', null, h('i', { style: 'background:' + cssv('--accent') }), 'density f(y)')));
  let sa, sb;
  function build() {
    const D = CONT[d];
    pbox.replaceChildren(...D.params.map(([k, mn, mx, st]) => slider(k, mn, mx, st, P[k], v => { P[k] = v; D.fix && D.fix(P); clampRange(); draw(); }, v => fmt(v, 2))));
    sa = slider('a', 0, 1, 'any', A, v => { A = v; if (A > B) { B = A; sb.set(B, true); } draw(); }, v => fmt(v, 3));
    sb = slider('b', 0, 1, 'any', B, v => { B = v; if (B < A) { A = B; sa.set(A, true); } draw(); }, v => fmt(v, 3));
    rbox.replaceChildren(sa, sb); clampRange(); draw();
  }
  function clampRange() {
    const [lo, hi] = CONT[d].range(P);
    [sa, sb].forEach(s => s.setRange(lo, hi, 'any'));
    A = Math.min(Math.max(A, lo), hi); B = Math.min(Math.max(B, lo), hi); sa.set(A, true); sb.set(B, true);
  }
  function quant(p) {
    const D = CONT[d]; if (D.q) return D.q(p, P);
    let [lo, hi] = D.range(P); if (d === 'beta') { lo = 0; hi = 1; } else { lo = 0; hi = hi * 3; }
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (contCdf(D, P, m) < p) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  function draw() {
    const D = CONT[d]; D.fix && D.fix(P);
    const [lo, hi] = D.range(P);
    const pr = D.cdf ? Math.max(0, D.cdf(B, P) - D.cdf(A, P)) : integrate(t => D.pdf(t, P), A, B, 4000);
    const mu = D.mean(P), vr = D.vr(P);
    ro.replaceChildren(readout([['P(' + fmt(A, 3) + ' < Y < ' + fmt(B, 3) + ')', fmt(pr), true], ['E[Y]', fmt(mu)], ['V(Y)', fmt(vr)], ['SD', fmt(Math.sqrt(vr))]].concat(d === 'normal' ? [['z for a, b', fmt((A - P['μ']) / P['σ'], 3) + ', ' + fmt((B - P['μ']) / P['σ'], 3)]] : [])));
    qOut.textContent = fmt(quant(qp), 4);
    const N = 300, pts = []; for (let i = 0; i <= N; i++) { const y = lo + (hi - lo) * i / N; pts.push([y, D.pdf(y, P)]); }
    let ymax = Math.max(...pts.map(p => p[1]).filter(isFinite)); if (d === 'beta' || d === 'gamma' || d === 'chisq') ymax = Math.min(ymax, Math.max(...pts.slice(3, -3).map(p => p[1])) * 1.05 || ymax);
    ymax = (ymax || 1) * 1.12;
    const { ctx, w, h: hh } = canvasCtx(cv, 220);
    const F = frame(ctx, w, hh, lo, hi, ymax);
    ctx.save(); ctx.beginPath(); ctx.rect(F.P.l, 0, w - F.P.l - F.P.r, hh - F.P.b); ctx.clip();
    ctx.fillStyle = cssv('--mass'); ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(F.X(A), F.Y(0));
    for (let i = 0; i <= 160; i++) { const y = A + (B - A) * i / 160; ctx.lineTo(F.X(y), F.Y(Math.min(D.pdf(y, P), ymax * 2))); }
    ctx.lineTo(F.X(B), F.Y(0)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2.2; ctx.beginPath(); let started = false;
    pts.forEach(([y, v]) => { if (!isFinite(v)) return; const yy = F.Y(Math.min(v, ymax * 2)); if (!started) { ctx.moveTo(F.X(y), yy); started = true; } else ctx.lineTo(F.X(y), yy); }); ctx.stroke();
    ctx.restore();
  }
  build(); return draw;
};

/* ----- Joint table lab ----- */
const JOINT = {
  cards: { name: 'Two cards: X = # queens, Y = # kings (H15–17)', xl: 'X (queens)', yl: 'Y (kings)', xs: [0, 1, 2], ys: [0, 1, 2], den: 1326, m: [[946, 176, 6], [176, 16, 0], [6, 0, 0]] },
  bus: { name: 'Walk (0) / bus (1) vs rain (0) / no rain (1) (H16)', xl: 'X (0 walk, 1 bus)', yl: 'Y (0 rain, 1 dry)', xs: [0, 1], ys: [0, 1], den: 8, m: [[1, 2], [3, 2]] },
  urn: { name: 'Urn 4R 3G 2B, draw 3: X = red, Y = green (H20)', xl: 'X (red)', yl: 'Y (green)', xs: [0, 1, 2, 3], ys: [0, 1, 2, 3], den: 84, m: [[0, 3, 6, 1], [4, 24, 12, 0], [12, 18, 0, 0], [4, 0, 0, 0]] },
  indep: { name: 'An independent pair (for comparison)', xl: 'X', yl: 'Y', xs: [0, 1, 2], ys: [0, 1], den: 40, m: [[3, 7], [6, 14], [3, 7]] }
};
TOOL_IMPL.joint = function (root, preset) {
  let k = JOINT[preset] ? preset : 'cards', selX = null, selY = null;
  const tbl = h('div', { class: 'scrollx' }), cond = h('div'), ro = h('div'), ind = h('p', { style: 'margin:10px 0 0' });
  const sel = select('Example', Object.entries(JOINT).map(([kk, v]) => [kk, v.name]), k, v => { k = v; selX = selY = null; draw(); });
  root.append(toolShell({ name: 'Joint Table Lab' }, 'Ch 5'), h('div', { class: 'ctrls' }, sel), h('p', { class: 'muted', style: 'margin:0;font-size:13.5px' }, 'Tap a row label to condition on X = x, or a column label to condition on Y = y.'), tbl, cond, ro, ind);
  function draw() {
    const J = JOINT[k], D = J.den, M = J.m;
    const px = M.map(r => r.reduce((a, b) => a + b, 0)), py = J.ys.map((_, j) => M.reduce((a, r) => a + r[j], 0));
    const t = h('table', { class: 't jt' });
    t.append(h('tr', null, h('th', null, 'x \\ y'), J.ys.map((y, j) => h('th', { class: selY === j ? 'sel' : '', style: 'cursor:pointer', tabindex: 0, onclick: () => { selY = selY === j ? null : j; selX = null; draw(); } }, 'y=' + y)), h('th', null, 'p_X(x)')));
    J.xs.forEach((x, i) => t.append(h('tr', null, h('th', { class: selX === i ? 'sel' : '', style: 'cursor:pointer', tabindex: 0, onclick: () => { selX = selX === i ? null : i; selY = null; draw(); } }, 'x=' + x),
      M[i].map((c, j) => h('td', { class: 'cell' + ((selX === i || selY === j) ? ' sel' : '') }, String(c))), h('th', null, String(px[i])))));
    t.append(h('tr', null, h('th', null, 'p_Y(y)'), py.map((c, j) => h('th', { class: selY === j ? 'sel' : '' }, String(c))), h('th', null, String(D))));
    tbl.replaceChildren(h('p', { style: 'font-size:13px;margin:8px 0 0' }, h('b', null, 'Rows: '), J.xl, ' · ', h('b', null, 'Columns: '), J.yl), t, h('p', { class: 'muted', style: 'font-size:12.5px;margin:4px 0 0' }, 'All entries are counts ÷ ' + D + '.'));
    if (selX != null) {
      cond.replaceChildren(h('h4', null, 'Conditional distribution of Y given X = ' + J.xs[selX]), readout(J.ys.map((y, j) => ['P(Y=' + y + ' | X=' + J.xs[selX] + ')', px[selX] ? M[selX][j] + '/' + px[selX] + ' = ' + fmt(M[selX][j] / px[selX]) : '—', M[selX][j] > 0])),
        h('p', { class: 'muted', style: 'font-size:13px' }, 'E[Y | X = ' + J.xs[selX] + '] = ' + fmt(J.ys.reduce((a, y, j) => a + y * M[selX][j], 0) / px[selX])));
    } else if (selY != null) {
      cond.replaceChildren(h('h4', null, 'Conditional distribution of X given Y = ' + J.ys[selY]), readout(J.xs.map((x, i) => ['P(X=' + x + ' | Y=' + J.ys[selY] + ')', py[selY] ? M[i][selY] + '/' + py[selY] + ' = ' + fmt(M[i][selY] / py[selY]) : '—', M[i][selY] > 0])),
        h('p', { class: 'muted', style: 'font-size:13px' }, 'E[X | Y = ' + J.ys[selY] + '] = ' + fmt(J.xs.reduce((a, x, i) => a + x * M[i][selY], 0) / py[selY])));
    } else cond.replaceChildren();
    let EX = 0, EY = 0, EX2 = 0, EY2 = 0, EXY = 0;
    J.xs.forEach((x, i) => J.ys.forEach((y, j) => { const p = M[i][j] / D; EX += x * p; EY += y * p; EX2 += x * x * p; EY2 += y * y * p; EXY += x * y * p; }));
    const VX = EX2 - EX * EX, VY = EY2 - EY * EY, C = EXY - EX * EY;
    ro.replaceChildren(readout([['E[X]', fmt(EX)], ['E[Y]', fmt(EY)], ['V(X)', fmt(VX)], ['V(Y)', fmt(VY)], ['E[XY]', fmt(EXY)], ['Cov(X,Y)', fmt(C), true], ['ρ(X,Y)', fmt(C / Math.sqrt(VX * VY)), true], ['V(X+Y)', fmt(VX + VY + 2 * C)]]));
    let bad = null;
    J.xs.forEach((x, i) => J.ys.forEach((y, j) => { if (!bad && Math.abs(M[i][j] / D - px[i] * py[j] / (D * D)) > 1e-12) bad = [x, y, M[i][j] / D, px[i] * py[j] / (D * D)]; }));
    ind.innerHTML = bad ? `<b style="color:var(--bad)">Dependent.</b> For example p(${bad[0]},${bad[1]}) = ${fmt(bad[2])}, but p_X(${bad[0]})·p_Y(${bad[1]}) = ${fmt(bad[3])}.` : '<b style="color:var(--good)">Independent.</b> Every cell equals p_X(x)·p_Y(y).';
  }
  draw(); return null;
};

/* ----- Correlation ----- */
TOOL_IMPL.corr = function (root) {
  let rho = 0.7, unit = 1, pts = [];
  const cv = h('canvas', { role: 'img', 'aria-label': 'Scatter plot' }); const ro = h('div');
  function gen() { pts = []; for (let i = 0; i < 160; i++) { const z1 = randn(), z2 = randn(); pts.push([z1, rho * z1 + Math.sqrt(1 - rho * rho) * z2]); } }
  const u = select('Units of X (study time)', [['1', 'hours'], ['60', 'minutes']], '1', v => { unit = +v; draw(); });
  root.append(toolShell({ name: 'Correlation Playground' }, 'Ch 5'), h('div', { class: 'ctrls' }, slider('True ρ', -1, 1, 0.05, rho, v => { rho = v; gen(); draw(); }, v => fmt(v, 2)), u), h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => { gen(); draw(); } }, 'New sample')), cv, ro,
    h('p', { class: 'muted', style: 'font-size:13px' }, 'Switch hours ↔ minutes: the sample covariance jumps by 60×, but r stays put.'));
  function draw() {
    const xs = pts.map(p => (3 + 0.8 * p[0]) * unit), ys = pts.map(p => 80 + 8 * p[1]); const n = xs.length;
    const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
    const cov = sxy / (n - 1), r = sxy / Math.sqrt(sxx * syy);
    ro.replaceChildren(readout([['Sample Cov', fmt(cov, 3), true], ['Sample r', fmt(r, 3), true], ['n', n]]));
    const xmin = Math.min(...xs), xmax = Math.max(...xs), ymin = Math.min(...ys), ymax = Math.max(...ys);
    const { ctx, w, h: hh } = canvasCtx(cv, 240);
    const P = { l: 38, r: 10, t: 10, b: 24 };
    const X = x => P.l + (x - xmin) / (xmax - xmin) * (w - P.l - P.r), Y = y => hh - P.b - (y - ymin) / (ymax - ymin) * (hh - P.t - P.b);
    ctx.fillStyle = cssv('--muted'); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    niceTicks(xmin, xmax, 5).forEach(v => ctx.fillText(fmt(v, 2), X(v), hh - P.b + 6));
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; niceTicks(ymin, ymax, 4).forEach(v => { ctx.fillText(fmt(v, 1), P.l - 5, Y(v)); ctx.strokeStyle = cssv('--line'); ctx.beginPath(); ctx.moveTo(P.l, Y(v)); ctx.lineTo(w - P.r, Y(v)); ctx.stroke(); });
    ctx.fillStyle = cssv('--mass'); ctx.globalAlpha = .75; xs.forEach((x, i) => { ctx.beginPath(); ctx.arc(X(x), Y(ys[i]), 3, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    const b = sxy / sxx; ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(xmin), Y(my + b * (xmin - mx))); ctx.lineTo(X(xmax), Y(my + b * (xmax - mx))); ctx.stroke();
    ctx.fillStyle = cssv('--muted'); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('grade', P.l + 4, P.t);
  }
  gen(); draw(); return draw;
};

/* ----- Transformation simulator ----- */
const TRANS = {
  y2x: { name: 'Y = 2X, X ~ U(0,1)', samp: () => 2 * Math.random(), pdf: y => (y >= 0 && y <= 2) ? 0.5 : 0, rng: [-0.2, 2.2], mean: 1, label: 'f_Y(y) = 1/2 on [0, 2]' },
  lin: { name: 'X = 2Y − 1, f_Y(y) = 2(1 − y)', samp: () => 2 * (1 - Math.sqrt(1 - Math.random())) - 1, pdf: x => (x >= -1 && x <= 1) ? (1 - x) / 2 : 0, rng: [-1.1, 1.1], mean: -1 / 3, label: 'f_X(x) = (1 − x)/2 on [−1, 1]' },
  sq: { name: 'X = Y², f_Y(y) = 2(1 − y)', samp: () => { const y = 1 - Math.sqrt(1 - Math.random()); return y * y; }, pdf: x => (x > 0 && x <= 1) ? 1 / Math.sqrt(x) - 1 : 0, rng: [0, 1], mean: 1 / 6, label: 'f_X(x) = x^(−1/2) − 1 on (0, 1]', cap: 6 },
  tri: { name: 'T = X − Y, (X,Y) uniform on triangle 2y ≤ x ≤ 2', samp: () => { for (;;) { const x = 2 * Math.random(), y = Math.random(); if (2 * y <= x) return x - y; } }, pdf: t => t < 0 || t > 2 ? 0 : (t <= 1 ? t : 2 - t), rng: [-0.1, 2.1], mean: 1, label: 'f_T(t) = t on [0,1], 2 − t on [1,2]' },
  neglog: { name: 'U = −ln X, X ~ U(0,1)', samp: () => -Math.log(1 - Math.random()), pdf: u => u < 0 ? 0 : Math.exp(-u), rng: [0, 6], mean: 1, label: 'f_U(u) = e^(−u): Exponential(1)' },
  zsq: { name: 'U = Z², Z ~ N(0,1)', samp: () => { const z = randn(); return z * z; }, pdf: u => u <= 0 ? 0 : Math.exp(-u / 2) / Math.sqrt(2 * Math.PI * u), rng: [0, 6], mean: 1, label: 'f_U(u): χ²(1)', cap: 2 }
};
TOOL_IMPL.transform = function (root) {
  let k = 'tri', N = 10000, data = [];
  const cv = h('canvas', { role: 'img', 'aria-label': 'Simulated histogram vs derived pdf' }); const ro = h('div'); const lab = h('p', { class: 'mono', style: 'font-size:13px' });
  const sel = select('Transformation', Object.entries(TRANS).map(([kk, v]) => [kk, v.name]), k, v => { k = v; gen(); draw(); });
  const nsel = select('Simulated draws', [['1000', '1,000'], ['10000', '10,000'], ['50000', '50,000']], '10000', v => { N = +v; gen(); draw(); });
  root.append(toolShell({ name: 'Transformation Simulator' }, 'Ch 6'), h('div', { class: 'ctrls' }, sel, nsel), h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => { gen(); draw(); } }, 'Resample')), cv, lab, ro,
    h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'simulated histogram'), h('span', null, h('i', { style: 'background:' + cssv('--accent') }), 'pdf from the CDF method')));
  function gen() { const T = TRANS[k]; data = new Array(N); for (let i = 0; i < N; i++) data[i] = T.samp(); }
  function draw() {
    const T = TRANS[k]; const [lo, hi] = T.rng; const nb = 40, bw = (hi - lo) / nb; const cnt = new Array(nb).fill(0);
    data.forEach(v => { const b = Math.floor((v - lo) / bw); if (b >= 0 && b < nb) cnt[b]++; });
    const dens = cnt.map(c => c / (N * bw));
    const curve = []; for (let i = 0; i <= 300; i++) { const x = lo + (hi - lo) * i / 300; curve.push([x, T.pdf(x)]); }
    let ymax = Math.max(...dens, ...curve.map(c => c[1]).filter(isFinite)); if (T.cap) ymax = Math.min(ymax, T.cap); ymax *= 1.1;
    const { ctx, w, h: hh } = canvasCtx(cv, 220);
    const F = frame(ctx, w, hh, lo, hi, ymax);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, hh - F.P.b); ctx.clip();
    ctx.fillStyle = cssv('--mass'); ctx.globalAlpha = .6; dens.forEach((d, i) => { const x0 = F.X(lo + i * bw), x1 = F.X(lo + (i + 1) * bw); ctx.fillRect(x0 + .5, F.Y(d), x1 - x0 - 1, F.Y(0) - F.Y(d)); }); ctx.globalAlpha = 1;
    ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2.4; ctx.beginPath(); let s = false;
    curve.forEach(([x, v]) => { if (!isFinite(v)) return; const yy = F.Y(Math.min(v, ymax * 1.5)); s ? ctx.lineTo(F.X(x), yy) : (ctx.moveTo(F.X(x), yy), s = true); }); ctx.stroke(); ctx.restore();
    lab.textContent = T.label;
    const sm = data.reduce((a, b) => a + b, 0) / N;
    ro.replaceChildren(readout([['Simulated mean', fmt(sm, 4)], ['Theoretical mean', fmt(T.mean, 4), true]]));
  }
  gen(); draw(); return draw;
};

/* ----- Sampling distributions ----- */
const POPS = {
  pois: { name: 'Poisson(1), as in Handout 25', disc: 1, mu: 1, v: 1, samp: () => { let k = 0, p = Math.random(); const L = Math.exp(-1); while (p > L) { p *= Math.random(); k++; } return k; } },
  unif: { name: 'Uniform(0, 1)', mu: .5, v: 1 / 12, lo: 0, hi: 1, samp: Math.random, F: x => Math.min(1, Math.max(0, x)), f: x => x >= 0 && x <= 1 ? 1 : 0 },
  ore: { name: 'f(y) = 3y² on (0, 1), the ore example', mu: .75, v: 3 / 80, lo: 0, hi: 1, samp: () => Math.cbrt(Math.random()), F: x => Math.min(1, Math.max(0, x)) ** 3, f: x => x >= 0 && x <= 1 ? 3 * x * x : 0 },
  lin: { name: 'f(x) = 2x on (0, 1), as in Handout 26', mu: 2 / 3, v: 1 / 18, lo: 0, hi: 1, samp: () => Math.sqrt(Math.random()), F: x => Math.min(1, Math.max(0, x)) ** 2, f: x => x >= 0 && x <= 1 ? 2 * x : 0 },
  expo: { name: 'Exponential, mean 1', mu: 1, v: 1, lo: 0, hi: Infinity, samp: () => -Math.log(1 - Math.random()), F: x => x <= 0 ? 0 : 1 - Math.exp(-x), f: x => x < 0 ? 0 : Math.exp(-x) }
};
TOOL_IMPL.sampling = function (root, preset) {
  let stat = preset || 'mean', k = stat === 'mean' ? 'pois' : 'lin', n = stat === 'mean' ? 10 : 3, data = []; const R = 5000;
  const cv = h('canvas', { role: 'img', 'aria-label': 'Histogram of the statistic over many samples' }), ro = h('div'), note = h('p', { class: 'muted', style: 'font-size:13.5px' });
  const redo = () => { gen(); draw(); };
  root.append(toolShell({ name: 'Sampling Distribution Lab' }, 'Ch 7'), h('p', { class: 'muted', style: 'margin:0 0 8px;font-size:13.5px' }, 'Draw 5,000 samples of size n and plot one number from each sample.'),
    h('div', { class: 'ctrls' }, select('Population', Object.entries(POPS).map(([a, b]) => [a, b.name]), k, v => { k = v; redo(); }),
      select('Statistic', [['mean', 'Sample mean'], ['min', 'Minimum'], ['max', 'Maximum']], stat, v => { stat = v; redo(); }),
      slider('Sample size n', 1, 50, 1, n, v => { n = v; redo(); }, v => v)), cv, ro, note,
    h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + cssv('--mass') }), 'simulated'), h('span', null, h('i', { style: 'background:' + cssv('--accent') }), 'theory')));
  function gen() { const P = POPS[k]; data = new Array(R); for (let i = 0; i < R; i++) { let s = 0, a = Infinity, b = -Infinity; for (let j = 0; j < n; j++) { const x = P.samp(); s += x; if (x < a) a = x; if (x > b) b = x; } data[i] = stat === 'mean' ? s / n : stat === 'min' ? a : b; } }
  function draw() {
    const P = POPS[k], sm = data.reduce((a, b) => a + b, 0) / R, sd = Math.sqrt(data.reduce((a, b) => a + (b - sm) ** 2, 0) / (R - 1)), se = Math.sqrt(P.v / n);
    let lo = Math.min(...data), hi = Math.max(...data), bw;
    if (P.disc) { const st = stat === 'mean' ? 1 / n : 1; bw = st * Math.max(1, Math.ceil((hi - lo) / st / 40)); lo -= bw / 2; hi += bw / 2; } else { bw = (hi - lo) / 36 || .01; }
    const nb = Math.max(1, Math.ceil((hi - lo) / bw - 1e-9)), c = new Array(nb).fill(0); data.forEach(v => c[Math.min(nb - 1, Math.floor((v - lo) / bw + 1e-9))]++);
    const d = c.map(x => x / (R * bw)); hi = lo + nb * bw;
    const pdf = stat === 'mean' ? x => Math.exp(-((x - P.mu) ** 2) / (2 * se * se)) / (se * Math.sqrt(2 * Math.PI)) : P.disc ? null : stat === 'max' ? x => n * P.F(x) ** (n - 1) * P.f(x) : x => n * (1 - P.F(x)) ** (n - 1) * P.f(x);
    const pts = []; if (pdf) for (let i = 0; i <= 200; i++) { const x = lo + (hi - lo) * i / 200; pts.push([x, pdf(x)]); }
    const ymax = Math.max(...d, ...pts.map(p => p[1])) * 1.1, { ctx, w, h: hh } = canvasCtx(cv, 220), F = frame(ctx, w, hh, lo, hi, ymax);
    ctx.fillStyle = cssv('--mass'); ctx.globalAlpha = .65; d.forEach((v, i) => { const a = F.X(lo + i * bw), b = F.X(lo + (i + 1) * bw); ctx.fillRect(a + .5, F.Y(v), Math.max(1, b - a - 1), F.Y(0) - F.Y(v)); }); ctx.globalAlpha = 1;
    if (pdf) { ctx.strokeStyle = cssv('--accent'); ctx.lineWidth = 2.4; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(F.X(x), F.Y(y)) : ctx.moveTo(F.X(x), F.Y(y))); ctx.stroke(); }
    ro.replaceChildren(readout(stat === 'mean' ? [['Mean of x̄ (simulated)', fmt(sm)], ['Theory: μ', fmt(P.mu), true], ['SD of x̄ (simulated)', fmt(sd)], ['Theory: σ/√n', fmt(se), true]] : [['Mean (simulated)', fmt(sm)], ['SD (simulated)', fmt(sd)]]));
    note.textContent = stat === 'mean' ? 'The curve is the normal curve from the central limit theorem. Raise n and watch the histogram move toward it.' : P.disc ? 'This population is discrete, so the pdf formula for order statistics does not apply.' : 'The curve is the exact order-statistic density, ' + (stat === 'max' ? 'n·F(x)ⁿ⁻¹·f(x).' : 'n·[1 − F(x)]ⁿ⁻¹·f(x).');
  }
  gen(); draw(); return draw;
};

function mountTool(el) {
  const id = el.dataset.tool; if (!TOOL_IMPL[id] || el.dataset.mounted) return;
  el.dataset.mounted = '1'; el.classList.add('tool');
  const redraw = TOOL_IMPL[id](el, el.dataset.preset);
  if (redraw) { redrawers.add({ el, redraw }); }
}
let rT; function redrawAll() { clearTimeout(rT); rT = setTimeout(() => { for (const r of Array.from(redrawers)) { if (!r.el.isConnected) { redrawers.delete(r); continue; } if (r.el.offsetParent !== null) r.redraw(); } }, 80); }
window.addEventListener('resize', redrawAll);
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redrawAll); } catch (e) {}
new MutationObserver(redrawAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ================= QUIZ ================= */
function parseQ(qEl, lesson) {
  return { lesson, p: qEl.dataset.p, a: +qEl.dataset.a, stem: $('.stem', qEl).innerHTML, opts: $$('ol > li', qEl).map(li => li.innerHTML), why: $('.why', qEl).innerHTML };
}
function renderQ(q, idx, onDone, opts = {}) {
  const box = h('div', { class: 'q' });
  box.append(h('div', { class: 'qn' }, h('span', null, opts.label || ('Question ' + (idx + 1))), badge(q.p)), h('div', { class: 'stem', html: q.stem }));
  const list = h('div', { class: 'opts' });
  q.opts.forEach((o, i) => {
    const b = h('button', { class: 'opt', type: 'button' }, h('span', { class: 'k' }, 'ABCD'[i]), h('span', { class: 'v', html: o }));
    b.addEventListener('click', () => {
      $$('.opt', list).forEach((x, j) => { x.disabled = true; if (j === q.a) { x.classList.add('right'); x.append(h('span', { class: 'mark' }, '✓')); } });
      const ok = i === q.a; if (!ok) { b.classList.add('wrong'); b.append(h('span', { class: 'mark' }, '✕')); }
      const why = h('div', { class: 'why' + (ok ? '' : ' no'), html: '<b>' + (ok ? 'Correct.' : 'Not quite.') + '</b> ' + q.why });
      box.append(why); typeset(why);
      S.answered++; if (ok) S.correct++; save();
      onDone && onDone(ok);
    });
    list.append(b);
  });
  box.append(list);
  return box;
}
const allQuestions = () => LESSONS.flatMap(l => $$('[data-s="quiz"] .q', l.tpl.content).map(q => parseQ(q, l)));
const allCards = () => LESSONS.flatMap(l => $$('[data-s="cards"] .fc', l.tpl.content).map((c, i) => ({ key: l.id + ':' + i, lesson: l, p: c.dataset.p, f: c.children[0].innerHTML, b: c.children[1].innerHTML })));

/* ================= VIEWS ================= */
const view = $('#view'), barTitle = $('#barTitle'), backBtn = $('#backBtn');
let backTarget = '#learn';
backBtn.addEventListener('click', () => { location.hash = backTarget; });
window.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', window.scrollY > 4), { passive: true });

function setChrome(title, tab, back) {
  barTitle.textContent = title;
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  backBtn.hidden = !back; if (back) backTarget = back;
}
function swap(nodes) {
  try { if (mjReady) MathJax.typesetClear([view]); } catch (e) {}
  view.replaceChildren(...[].concat(nodes)); window.scrollTo(0, 0); typeset(view);
}
function lessonsIn(ch) { return LESSONS.filter(l => l.ch === ch); }
function nextUp() { return (S.last && byId[S.last] && !S.done[S.last]) ? byId[S.last] : (LESSONS.find(l => !S.done[l.id]) || LESSONS[0]); }

function vHome() {
  setChrome('Math Stat I', 'learn', null);
  const done = LESSONS.filter(l => S.done[l.id]).length;
  const qs = Object.values(S.quiz); const avg = qs.length ? Math.round(100 * qs.reduce((a, b) => a + b, 0) / qs.length) : null;
  const nu = nextUp();
  const nodes = [
    h('div', { class: 'hero' },
      h('div', { class: 'eyebrow' }, '26 handouts · 7 chapters · ' + LESSONS.length + ' lessons'),
      h('h2', { class: 'display' }, 'Probability & mathematical statistics, one handout at a time'),
      h('p', { class: 'muted', style: 'margin:0' }, 'Every lesson has notes, the handout examples worked out, hand-picked videos, a quiz, and flashcards. The full class notes with answers and lecture videos are in the Notes tab.')),
    h('a', { class: 'continue', href: '#l-' + nu.id },
      h('div', null, h('div', { class: 'eyebrow' }, S.last ? 'Continue' : 'Start here', ' · Chapter ' + nu.ch), h('strong', null, nu.title)),
      h('span', { style: 'margin-left:auto;display:flex', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>' })),
    h('div', { class: 'overall' },
      h('div', { class: 'stat' }, h('b', null, done + '/' + LESSONS.length), h('span', null, 'lessons done')),
      h('div', { class: 'stat' }, h('b', null, avg == null ? '—' : avg + '%'), h('span', null, 'avg quiz score')),
      h('div', { class: 'stat' }, h('b', null, String(Object.keys(S.mastered).length)), h('span', null, 'cards mastered')))
  ];
  CH.forEach(c => {
    const ls = lessonsIn(c.n); const d = ls.filter(l => S.done[l.id]).length;
    nodes.push(h('section', { class: 'chapter', style: '--chc:' + chColor(c.n) },
      h('header', null, h('div', { class: 'chnum' }, String(c.n)), h('h3', null, c.title), h('div', { class: 'src' }, c.src + ' · ' + d + '/' + ls.length + ' done')),
      h('div', { class: 'meter' }, h('i', { style: 'width:' + (100 * d / ls.length) + '%' })),
      h('ul', { class: 'lessons' }, ls.map(l => h('li', null, h('a', { href: '#l-' + l.id },
        h('span', { class: 'ldot' + (S.done[l.id] ? ' done' : '') }),
        h('span', { class: 'lt' }, h('b', null, l.title), h('span', null, l.src)),
        S.quiz[l.id] != null ? h('span', { class: 'qbadge' }, Math.round(S.quiz[l.id] * 100) + '%') : null))))));
  });
  swap(nodes);
}

const TABS = [['learn', 'Learn'], ['examples', 'Examples'], ['watch', 'Videos'], ['quiz', 'Quiz'], ['cards', 'Cards']];
function vLesson(id, startTab) {
  const L = byId[id]; if (!L) return vHome();
  S.last = id; save();
  setChrome('Chapter ' + L.ch, 'learn', '#learn');
  const frag = L.tpl.content.cloneNode(true);
  const secs = {}; $$('section[data-s]', frag).forEach(s => secs[s.dataset.s] = s);
  const head = h('div', { class: 'lhead', style: '--chc:' + chColor(L.ch) },
    h('span', { class: 'chip' }, 'Ch ' + L.ch + ' · ' + CH[L.ch - 1].title), h('h2', { class: 'display', style: 'font-size:clamp(24px,6.4vw,30px);margin-top:10px' }, L.title), h('div', { class: 'muted', style: 'font-size:13px' }, L.src),
    h('div', { class: 'row', style: 'margin-top:8px' }, handoutsOf(L).map(n => h('a', { class: 'btn sm', href: '#n-' + n }, 'Class notes: Handout ' + n))));
  const seg = h('div', { class: 'seg', role: 'tablist' });
  const panes = {};
  TABS.forEach(([k, label]) => {
    const pane = h('div', { class: 'pane', role: 'tabpanel', id: 'pane-' + k, hidden: true });
    if (secs[k]) pane.append(secs[k]);
    panes[k] = pane;
    const n = k === 'quiz' ? L.nq : k === 'cards' ? L.nc : k === 'examples' && secs.examples ? $$('details', secs.examples).length : k === 'watch' && secs.watch ? $$('.vid', secs.watch).length + lessonLectures(L).length : null;
    seg.append(h('button', { role: 'tab', 'data-k': k, onclick: () => show(k) }, label, n ? h('span', { class: 'n' }, String(n)) : null));
  });
  $$('details.sol', frag).concat(secs.examples ? $$('details.sol', secs.examples) : []).forEach(d => { const s = $('summary', d), b = badge(d.dataset.p); if (b && !$('.pri', s)) s.append(b); });
  if (secs.watch) {
    $$('a.vid', secs.watch).forEach(a => {
      const title = a.textContent; a.target = '_blank'; a.rel = 'noopener';
      a.replaceChildren(h('span', { class: 'play', html: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>' }),
        h('span', null, h('span', { class: 'tag' }, a.dataset.tag || 'Video'), h('b', null, title), h('small', null, (a.dataset.by ? a.dataset.by + ' · ' : '') + 'YouTube')));
    });
    secs.watch.prepend(h('p', { class: 'muted', style: 'margin-top:0' }, 'Watch "Start here" first, then use the deep dives to go further. Videos open in YouTube.'));
    const lec = lessonLectures(L);
    if (lec.length) secs.watch.prepend(h('h3', null, 'Your class lectures'), ...lec.map(lecLink), h('h3', null, 'More on YouTube'));
    secs.watch.append(h('a', { class: 'search-yt', target: '_blank', rel: 'noopener', href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(L.title.replace(/&/g, 'and') + ' probability statistics') }, 'Search YouTube for more on this topic ↗'));
  }
  if (secs.quiz) {
    const qs = $$('.q', secs.quiz).map(q => parseQ(q, L)); let answered = 0, right = 0;
    const score = h('div', { class: 'scorebar', hidden: true });
    const build = () => {
      answered = 0; right = 0; score.hidden = true;
      secs.quiz.replaceChildren(h('p', { class: 'muted', style: 'margin-top:0' }, 'Pick an answer to see the explanation. Your first-try score is saved.'),
        ...qs.map((q, i) => renderQ(q, i, ok => {
          answered++; if (ok) right++;
          if (answered === qs.length) {
            const pct = right / qs.length; S.quiz[L.id] = Math.max(S.quiz[L.id] || 0, pct); if (pct >= 0.5) S.done[L.id] = true; save(); updDone();
            score.replaceChildren(h('b', null, right + '/' + qs.length), h('span', { style: 'flex:1' }, pct === 1 ? 'Perfect. On to the next lesson.' : pct >= .5 ? 'Good work. Review the explanations for the ones you missed.' : 'Re-read the Learn tab and try again.'), h('button', { class: 'btn sm', onclick: () => { build(); typeset(secs.quiz); } }, 'Retry'));
            score.hidden = false; score.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        })), score);
    };
    build();
  }
  if (secs.cards) {
    const wrap = h('div', { class: 'mini-flash' });
    $$('.fc', secs.cards).forEach(c => {
      const item = h('div', { class: 'fc' }); const bk = h('div', { class: 'bk', html: c.children[1].innerHTML });
      item.append(h('button', { type: 'button', onclick: () => item.classList.toggle('open') }, h('span', { class: 'cq', html: c.children[0].innerHTML }), badge(c.dataset.p)), bk); wrap.append(item);
    });
    secs.cards.replaceChildren(h('p', { class: 'muted', style: 'margin-top:0' }, 'Tap a card to reveal it. For spaced practice across all lessons, use the Cards tab.'), wrap);
  }
  const prev = LESSONS[L.i - 1], next = LESSONS[L.i + 1];
  const doneBtn = h('button', { class: 'btn' });
  function updDone() { doneBtn.className = 'btn ' + (S.done[id] ? 'good' : 'primary'); doneBtn.textContent = S.done[id] ? 'Completed ✓' : 'Mark complete'; }
  doneBtn.addEventListener('click', () => { S.done[id] = !S.done[id]; save(); updDone(); });
  updDone();
  const foot = h('div', { class: 'lessonfoot' },
    prev ? h('a', { class: 'btn', href: '#l-' + prev.id, 'aria-label': 'Previous lesson' }, '‹ Prev') : h('span'), doneBtn,
    next ? h('a', { class: 'btn', href: '#l-' + next.id, 'aria-label': 'Next lesson' }, 'Next ›') : h('a', { class: 'btn', href: '#practice' }, 'Practice ›'));
  function show(k) {
    $$('button', seg).forEach(b => b.classList.toggle('on', b.dataset.k === k));
    Object.entries(panes).forEach(([kk, p]) => p.hidden = kk !== k);
    $$('.tool[data-tool]', panes[k]).forEach(mountTool);
    redrawAll();
    const top = seg.getBoundingClientRect().top + window.scrollY - 70; if (window.scrollY > top) window.scrollTo(0, top);
  }
  swap([head, seg, ...Object.values(panes), foot]);
  show(startTab || 'learn');
}

/* Class notes */
const NOTES = DATA.notes, noteBy = Object.fromEntries(NOTES.map(n => [n.n, n]));
const handoutsOf = L => { const m = L.src.match(/Handouts? (\d+)(?:–(\d+))?/), a = +m[1], b = +(m[2] || m[1]); return Array.from({ length: b - a + 1 }, (_, i) => a + i); };
const lecturesFor = hs => DATA.lectures.filter(l => l.h.some(x => hs.includes(x)));
const lessonLectures = L => { const m = L.src.match(/pp\. (\d+)–(\d+)/); return DATA.lectures.filter(l => l.a <= +m[2] && l.b >= +m[1]); };
const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
const lecPages = l => l.a === l.b ? 'course page ' + l.a : 'course pages ' + l.a + '–' + l.b;
const lecLink = l => h('a', { class: 'vid lec', href: l.u, target: '_blank', rel: 'noopener' }, h('span', { class: 'play', html: PLAY }), h('span', null, h('span', { class: 'tag' }, 'Class lecture'), h('b', null, 'Lecture ' + l.n), h('small', null, 'Covers ' + lecPages(l))));

function vNotes(query) {
  setChrome('Class notes', 'notes', null);
  const box = h('input', { type: 'search', class: 'nsearch', placeholder: 'Search the notes, e.g. Bayes', 'aria-label': 'Search the class notes', value: query || '' });
  const res = h('div'), list = h('div');
  CH.forEach(c => {
    const hs = NOTES.filter(n => n.ch === c.n), ls = lecturesFor(hs.map(x => x.n));
    list.append(h('section', { class: 'chapter', style: '--chc:' + chColor(c.n) },
      h('header', null, h('div', { class: 'chnum' }, String(c.n)), h('h3', null, c.title), h('div', { class: 'src' }, ls.length > 1 ? 'Lectures ' + ls[0].n + '–' + ls[ls.length - 1].n : ls.length ? 'Lecture ' + ls[0].n : '')),
      h('ul', { class: 'lessons' }, hs.map(n => { const qa = n.pages.flatMap(p => p.qa), hi = qa.filter(q => q.p === 'H').length;
        return h('li', null, h('a', { href: '#n-' + n.n }, h('span', { class: 'hno' }, String(n.n)), h('span', { class: 'lt' }, h('b', null, n.title), h('span', null, n.pages.length + ' pages · ' + qa.length + ' answers · ' + hi + ' high priority')))); }))));
  });
  const run = () => {
    const words = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean); list.hidden = words.length > 0; res.replaceChildren(); if (!words.length) return;
    const hits = [];
    NOTES.forEach(n => n.pages.forEach(p => {
      const has = t => words.every(w => t.toLowerCase().includes(w));
      p.qa.forEach(q => { if (has(q.q + ' ' + q.a)) hits.push({ s: has(q.q) ? 0 : 1, n, p, t: q.q, pr: q.p }); });
      if (!p.qa.some(q => has(q.q + ' ' + q.a))) { const d = h('div', { html: p.t.replace(/</g, ' <') }).textContent.replace(/\s+/g, ' ').trim(); if (has(d + ' ' + n.title)) { const i = Math.max(0, d.toLowerCase().indexOf(words[0]) - 40); hits.push({ s: 2, n, p, t: (i ? '…' : '') + d.slice(i, i + 130) + '…' }); } }
    }));
    hits.sort((a, b) => a.s - b.s);
    res.append(h('p', { class: 'muted' }, hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') + (hits.length > 60 ? ', showing the first 60' : '') : 'Nothing found. Try one shorter word.'),
      h('div', { class: 'toollist' }, hits.slice(0, 60).map(x => h('a', { href: '#n-' + x.n.n + '-p' + x.p.p, style: '--chc:' + chColor(x.n.ch) }, h('span', { class: 'ico' }, String(x.n.n)), h('span', null, h('span', { class: 'hitq' }, x.t), h('small', null, 'Handout ' + x.n.n + ' · page ' + x.p.p)), badge(x.pr)))));
  };
  box.addEventListener('input', run);
  swap([h('div', { class: 'eyebrow' }, '26 handouts · 205 pages'), h('h2', { class: 'display' }, 'Class notes'),
    h('p', null, 'Every handout page, with its questions answered in ', h('span', { class: 'red' }, 'red'), ' and the lecture videos beside each handout.'),
    h('p', { class: 'muted small' }, 'High priority marks the core results that later chapters build on and the standard problem types. It is a study suggestion, not a list from your instructor.'),
    box, res, list, h('a', { class: 'btn', href: '#lectures' }, 'All 42 lecture videos')]);
  if (query) run();
}
let blobs = [];
function vHandout(n, page) {
  const N = noteBy[n]; if (!N) return vNotes();
  setChrome('Handout ' + n, 'notes', '#notes');
  blobs.forEach(URL.revokeObjectURL); blobs = [];
  const ls = lecturesFor([n]), imgs = {}, root = h('div', { class: 'hand' });
  let pf = '', hide = !!S.hideAns;
  const secs = N.pages.map(p => {
    let pic = null;
    if (p.img) { const im = h('img', { alt: 'Handout ' + n + ', page ' + p.p, width: p.w, height: p.h }); imgs[p.p] = im; pic = h('div', { class: 'pimg', role: 'button', tabindex: 0, 'aria-label': 'Zoom page ' + p.p }, im); const z = () => pic.classList.toggle('zoom'); pic.addEventListener('click', z); pic.addEventListener('keydown', e => { if (e.key === 'Enter') z(); }); }
    return h('section', { class: 'npage', id: 'np-' + p.p, 'data-n': p.qa.length },
      h('div', { class: 'phead' }, h('span', null, 'Page ' + p.p), h('span', { class: 'muted' }, 'course page ' + p.c)),
      DATA.lectures.filter(l => l.a === p.c).map(l => h('a', { class: 'lecstart', href: l.u, target: '_blank', rel: 'noopener' }, h('span', { html: PLAY }), 'Lecture ' + l.n + ' starts here')),
      h('div', { class: 'pbody' }, pic || h('div', { class: 'ptext', html: p.t })),
      p.qa.map(q => { const a = h('div', { class: 'red qa-a' }, h('b', null, 'Answer: '), q.a); const btn = h('button', { class: 'btn sm qa-show', onclick: () => el.classList.add('open') }, 'Show answer');
        const el = h('div', { class: 'qa', 'data-p': q.p }, h('div', { class: 'qa-q' }, h('span', null, q.q), badge(q.p)), btn, a); return el; }));
  });
  const apply = () => { root.classList.toggle('hide-a', hide); secs.forEach(s => { $$('.qa', s).forEach(q => { q.hidden = !!pf && q.dataset.p !== pf; q.classList.remove('open'); }); s.hidden = !!pf && !$$('.qa', s).some(q => !q.hidden); }); };
  const fbox = h('div'), draw = () => fbox.replaceChildren(priFilter(pf, k => { pf = k; draw(); apply(); }));
  draw();
  const cbId = 'c' + (++uid), cb = h('input', { type: 'checkbox', id: cbId, checked: hide, onchange: () => { hide = cb.checked; S.hideAns = hide; save(); apply(); } });
  const prev = noteBy[n - 1], next = noteBy[n + 1];
  root.append(h('div', { class: 'lhead', style: '--chc:' + chColor(N.ch) }, h('span', { class: 'chip' }, 'Ch ' + N.ch + ' · ' + CH[N.ch - 1].title), h('h2', { class: 'display', style: 'font-size:clamp(24px,6.4vw,30px);margin-top:10px' }, N.title)),
    ls.length ? h('div', { class: 'lecs' }, h('h3', null, ls.length > 1 ? 'Lecture videos' : 'Lecture video'), ls.map(lecLink)) : '',
    h('div', { class: 'row' }, LESSONS.filter(l => handoutsOf(l).includes(n)).map(l => h('a', { class: 'btn sm', href: '#l-' + l.id }, 'Lesson: ' + l.title))),
    h('h3', null, 'Notes and answers'), fbox, h('label', { class: 'check', for: cbId }, cb, ' Hide answers so I can test myself'), h('p', { class: 'muted small' }, 'Tap a page to zoom in, then swipe sideways.'),
    ...secs, h('div', { class: 'lessonfoot' }, prev ? h('a', { class: 'btn', href: '#n-' + prev.n }, '‹ Handout ' + prev.n) : h('span'), h('a', { class: 'btn', href: '#notes' }, 'All notes'), next ? h('a', { class: 'btn', href: '#n-' + next.n }, 'Handout ' + next.n + ' ›') : h('span')));
  apply(); swap(root);
  if (page && $('#np-' + page)) $('#np-' + page).scrollIntoView();
  if (Object.keys(imgs).length) DATA.open('pages/h' + String(n).padStart(2, '0') + '.bin').then(buf => {
    if (!root.isConnected) return;
    const len = new DataView(buf).getUint32(0), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
    for (const p in head) { const u = URL.createObjectURL(new Blob([new Uint8Array(buf, 4 + len + head[p][0], head[p][1])], { type: 'image/webp' })); blobs.push(u); imgs[p].src = u; }
  }).catch(() => { Object.values(imgs).forEach(im => im.parentElement.replaceChildren(h('p', { class: 'muted' }, 'This page image could not be loaded. Connect to the internet once and reopen the handout.'))); });
}
function vLectures() {
  setChrome('Lecture videos', 'notes', '#notes');
  swap([h('div', { class: 'eyebrow' }, 'Lectures 2–43'), h('h2', { class: 'display' }, 'Lecture videos'),
    h('p', null, 'Every class lecture, with the pages it covers.'),
    h('p', { class: 'muted small' }, 'Lecture 1 was not in your file. Videos need internet.'),
    ...DATA.lectures.map(l => h('div', { class: 'lecrow' }, lecLink(l), h('div', { class: 'row' }, l.h.map(n => h('a', { class: 'btn sm', href: '#n-' + n }, 'Handout ' + n + ': ' + noteBy[n].title)))))]);
}

/* Number problems (the former Math_stat_practice app; same saved scores) */
const BANK = DATA.bank, BKEY = 'stats-practice-v1'; let BS = {}; try { BS = JSON.parse(localStorage.getItem(BKEY) || '{}') || {}; } catch (e) {}
const saveB = () => { try { localStorage.setItem(BKEY, JSON.stringify(BS)); } catch (e) {} };
const bankCh = q => +q.t.match(/\d+/)[0];
const bankScore = () => { const v = Object.values(BS); return v.length ? v.filter(x => x.correct).length + ' correct of ' + v.length + ' tried (' + BANK.length + ' in total)' : 'None tried yet (' + BANK.length + ' in total)'; };
const BV = { t: '', p: '', todo: false, order: BANK.slice(), list: null, i: 0 };
function vBank() {
  setChrome('Practice', 'practice', null);
  if (!BV.list) BV.list = BV.order.filter(q => (!BV.t || q.t === BV.t) && (!BV.p || q.p === BV.p) && (!BV.todo || !(BS[q.id] && BS[q.id].correct)));
  const again = () => { BV.list = null; BV.i = 0; vBank(); };
  const topics = [...new Set(BANK.map(q => q.t))], id = 'c' + (++uid);
  const sel = h('select', { id, onchange: () => { BV.t = sel.value; again(); } }, h('option', { value: '' }, 'All chapters'),
    h('optgroup', { label: 'Math Stat I' }, topics.slice(0, 7).map(t => h('option', { value: t, selected: t === BV.t }, t))), h('optgroup', { label: 'Beyond Math Stat I' }, topics.slice(7).map(t => h('option', { value: t, selected: t === BV.t }, t))));
  const tdId = 'c' + (++uid), td = h('input', { type: 'checkbox', id: tdId, checked: BV.todo, onchange: () => { BV.todo = td.checked; again(); } });
  const reset = h('div', { class: 'card', hidden: true }, h('p', { style: 'margin-top:0' }, 'Erase your results for all number problems on this device?'), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { BS = {}; saveB(); again(); } }, 'Erase results'), h('button', { class: 'btn', onclick: () => { reset.hidden = true; } }, 'Cancel')));
  const nodes = [modeTabs('bank'), h('h2', { class: 'display' }, 'Number problems'),
    h('div', { class: 'ctrl' }, h('label', { for: id }, 'Chapter'), sel), priFilter(BV.p, k => { BV.p = k; again(); }), h('label', { class: 'check', for: tdId }, td, ' Only problems I have not solved')];
  const foot = [h('div', { class: 'row', style: 'margin-top:16px' }, h('button', { class: 'btn sm', onclick: () => { BV.order = shuffle(BANK); again(); } }, 'Shuffle'), h('button', { class: 'btn sm', onclick: () => { reset.hidden = false; } }, 'Reset results…')), h('p', { class: 'muted small' }, bankScore()), reset];
  if (!BV.list.length) return swap([...nodes, h('div', { class: 'empty card' }, 'No problems match these filters.'), ...foot]);
  BV.i = Math.min(BV.i, BV.list.length - 1);
  const q = BV.list[BV.i], old = BS[q.id], whole = Number.isInteger(q.a) && !/P\(|probability|proportion|p-value/i.test(q.q), inId = 'c' + (++uid);
  const inp = h('input', { type: 'text', id: inId, inputmode: 'text', autocomplete: 'off', autocapitalize: 'none', class: 'binp', value: old ? old.given : '' });
  const msg = h('p', { class: 'bmsg', role: 'status' }, old ? (old.correct ? 'You solved this one before.' : 'You missed this one before.') : ''), sol = h('div', { class: 'bsol red', hidden: true });
  const reveal = () => { sol.hidden = false; sol.replaceChildren(h('b', null, 'Answer: ' + q.a), h('ol', null, q.s.map(s => h('li', null, s))), h('small', null, 'Accepted within ±' + +(+q.tol).toPrecision(2))); };
  const check = () => {
    const raw = inp.value.trim().replace(/\u2212/g, '-').replace(',', '.'), fr = raw.match(/^(-?[\d.]+)\s*\/\s*([\d.]+)$/), v = fr ? fr[1] / fr[2] : Number(raw);
    if (raw === '' || !isFinite(v)) { msg.className = 'bmsg'; msg.textContent = 'Type a number, such as 0.25 or 1/4.'; return; }
    const ok = Math.abs(v - q.a) <= q.tol + 1e-12; BS[q.id] = { given: raw, correct: ok }; saveB();
    msg.className = 'bmsg ' + (ok ? 'ok' : 'no'); msg.textContent = ok ? 'Correct.' : 'Not quite. Check the steps below.'; reveal();
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  const go = d => { BV.i += d; vBank(); };
  swap([...nodes, h('div', { class: 'q', style: 'margin-top:14px' }, h('div', { class: 'qn' }, h('span', null, 'Problem ' + (BV.i + 1) + ' of ' + BV.list.length), badge(q.p)), h('div', { class: 'muted small' }, q.t),
      h('div', { class: 'stem' }, q.q), h('label', { for: inId, class: 'muted small' }, whole ? 'Your answer (a whole number)' : 'Your answer (round to 4 decimal places)'),
      h('div', { class: 'row' }, inp, h('button', { class: 'btn primary', onclick: check }, 'Check'), h('button', { class: 'btn', onclick: reveal }, 'Show answer')), msg, sol),
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('button', { class: 'btn', disabled: BV.i === 0, onclick: () => go(-1) }, '‹ Previous'), h('button', { class: 'btn', disabled: BV.i >= BV.list.length - 1, onclick: () => go(1) }, 'Next ›')), ...foot]);
}

/* Practice */
let PR = null; const PS = { ch: 0, p: '' };
const modeTabs = on => h('div', { class: 'seg', role: 'tablist' }, [['practice', 'Concept quiz'], ['bank', 'Number problems']].map(([k, t]) => h('button', { role: 'tab', class: k === on ? 'on' : '', 'aria-selected': String(k === on), onclick: () => { location.hash = k; } }, t)));
function vPractice() {
  setChrome('Practice', 'practice', null);
  if (PR && PR.i < PR.qs.length) return practiceStep();
  const pool = allQuestions();
  const match = () => pool.filter(q => (!PS.ch || q.lesson.ch === PS.ch) && (!PS.p || q.p === PS.p));
  const chips = h('div', { class: 'filter' }, [['All', 0]].concat(CH.map(c => ['Ch ' + c.n, c.n])).map(([t, n]) => h('button', { class: n === PS.ch ? 'on' : '', onclick: () => { PS.ch = n; vPractice(); } }, t)));
  const m = match(), begin = n => { PR = { qs: shuffle(m).slice(0, n), i: 0, right: 0, missed: [] }; practiceStep(); };
  const acc = S.answered ? Math.round(100 * S.correct / S.answered) + '% correct across ' + S.answered + ' answers so far' : 'No answers yet';
  swap([modeTabs('practice'), h('h2', { class: 'display' }, 'Concept quiz'),
    h('p', null, 'Multiple-choice questions from the lessons, in random order. Mixing topics is one of the best ways to prepare for exams.'),
    chips, priFilter(PS.p, k => { PS.p = k; vPractice(); }), h('p', { class: 'muted' }, m.length + ' questions available'),
    h('div', { class: 'row', style: 'margin-top:8px' },
      h('button', { class: 'btn primary', disabled: !m.length, onclick: () => begin(10) }, m.length > 10 ? 'Start 10 questions' : 'Start'),
      m.length > 10 ? h('button', { class: 'btn', onclick: () => begin(999) }, 'All ' + m.length) : null),
    h('div', { class: 'card', style: 'margin-top:18px' }, h('div', { class: 'eyebrow' }, 'Your record'), h('p', { style: 'margin:4px 0 0' }, acc))]);
}
function practiceStep() {
  const P = PR;
  if (P.i >= P.qs.length) {
    const pct = Math.round(100 * P.right / P.qs.length);
    const nodes = [h('div', { class: 'eyebrow' }, 'Set complete'), h('h2', { class: 'display' }, P.right + ' / ' + P.qs.length + ' (' + pct + '%)'),
      h('p', null, pct >= 80 ? 'Strong. Try another chapter mix.' : 'Review the lessons below, then try again.')];
    if (P.missed.length) {
      nodes.push(h('h3', null, 'Review these lessons'));
      const seen = new Set();
      nodes.push(h('div', { class: 'toollist' }, P.missed.filter(q => !seen.has(q.lesson.id) && seen.add(q.lesson.id)).map(q => h('a', { href: '#l-' + q.lesson.id, style: '--chc:' + chColor(q.lesson.ch) }, h('span', { class: 'ico' }, String(q.lesson.ch)), h('span', null, h('b', null, q.lesson.title), h('small', null, q.lesson.src))))));
    }
    nodes.push(h('div', { class: 'row', style: 'margin-top:16px' }, h('button', { class: 'btn primary', onclick: () => { PR = null; vPractice(); } }, 'New set')));
    swap(nodes); return;
  }
  const q = P.qs[P.i];
  const nextBtn = h('button', { class: 'btn primary', disabled: true, onclick: () => { P.i++; practiceStep(); } }, P.i + 1 === P.qs.length ? 'See results' : 'Next question');
  swap([h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { class: 'eyebrow' }, 'Question ' + (P.i + 1) + ' of ' + P.qs.length), h('button', { class: 'btn sm', onclick: () => { PR = null; vPractice(); } }, 'Quit')),
    h('div', { class: 'pbar' }, h('i', { style: 'width:' + (100 * P.i / P.qs.length) + '%' })),
    renderQ(q, P.i, ok => { if (ok) P.right++; else P.missed.push(q); nextBtn.disabled = false; }, { label: 'Ch ' + q.lesson.ch + ' · ' + q.lesson.title }),
    h('div', { class: 'row' }, nextBtn, h('a', { class: 'btn', href: '#l-' + q.lesson.id }, 'Open lesson'))]);
}

/* Flashcards */
let FC = { ch: 0, p: '', deck: null, i: 0, flipped: false };
function vCards() {
  setChrome('Flashcards', 'flashcards', null);
  const cards = allCards();
  const pool = () => cards.filter(c => (!FC.ch || c.lesson.ch === FC.ch) && (!FC.p || c.p === FC.p));
  if (!FC.deck) FC.deck = shuffle(pool().filter(c => !S.mastered[c.key]));
  const chips = h('div', { class: 'filter' }, [['All', 0]].concat(CH.map(c => ['Ch ' + c.n, c.n])).map(([t, n]) => h('button', { class: FC.ch === n ? 'on' : '', onclick: () => { FC = { ch: n, p: FC.p, deck: null, i: 0, flipped: false }; vCards(); } }, t)));
  const total = pool().length, mast = pool().filter(c => S.mastered[c.key]).length;
  const nodes = [h('div', { class: 'eyebrow' }, 'Spaced recall'), h('h2', { class: 'display' }, 'Flashcards'), chips, priFilter(FC.p, k => { FC = { ch: FC.ch, p: k, deck: null, i: 0, flipped: false }; vCards(); }),
    h('p', { class: 'muted', style: 'margin:10px 0 0' }, FC.deck.length + ' to review · ' + mast + '/' + total + ' mastered')];
  if (!FC.deck.length) {
    nodes.push(h('div', { class: 'empty card' }, h('p', { style: 'font-size:17px;color:var(--ink)' }, h('b', null, 'All cards in this set are mastered.')), h('p', null, 'Reset to study them again.'),
      h('button', { class: 'btn primary', onclick: () => { pool().forEach(c => delete S.mastered[c.key]); save(); FC.deck = null; vCards(); } }, 'Reset this set')));
    return swap(nodes);
  }
  const c = FC.deck[0];
  const card = h('div', { class: 'flash', tabindex: 0, role: 'button', 'aria-label': 'Flip card' },
    h('div', { class: 'inner' },
      h('div', { class: 'face front' }, h('span', { class: 'eyebrow' }, 'Ch ' + c.lesson.ch + ' · ' + c.lesson.title), badge(c.p), h('div', { class: 'content', html: c.f }), h('span', { class: 'hint' }, 'Tap to flip')),
      h('div', { class: 'face back' }, h('span', { class: 'eyebrow' }, 'Answer'), h('div', { class: 'content', html: c.b }))));
  const flip = () => card.classList.toggle('flipped');
  card.addEventListener('click', flip); card.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
  nodes.push(card, h('div', { class: 'row', style: 'justify-content:center' },
    h('button', { class: 'btn', onclick: () => { FC.deck.push(FC.deck.shift()); vCards(); } }, 'Still learning'),
    h('button', { class: 'btn good', onclick: () => { S.mastered[c.key] = 1; save(); FC.deck.shift(); vCards(); } }, 'Got it ✓')),
    h('p', { class: 'muted', style: 'text-align:center;font-size:13px' }, '"Still learning" sends the card to the back of the deck.'));
  swap(nodes);
}

/* Lab */
function vLab(tool) {
  if (tool && TOOL_IMPL[tool]) {
    const def = TOOLS.find(t => t.id === tool);
    setChrome('Lab', 'lab', '#lab');
    const el = h('div', { class: 'tool', 'data-tool': tool });
    swap([h('div', { class: 'eyebrow' }, 'Chapter ' + def.ch + ' tool'), h('p', { class: 'muted', style: 'margin:4px 0 0' }, def.desc), el]);
    mountTool(el); return;
  }
  setChrome('Lab', 'lab', null);
  swap([h('div', { class: 'eyebrow' }, 'Interactive tools'), h('h2', { class: 'display' }, 'The Lab'), h('p', null, 'Change the numbers and watch the probabilities respond. Each tool also appears inside its lessons.'),
    h('div', { class: 'toollist' }, TOOLS.map(t => h('a', { href: '#lab-' + t.id, style: '--chc:' + chColor(t.ch) }, h('span', { class: 'ico' }, String(t.ch)), h('span', null, h('b', null, t.name), h('small', null, t.desc)))))]);
}

/* Progress */
function vProgress() {
  setChrome('Progress', 'progress', null);
  const done = LESSONS.filter(l => S.done[l.id]).length;
  const confirmBox = h('div', { class: 'card', hidden: true, style: 'margin-top:10px' }, h('p', { style: 'margin-top:0' }, 'Erase all completed lessons, quiz scores, and mastered cards on this device? Your number-problem results are kept.'),
    h('div', { class: 'row' }, h('button', { class: 'btn', style: 'border-color:var(--bad);color:var(--bad)', onclick: () => { S = { done: {}, quiz: {}, mastered: {}, last: null, answered: 0, correct: 0 }; save(); FC.deck = null; vProgress(); } }, 'Erase progress'), h('button', { class: 'btn', onclick: () => confirmBox.hidden = true }, 'Cancel')));
  const nodes = [h('div', { class: 'eyebrow' }, 'Your progress'), h('h2', { class: 'display' }, Math.round(100 * done / LESSONS.length) + '% complete'),
    h('div', { class: 'meter', style: 'height:10px;margin:8px 0 6px' }, h('i', { style: 'width:' + (100 * done / LESSONS.length) + '%' })),
    h('p', { class: 'muted' }, done + ' of ' + LESSONS.length + ' lessons · ' + Object.keys(S.mastered).length + ' cards mastered · ' + (S.answered ? Math.round(100 * S.correct / S.answered) + '% of ' + S.answered + ' answers correct' : 'no answers yet'))];
  CH.forEach(c => {
    const ls = lessonsIn(c.n);
    nodes.push(h('h3', null, 'Chapter ' + c.n + ': ' + c.title));
    nodes.push(h('div', { class: 'card', style: 'padding:6px 14px;--chc:' + chColor(c.n) }, ls.map(l => h('a', { href: '#l-' + l.id, style: 'display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);text-decoration:none;color:inherit' },
      h('span', { class: 'ldot' + (S.done[l.id] ? ' done' : '') }), h('span', { style: 'flex:1;min-width:0' }, l.title),
      h('span', { class: 'mono', style: 'font-size:13px;color:var(--muted)' }, S.quiz[l.id] != null ? 'quiz ' + Math.round(S.quiz[l.id] * 100) + '%' : 'quiz —')))));
  });
  nodes.push(h('h3', null, 'Number problems'), h('p', { class: 'muted' }, bankScore()),
    h('p', { class: 'muted', style: 'font-size:13px;margin-top:18px' }, 'Progress is saved in this browser on this device.'),
    h('button', { class: 'btn sm', onclick: () => { confirmBox.hidden = false; } }, 'Reset progress…'), confirmBox,
    h('h3', null, 'Privacy'), h('p', { class: 'muted' }, 'Lock the app on this device. It will ask for the password next time. Your progress stays.'), h('button', { class: 'btn sm', onclick: DATA.lock }, 'Lock now'));
  swap(nodes);
}

/* Router */
function route() {
  const hsh = (location.hash || '#learn').slice(1);
  if (hsh.startsWith('l-')) {
    const parts = hsh.slice(2).split('-'); return vLesson(parts[0], parts[1]);
  }
  if (hsh === 'notes') return vNotes();
  if (hsh === 'lectures') return vLectures();
  if (hsh.startsWith('n-')) { const p = hsh.split('-'); return vHandout(+p[1], p[2] && +p[2].slice(1)); }
  if (hsh === 'bank') return vBank();
  if (hsh === 'practice') return vPractice();
  if (hsh === 'flashcards') { FC.deck = null; return vCards(); }
  if (hsh === 'lab') return vLab();
  if (hsh.startsWith('lab-')) return vLab(hsh.slice(4));
  if (hsh === 'progress') return vProgress();
  return vHome();
}
window.addEventListener('hashchange', route);
route();
};

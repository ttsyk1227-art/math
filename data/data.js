'use strict';

/* データの分析（数学Ⅰ）の計算・図・問題パターン。アプリ（index.html）とプリント（print.html）で共用する */

/* ---------- 計算 ---------- */
const sum = (a) => a.reduce((s, x) => s + x, 0);
const mean = (a) => sum(a) / a.length;
const sorted = (a) => [...a].sort((x, y) => x - y);
function median(a) {
  const s = sorted(a), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}
// 四分位数：教科書と同じく、個数が奇数のときは中央値を除いた前半・後半の中央値
function quartiles(a) {
  const s = sorted(a), n = s.length, half = Math.floor(n / 2);
  const lower = s.slice(0, half), upper = s.slice(n - half);
  return { s, n, min: s[0], max: s[n - 1], q1: half ? median(lower) : s[0], q2: median(s), q3: half ? median(upper) : s[0], lower, upper };
}
const variance = (a) => { const m = mean(a); return mean(a.map((x) => (x - m) ** 2)); };
const sd = (a) => Math.sqrt(variance(a));
function modes(a) {
  const c = new Map();
  for (const x of a) c.set(x, (c.get(x) || 0) + 1);
  const max = Math.max(...c.values());
  return max === 1 ? [] : [...c.keys()].filter((k) => c.get(k) === max).sort((x, y) => x - y);
}
function outlierInfo(a) {
  const q = quartiles(a), iqr = q.q3 - q.q1;
  const lo = q.q1 - 1.5 * iqr, hi = q.q3 + 1.5 * iqr;
  return { lo, hi, out: q.s.filter((x) => x < lo || x > hi), inner: q.s.filter((x) => x >= lo && x <= hi) };
}
const cov = (x, y) => { const mx = mean(x), my = mean(y); return mean(x.map((v, i) => (v - mx) * (y[i] - my))); };
const corr = (x, y) => cov(x, y) / (sd(x) * sd(y));
function corrWords(r) {
  const a = Math.abs(r), sign = r > 0 ? '正' : '負';
  if (a >= 0.7) return `強い${sign}の相関`;
  if (a >= 0.4) return `${sign}の相関（中くらい）`;
  if (a >= 0.2) return `弱い${sign}の相関`;
  return 'ほとんど相関がない';
}

/* ---------- 表記 ---------- */
const MINUS = '−';
// 小数第 d 位までで丸め、余分な 0 は書かない
function fmt(x, d = 3) {
  if (!Number.isFinite(x)) return '—';
  let v = Math.round(x * 10 ** d) / 10 ** d;
  if (Object.is(v, -0)) v = 0;
  return (v < 0 ? MINUS : '') + String(Math.abs(v));
}
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const SIGN = '<svg class="rt-sign" viewBox="0 0 10 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0.5 15 L3 13.3 L6.2 23.5 L10 0.6"/></svg>';
const root = (m) => `<span class="rt">${SIGN}<span class="rt-in">${m}</span></span>`;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
// 正の整数 m の平方根を k√m' の形で書く
function sqrtHtml(m) {
  let k = 1, r = m;
  for (let i = 2; i * i <= r; i++) while (r % (i * i) === 0) { r /= i * i; k *= i; }
  return r === 1 ? String(k) : `<span class="nw">${k === 1 ? '' : k}${root(r)}</span>`;
}
const list = (a) => a.map((x) => fmt(x)).join(', ');

/* ---------- 乱数 ---------- */
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/* ---------- 図（SVG）：色はページの CSS（.ch-*）で決める ---------- */
// 目盛りのきりのよい間隔
function niceStep(range, target = 6) {
  const raw = range / target, p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) || 10 * p;
}
function axisRange(min, max) {
  if (min === max) { min -= 1; max += 1; }
  const step = niceStep(max - min);
  return { lo: Math.floor(min / step) * step, hi: Math.ceil(max / step) * step, step };
}
function xAxis(X, lo, hi, step, y, W) {
  let g = `<line x1="${X(lo)}" y1="${y}" x2="${X(hi)}" y2="${y}" class="ch-axis"/>`;
  for (let v = lo; v <= hi + 1e-9; v += step) {
    const t = Math.round(v * 1e6) / 1e6;
    g += `<line x1="${X(t)}" y1="${y}" x2="${X(t)}" y2="${y + 4}" class="ch-axis"/><text x="${X(t)}" y="${y + 16}" text-anchor="middle" class="ch-tick">${fmt(t)}</text>`;
  }
  return g;
}

// 箱ひげ図（何本でも縦に並べる）。groups = [{ name, data }]、range を渡すと軸をそろえる
function boxPlotSVG(groups, { range, W = 460, rowH = 46, showMean = true, showOut = true, labelW } = {}) {
  const all = groups.flatMap((g) => g.data);
  const { lo, hi, step } = range || axisRange(Math.min(...all), Math.max(...all));
  const L = labelW ?? (groups.some((g) => g.name) ? 70 : 16), R = W - 16;
  const X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
  const H = groups.length * rowH + 30;
  let g = '';
  groups.forEach((gr, i) => {
    const q = quartiles(gr.data), o = outlierInfo(gr.data);
    const wl = showOut ? Math.min(...o.inner) : q.min, wh = showOut ? Math.max(...o.inner) : q.max;
    const cy = 10 + i * rowH + rowH / 2, h = rowH * 0.5;
    if (gr.name) g += `<text x="${L - 8}" y="${cy + 4}" text-anchor="end" class="ch-label">${gr.name}</text>`;
    g += `<line x1="${X(wl)}" y1="${cy}" x2="${X(q.q1)}" y2="${cy}" class="ch-whisk"/><line x1="${X(q.q3)}" y1="${cy}" x2="${X(wh)}" y2="${cy}" class="ch-whisk"/>`;
    g += `<line x1="${X(wl)}" y1="${cy - h / 3}" x2="${X(wl)}" y2="${cy + h / 3}" class="ch-whisk"/><line x1="${X(wh)}" y1="${cy - h / 3}" x2="${X(wh)}" y2="${cy + h / 3}" class="ch-whisk"/>`;
    g += `<rect x="${X(q.q1)}" y="${cy - h / 2}" width="${Math.max(1, X(q.q3) - X(q.q1))}" height="${h}" class="ch-box"/>`;
    g += `<line x1="${X(q.q2)}" y1="${cy - h / 2}" x2="${X(q.q2)}" y2="${cy + h / 2}" class="ch-med"/>`;
    if (showMean) g += `<path d="M ${X(mean(gr.data))} ${cy - 4} l 5 8 l -10 0 Z" class="ch-mean"/>`;
    if (showOut) for (const v of o.out) g += `<circle cx="${X(v)}" cy="${cy}" r="4" class="ch-out"/>`;
  });
  g += xAxis(X, lo, hi, step, H - 22, W);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="箱ひげ図">${g}</svg>`;
}

// ドットプロット（同じ値は上に積む）
function dotPlotSVG(data, { range, W = 460, marks = {} } = {}) {
  const { lo, hi, step } = range || axisRange(Math.min(...data), Math.max(...data));
  const L = 16, R = W - 16, X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
  const c = new Map();
  for (const v of data) c.set(v, (c.get(v) || 0) + 1);
  const maxC = Math.max(...c.values()), r = 5, H = Math.max(70, maxC * 2 * r + 46);
  const base = H - 30;
  let g = '';
  for (const [v, k] of c) for (let j = 0; j < k; j++) g += `<circle cx="${X(v)}" cy="${base - r - j * 2 * r}" r="${r - 0.6}" class="ch-dot"/>`;
  for (const [name, v] of Object.entries(marks)) {
    g += `<line x1="${X(v)}" y1="8" x2="${X(v)}" y2="${base}" class="ch-mark ch-${name}"/>`;
  }
  g += xAxis(X, lo, hi, step, base, W);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="ドットプロット">${g}</svg>`;
}

// 度数分布（start から width ごとの「以上〜未満」の階級）
function freqTable(data, width, start) {
  const s = sorted(data);
  const st = start ?? Math.floor(s[0] / width) * width;
  const rows = [];
  for (let a = st; a <= s[s.length - 1]; a += width) {
    const b = a + width, f = s.filter((x) => x >= a && x < b).length;
    rows.push({ a, b, mid: (a + b) / 2, f });
  }
  let cum = 0;
  for (const r of rows) { cum += r.f; r.cum = cum; r.rel = r.f / s.length; }
  return rows;
}
function histogramSVG(rows, { W = 460, H = 200, range } = {}) {
  const lo = range ? range.lo : rows[0].a, hi = range ? range.hi : rows[rows.length - 1].b;
  const L = 34, R = W - 16, T = 12, B = H - 26;
  const X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
  const maxF = Math.max(1, ...rows.map((r) => r.f)), yStep = niceStep(maxF, 4) < 1 ? 1 : niceStep(maxF, 4);
  const top = Math.ceil(maxF / yStep) * yStep, Y = (f) => B - (f / top) * (B - T);
  let g = '';
  for (let f = 0; f <= top + 1e-9; f += yStep) g += `<line x1="${L}" y1="${Y(f)}" x2="${R}" y2="${Y(f)}" class="ch-grid"/><text x="${L - 6}" y="${Y(f) + 4}" text-anchor="end" class="ch-tick">${fmt(f)}</text>`;
  for (const r of rows) g += `<rect x="${X(r.a)}" y="${Y(r.f)}" width="${X(r.b) - X(r.a)}" height="${B - Y(r.f)}" class="ch-bar"/>`;
  if (range && range.step) g += xAxis(X, lo, hi, range.step, B, W);
  else {
    const edges = [...new Set([...rows.map((r) => r.a), rows[rows.length - 1].b])];
    const every = Math.ceil(edges.length / 10);
    g += `<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" class="ch-axis"/>`;
    edges.forEach((e, i) => { if (i % every === 0 || i === edges.length - 1) g += `<text x="${X(e)}" y="${B + 16}" text-anchor="middle" class="ch-tick">${fmt(e)}</text>`; });
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="ヒストグラム">${g}</svg>`;
}

// 散布図（平均の線つき）
function scatterSVG(x, y, { W = 460, H = 300, means = true, xName = 'x', yName = 'y' } = {}) {
  const rx = axisRange(Math.min(...x), Math.max(...x)), ry = axisRange(Math.min(...y), Math.max(...y));
  const L = 40, R = W - 14, T = 12, B = H - 34;
  const X = (v) => L + ((v - rx.lo) / (rx.hi - rx.lo)) * (R - L), Y = (v) => B - ((v - ry.lo) / (ry.hi - ry.lo)) * (B - T);
  let g = '';
  for (let v = ry.lo; v <= ry.hi + 1e-9; v += ry.step) g += `<line x1="${L}" y1="${Y(v)}" x2="${R}" y2="${Y(v)}" class="ch-grid"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="ch-tick">${fmt(v)}</text>`;
  for (let v = rx.lo; v <= rx.hi + 1e-9; v += rx.step) g += `<line x1="${X(v)}" y1="${T}" x2="${X(v)}" y2="${B}" class="ch-grid"/><text x="${X(v)}" y="${B + 16}" text-anchor="middle" class="ch-tick">${fmt(v)}</text>`;
  if (means) g += `<line x1="${X(mean(x))}" y1="${T}" x2="${X(mean(x))}" y2="${B}" class="ch-meanline"/><line x1="${L}" y1="${Y(mean(y))}" x2="${R}" y2="${Y(mean(y))}" class="ch-meanline"/>`;
  x.forEach((v, i) => { g += `<circle cx="${X(v)}" cy="${Y(y[i])}" r="4.5" class="ch-dot"/>`; });
  g += `<text x="${R}" y="${B + 30}" text-anchor="end" class="ch-label">${xName}</text><text x="${L - 30}" y="${T + 4}" class="ch-label">${yName}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="散布図">${g}</svg>`;
}

// 形のちがうデータを作る（ヒストグラムと箱ひげ図の対応、相関係数あてに使う）
const SHAPES = {
  sym: { name: '山が真ん中（左右対称）', make: (n) => Array.from({ length: n }, () => Math.round(50 + 12 * gauss())) },
  right: { name: '右にすそが長い', make: (n) => Array.from({ length: n }, () => Math.round(25 + 14 * Math.abs(gauss()) + 10 * Math.random() ** 2 * 2)) },
  left: { name: '左にすそが長い', make: (n) => Array.from({ length: n }, () => Math.round(75 - 14 * Math.abs(gauss()) - 10 * Math.random() ** 2 * 2)) },
  flat: { name: '平ら（一様）', make: (n) => Array.from({ length: n }, () => ri(20, 80)) },
  two: { name: '山が2つ', make: (n) => Array.from({ length: n }, (_, i) => Math.round((i % 2 ? 32 : 68) + 6 * gauss())) },
};
function clampData(a, lo = 0, hi = 100) { return a.map((v) => Math.max(lo, Math.min(hi, v))); }
// 相関係数がおよそ r になる散布図のデータ
function correlated(n, r) {
  const xs = [], ys = [];
  for (let i = 0; i < n; i++) { const a = gauss(), b = gauss(); xs.push(Math.round(50 + 15 * a)); ys.push(Math.round(50 + 15 * (r * a + Math.sqrt(1 - r * r) * b))); }
  return { x: xs, y: ys };
}

/* ---------- 分野 ---------- */
const TOPICS = {
  rep: { name: '代表値・度数分布', desc: '平均値・中央値・最頻値、度数分布表' },
  box: { name: '四分位数・箱ひげ図', desc: '四分位数・四分位範囲・外れ値・箱ひげ図' },
  vari: { name: '分散・標準偏差', desc: '分散・標準偏差・変量の変換' },
  cor: { name: '相関', desc: '散布図・共分散・相関係数' },
  test: { name: '仮説検定', desc: '基準となる確率と判断' },
};

// 答えの形：{ kind:'num', v, html } / { kind:'choice', options, correct, html }
const numAns = (v, html) => ({ kind: 'num', v, html: html ?? fmt(v) });
function choiceAns(correct, wrongs) {
  const options = shuffle([correct, ...wrongs]);
  return { kind: 'choice', options, correct: options.indexOf(correct), html: correct };
}
// 小数で割り切れる個数（平均などが有限小数になる）
const NICE_N = [4, 5, 8, 10];
// 2項分布：n 回中 k 回以上の確率
function binomTail(n, k, p = 0.5) {
  let s = 0;
  for (let i = k; i <= n; i++) { let c = 1; for (let j = 0; j < i; j++) c = (c * (n - j)) / (j + 1); s += c * p ** i * (1 - p) ** (n - i); }
  return s;
}

/* ---------- ドリルの問題パターン ---------- */
const GENS = [
  /* ===== 代表値・度数分布 ===== */
  { id: 'D1', t: 'rep', level: 1, title: '平均値', make() {
    const n = pick(NICE_N), a = Array.from({ length: n }, () => ri(3, 20) * 5);
    return {
      q: `次のデータの平均値を求めよ。<br><b>${list(a)}</b>`,
      ans: numAns(mean(a)),
      hint: 'すべての値を足して、データの個数で割ろう。',
      why: '平均値 = データの合計 ÷ 個数',
      steps: [`合計 = ${a.join(' + ')} = ${sum(a)}`, `平均値 = ${frac(sum(a), n)} = ${fmt(mean(a))}`],
    };
  } },
  { id: 'D2', t: 'rep', level: 1, title: '中央値', make() {
    const n = ri(6, 11), a = Array.from({ length: n }, () => ri(10, 99));
    const s = sorted(a), m = median(a);
    return {
      q: `次のデータの中央値を求めよ。<br><b>${list(a)}</b>`,
      ans: numAns(m),
      hint: 'まず小さい順に並べかえよう。個数が偶数なら、真ん中の2つの平均。',
      why: '中央値 → 小さい順に並べた真ん中の値（偶数個なら真ん中2つの平均）',
      steps: [`小さい順に並べると ${list(s)}（${n}個）`, n % 2 ? `${(n + 1) / 2}番目の値なので 中央値 = ${fmt(m)}` : `${n / 2}番目と${n / 2 + 1}番目の平均なので 中央値 = ${frac(`${s[n / 2 - 1]} + ${s[n / 2]}`, 2)} = ${fmt(m)}`],
    };
  } },
  { id: 'D3', t: 'rep', level: 1, title: '最頻値', make() {
    let a;
    do { const base = Array.from({ length: ri(5, 7) }, () => ri(1, 10)); const m = pick(base); a = shuffle([...base, m, m]); } while (modes(a).length !== 1);
    const m = modes(a)[0];
    return {
      q: `次のデータの最頻値を求めよ。<br><b>${list(a)}</b>`,
      ans: numAns(m),
      hint: 'いちばん多く出てくる値を探そう。',
      why: '最頻値（モード）→ 最も多く現れる値',
      steps: [`${m} が ${a.filter((x) => x === m).length} 回で最も多い`, `最頻値 = ${m}`],
    };
  } },
  { id: 'D4', t: 'rep', level: 2, title: '度数分布表から平均値', make() {
    const w = pick([10, 20]), start = pick([0, 20, 40]), k = 4;
    // 度数の合計を 2 と 5 だけでできた数にして、平均値が割り切れるようにする
    let f; do { f = Array.from({ length: k }, () => ri(1, 8)); } while (![5, 8, 10, 16, 20, 25].includes(sum(f)));
    const n = sum(f), mids = f.map((_, i) => start + w * i + w / 2);
    const tot = sum(mids.map((m, i) => m * f[i]));
    const rows = f.map((x, i) => `<tr><td>${start + w * i} 以上 ${start + w * (i + 1)} 未満</td><td>${mids[i]}</td><td>${x}</td></tr>`).join('');
    return {
      q: `次の度数分布表から、平均値を求めよ。（階級値を使う）<div class="table-wrap"><table class="mini"><tr><th>階級</th><th>階級値</th><th>度数</th></tr>${rows}<tr><th>合計</th><td></td><td>${n}</td></tr></table></div>`,
      ans: numAns(tot / n),
      hint: '各階級の値をすべて階級値とみなして、（階級値 × 度数）の合計を度数の合計で割ろう。',
      why: '度数分布表の平均値 → (階級値 × 度数) の合計 ÷ 度数の合計',
      steps: [`(階級値 × 度数) の合計 = ${mids.map((m, i) => `${m}×${f[i]}`).join(' + ')} = ${tot}`, `平均値 = ${frac(tot, n)} = ${fmt(tot / n)}`],
    };
  } },

  /* ===== 四分位数・箱ひげ図 ===== */
  { id: 'B1', t: 'box', level: 1, title: '四分位数', make() {
    const n = ri(7, 12), a = Array.from({ length: n }, () => ri(10, 60));
    const q = quartiles(a), ask = pick(['q1', 'q3']);
    const name = ask === 'q1' ? '第1四分位数 Q₁' : '第3四分位数 Q₃';
    return {
      q: `次のデータの${name}を求めよ。<br><b>${list(a)}</b>`,
      ans: numAns(q[ask]),
      hint: n % 2 ? '個数が奇数なので、中央値を除いて前半・後半に分け、それぞれの中央値を求めよう。' : '前半・後半に半分ずつ分けて、それぞれの中央値を求めよう。',
      why: '四分位数 → 小さい順に並べ、前半（Q₁）・後半（Q₃）の中央値',
      steps: [`小さい順に並べると ${list(q.s)}（${n}個）`, `中央値 Q₂ = ${fmt(q.q2)}${n % 2 ? '（Q₁・Q₃ を求めるときは、この値を除く）' : ''}`,
        ask === 'q1' ? `前半 ${list(q.lower)} の中央値なので Q₁ = ${fmt(q.q1)}` : `後半 ${list(q.upper)} の中央値なので Q₃ = ${fmt(q.q3)}`],
    };
  } },
  { id: 'B2', t: 'box', level: 1, title: '範囲と四分位範囲', make() {
    const n = ri(8, 12), a = Array.from({ length: n }, () => ri(20, 90));
    const q = quartiles(a), ask = pick(['range', 'iqr']);
    return {
      q: `次のデータの${ask === 'range' ? '範囲' : '四分位範囲'}を求めよ。<br><b>${list(a)}</b>`,
      ans: numAns(ask === 'range' ? q.max - q.min : q.q3 - q.q1),
      hint: ask === 'range' ? '範囲 = 最大値 − 最小値' : '四分位範囲 = Q₃ − Q₁',
      why: ask === 'range' ? '範囲 → 最大値 − 最小値' : '四分位範囲 → Q₃ − Q₁（真ん中の約50%のちらばり）',
      steps: ask === 'range' ? [`最大値 ${q.max}、最小値 ${q.min}`, `範囲 = ${q.max} − ${q.min} = ${q.max - q.min}`]
        : [`小さい順に ${list(q.s)}`, `Q₁ = ${fmt(q.q1)}、Q₃ = ${fmt(q.q3)}`, `四分位範囲 = ${fmt(q.q3)} − ${fmt(q.q1)} = ${fmt(q.q3 - q.q1)}`],
    };
  } },
  { id: 'B3', t: 'box', level: 2, title: '外れ値', make() {
    let a, o;
    do { a = [...Array.from({ length: ri(8, 10) }, () => ri(20, 40)), ri(70, 95)]; o = outlierInfo(a); } while (o.out.length !== 1);
    a = shuffle(a);
    const q = quartiles(a), iqr = q.q3 - q.q1;
    return {
      q: `次のデータには外れ値が1つある。その値を求めよ。（Q₁ − 1.5×(Q₃ − Q₁) より小さいか、Q₃ + 1.5×(Q₃ − Q₁) より大きい値を外れ値とする）<br><b>${list(a)}</b>`,
      ans: numAns(o.out[0]),
      hint: 'Q₁ と Q₃ を求めてから、外れ値の基準（上と下の境目）を計算しよう。',
      why: '外れ値 → Q₁ − 1.5×IQR より小さい、または Q₃ + 1.5×IQR より大きい値',
      steps: [`小さい順に ${list(q.s)}`, `Q₁ = ${fmt(q.q1)}、Q₃ = ${fmt(q.q3)}、四分位範囲 = ${fmt(iqr)}`,
        `下の基準 ${fmt(q.q1)} − 1.5 × ${fmt(iqr)} = ${fmt(o.lo)}、上の基準 ${fmt(q.q3)} + 1.5 × ${fmt(iqr)} = ${fmt(o.hi)}`, `この範囲の外にある ${o.out[0]} が外れ値`],
    };
  } },
  { id: 'B4', t: 'box', level: 1, title: '箱ひげ図の読み取り', make() {
    const v = sorted([ri(1, 4), ri(5, 9), ri(10, 13), ri(14, 17), ri(18, 20)]).map((x) => x * 5);
    // 5つの値がちょうど図の通りになるデータ（最小・Q1・Q2・Q3・最大）
    const data = [v[0], v[1], v[1], v[2], v[3], v[3], v[4]];
    const ask = pick([['中央値', v[2]], ['第1四分位数', v[1]], ['第3四分位数', v[3]], ['四分位範囲', v[3] - v[1]], ['範囲', v[4] - v[0]]]);
    return {
      q: `次の箱ひげ図から、${ask[0]}を読み取れ。（目盛りは 5 ごと）`,
      fig: boxPlotSVG([{ data }], { range: { lo: 0, hi: 100, step: 10 }, showMean: false, showOut: false, W: 420, rowH: 50 }),
      ans: numAns(ask[1]),
      hint: '箱の左端が Q₁、箱の中の線が中央値、箱の右端が Q₃、ひげの両端が最小値と最大値。',
      why: '箱ひげ図 → 左から 最小値・Q₁・中央値・Q₃・最大値',
      steps: [`最小値 ${v[0]}、Q₁ = ${v[1]}、中央値 ${v[2]}、Q₃ = ${v[3]}、最大値 ${v[4]}`, `${ask[0]} = ${ask[1]}`],
    };
  } },
  { id: 'B5', t: 'box', level: 2, title: 'ヒストグラムと箱ひげ図', make() {
    const keys = shuffle(['sym', 'right', 'left', 'two']);
    const datas = Object.fromEntries(keys.map((k) => [k, clampData(SHAPES[k].make(60), 5, 95)]));
    const target = keys[0];
    const range = { lo: 0, hi: 100, step: 20 };
    const opt = (k) => boxPlotSVG([{ data: datas[k] }], { range, showMean: false, showOut: false, W: 300, rowH: 34 });
    const correct = opt(target);
    return {
      q: '次のヒストグラムに対応する箱ひげ図を選べ。',
      fig: histogramSVG(freqTable(datas[target], 10, 0), { W: 420, H: 160, range: { lo: 0, hi: 100 } }),
      ans: choiceAns(correct, keys.slice(1, 4).map(opt)),
      hint: 'データが多く集まっている所では、箱やひげが短くなる。すその長い側は、ひげが長くなる。',
      why: 'ヒストグラムの山の位置・すその長さ → 箱の位置・ひげの長さ',
      steps: [`このヒストグラムは「${SHAPES[target].name}」の形`, '中央値（箱の中の線）が山の近くにあり、すその長い側のひげが長いものを選ぶ'],
    };
  } },

  /* ===== 分散・標準偏差 ===== */
  { id: 'V1', t: 'vari', level: 1, title: '分散', make() {
    const n = pick([4, 5]), m = ri(5, 15);
    let dev; do { dev = Array.from({ length: n - 1 }, () => ri(-5, 5)); } while (Math.abs(sum(dev)) > 6);
    dev.push(-sum(dev));
    const a = shuffle(dev.map((d) => m + d));
    return {
      q: `次のデータの分散を求めよ。<br><b>${list(a)}</b>`,
      ans: numAns(variance(a)),
      hint: 'まず平均値を求め、各値の偏差（値 − 平均値）の2乗の平均を計算しよう。',
      why: '分散 → 偏差（値 − 平均値）の2乗の平均',
      steps: [`平均値 = ${frac(sum(a), n)} = ${m}`, `偏差 ${a.map((x) => fmt(x - m)).join(', ')}`, `偏差の2乗 ${a.map((x) => (x - m) ** 2).join(', ')}`,
        `分散 = ${frac(sum(a.map((x) => (x - m) ** 2)), n)} = ${fmt(variance(a))}`],
    };
  } },
  { id: 'V2', t: 'vari', level: 1, title: '標準偏差', make() {
    // 分散が整数になる偏差の組（標準偏差は √ を含むこともある）
    const dev = pick([[-2, -1, 0, 1, 2], [-3, -1, 1, 3], [-4, 0, 0, 4], [-3, 0, 3], [-2, -2, 2, 2], [-6, -2, 2, 6], [-4, -2, 0, 2, 4]]);
    const m = ri(5, 20), k = pick([1, 2]);
    const a = shuffle(dev.map((d) => m + k * d)), v = variance(a);
    return {
      q: `次のデータの標準偏差を求めよ。<br><b>${list(a)}</b>`,
      ans: numAns(Math.sqrt(v), sqrtHtml(Math.round(v))),
      hint: '分散を求めてから、その正の平方根をとろう。',
      why: '標準偏差 → 分散の正の平方根（元のデータと同じ単位）',
      steps: [`平均値 = ${m}、偏差の2乗 ${a.map((x) => (x - m) ** 2).join(', ')}`, `分散 = ${frac(sum(a.map((x) => (x - m) ** 2)), a.length)} = ${fmt(v)}`, `標準偏差 = ${root(fmt(v))} = ${sqrtHtml(Math.round(v))}`],
    };
  } },
  { id: 'V3', t: 'vari', level: 2, title: '分散 =（2乗の平均）−（平均の2乗）', make() {
    const m = ri(3, 12), v = ri(2, 30), x2 = v + m * m;
    return {
      q: `変量 x の平均値が ${m}、x² の平均値が ${x2} のとき、x の分散を求めよ。`,
      ans: numAns(v),
      hint: '分散 = (x² の平均値) − (x の平均値)²',
      why: '平均値と2乗の平均値が分かっている → 分散 = (x²の平均) − (平均)²',
      steps: [`分散 = ${x2} − ${m}² = ${x2} − ${m * m} = ${v}`],
    };
  } },
  { id: 'V4', t: 'vari', level: 1, title: '変量の変換', make() {
    const mx = ri(10, 60), sx = ri(2, 12), a = pick([2, 3, -2, 5, 10, -1]), b = ri(-30, 30);
    const ask = pick(['mean', 'sd', 'var']);
    const yExpr = `y = ${a === 1 ? '' : a === -1 ? MINUS : fmt(a)}x ${b >= 0 ? '+' : MINUS} ${Math.abs(b)}`;
    const ans = ask === 'mean' ? a * mx + b : ask === 'sd' ? Math.abs(a) * sx : a * a * sx * sx;
    const name = { mean: '平均値', sd: '標準偏差', var: '分散' }[ask];
    return {
      q: `変量 x の平均値が ${mx}、標準偏差が ${sx} である。${yExpr} で変量 y を作るとき、y の${name}を求めよ。`,
      ans: numAns(ans),
      hint: '平均値は y と同じ式で変わる。標準偏差は |a| 倍、分散は a² 倍。b（足す数）は、ちらばりには関係しない。',
      why: '変量の変換 y = ax + b → 平均 a x̄ + b、標準偏差 |a| sₓ、分散 a² sₓ²',
      steps: [ask === 'mean' ? `平均値 = ${fmt(a)} × ${mx} ${b >= 0 ? '+' : MINUS} ${Math.abs(b)} = ${fmt(ans)}`
        : ask === 'sd' ? `標準偏差 = |${fmt(a)}| × ${sx} = ${ans}（b は関係しない）` : `分散 = (${fmt(a)})² × ${sx}² = ${a * a} × ${sx * sx} = ${ans}（b は関係しない）`],
    };
  } },

  /* ===== 相関 ===== */
  { id: 'C1', t: 'cor', level: 2, title: '共分散', make() {
    const n = 5;
    const dx = shuffle([-2, -1, 0, 1, 2].map((d) => d * pick([1, 2]))), noise = [ri(-2, 2), ri(-2, 2), ri(-2, 2), ri(-2, 2)];
    noise.push(-sum(noise));
    const s = pick([1, -1]);
    const dy = dx.map((d, i) => s * d + noise[i]);
    const mx = ri(5, 15), my = ri(5, 15);
    const x = dx.map((d) => mx + d), y = dy.map((d) => my + d);
    const c = cov(x, y);
    return {
      q: `次の2つの変量 x、y の共分散を求めよ。<div class="table-wrap"><table class="mini"><tr><th>x</th>${x.map((v) => `<td>${v}</td>`).join('')}</tr><tr><th>y</th>${y.map((v) => `<td>${v}</td>`).join('')}</tr></table></div>`,
      ans: numAns(c),
      hint: 'x、y それぞれの平均値を求め、(x の偏差) × (y の偏差) の平均を計算しよう。',
      why: '共分散 → (x の偏差) × (y の偏差) の平均',
      steps: [`x の平均値 ${mx}、y の平均値 ${my}`, `x の偏差 ${dx.map((d) => fmt(d)).join(', ')}、y の偏差 ${dy.map((d) => fmt(d)).join(', ')}`,
        `偏差の積 ${dx.map((d, i) => fmt(d * dy[i])).join(', ')}`, `共分散 = ${frac(fmt(sum(dx.map((d, i) => d * dy[i]))), n)} = ${fmt(c)}`],
    };
  } },
  { id: 'C2', t: 'cor', level: 1, title: '相関係数', make() {
    const sx = ri(2, 10), sy = ri(2, 10), r = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, -0.3, -0.5, -0.6, -0.8]);
    const sxy = Math.round(r * sx * sy * 100) / 100, rr = sxy / (sx * sy);
    return {
      q: `2つの変量 x、y の標準偏差がそれぞれ ${sx}、${sy}、共分散が ${fmt(sxy)} のとき、相関係数を求めよ。（小数第2位まで。割り切れないときは四捨五入）`,
      ans: numAns(Math.round(rr * 100) / 100),
      hint: '相関係数 r = 共分散 ÷ (x の標準偏差 × y の標準偏差)',
      why: '相関係数 → r = sₓᵧ ÷ (sₓ sᵧ)。−1 ≦ r ≦ 1',
      steps: [`r = ${frac(fmt(sxy), `${sx} × ${sy}`)} = ${frac(fmt(sxy), sx * sy)} ≈ ${fmt(rr, 2)}`, `r の値から、${corrWords(rr)}と考えられる`],
    };
  } },
  { id: 'C3', t: 'cor', level: 1, title: '散布図と相関係数', make() {
    const cand = [-0.9, -0.5, 0, 0.5, 0.9];
    const target = pick(cand);
    let d; do { d = correlated(40, target); } while (Math.abs(corr(d.x, d.y) - target) > 0.08);
    const label = (v) => `r ≈ ${fmt(v)}`;
    return {
      q: '次の散布図の相関係数に最も近いものを選べ。',
      fig: scatterSVG(d.x, d.y, { W: 360, H: 240, means: false }),
      ans: choiceAns(label(target), cand.filter((c) => c !== target).map(label)),
      hint: '右上がりなら正、右下がりなら負。点が直線に近いほど |r| は 1 に近い。',
      why: '散布図の形 → 相関の正負と強さ',
      steps: [`点の並びは${target > 0 ? '右上がり' : target < 0 ? '右下がり' : '傾きが見られない'}${Math.abs(target) > 0.7 ? 'で、直線に近い' : Math.abs(target) > 0.3 ? 'で、ややばらついている' : ''}`, `実際の相関係数は ${fmt(corr(d.x, d.y), 2)}`],
    };
  } },

  /* ===== 仮説検定 ===== */
  { id: 'T1', t: 'test', level: 2, title: '仮説検定の判断', make() {
    const n = pick([20, 30]), k = n === 20 ? ri(12, 17) : ri(18, 24);
    const p = binomTail(n, k);
    const reject = p <= 0.05;
    const A = '「コインは公正」という仮説は正しくないと判断する（表が出やすいと考えられる）';
    const B = '「コインは公正」という仮説が正しくないとは言えない（偶然の可能性がある）';
    const C = '「コインは公正」という仮説が正しいと証明できた';
    return {
      q: `あるコインを ${n} 回投げたら、表が ${k} 回出た。公正なコイン（表・裏が出る確率がどちらも 1/2）で、${n} 回中 ${k} 回以上表が出る確率は約 ${fmt(p * 100, 1)}% である。基準となる確率を 5% とするとき、正しい判断を選べ。`,
      ans: choiceAns(reject ? A : B, [reject ? B : A, C]),
      hint: '起こる確率が基準（5%）以下なら、仮説を正しくないと判断する。5%より大きければ、正しくないとは言えない。',
      why: '仮説検定 → 仮説のもとで、その結果以上のことが起こる確率と基準を比べる',
      steps: [`仮説「コインは公正」のもとで、${k} 回以上表が出る確率は約 ${fmt(p * 100, 1)}%`, reject ? '5% 以下なので、めったに起こらないことが起きたと考え、仮説は正しくないと判断する'
        : '5% より大きいので、偶然でも起こりうる。仮説が正しくないとは言えない（正しいと証明されたわけではない）'],
    };
  } },
];

/* ---------- まとめ（ガイドとプリントで共用） ---------- */
const WHICH = [
  ['データの「真ん中」を1つの値で表したい', '<b>平均値</b>（外れ値の影響を受けやすい）・<b>中央値</b>（受けにくい）・<b>最頻値</b>'],
  ['データの分布の形を見たい', '<b>度数分布表・ヒストグラム</b>（階級の幅で見え方が変わる）'],
  ['複数のグループのちらばりや位置をくらべたい', '<b>箱ひげ図</b>（5つの値：最小値・Q₁・中央値・Q₃・最大値）'],
  ['ちらばりの大きさを1つの値で表したい', '<b>範囲</b>・<b>四分位範囲</b>・<b>分散</b>・<b>標準偏差</b>'],
  ['極端にはなれた値があるか調べたい', '<b>外れ値</b>：Q₁ − 1.5×IQR より小、Q₃ + 1.5×IQR より大'],
  ['全部の値に同じ計算（y = ax + b）をした', '<b>変量の変換</b>：平均は a x̄ + b、標準偏差は |a| 倍、分散は a² 倍'],
  ['2つの量の関係を調べたい', '<b>散布図</b>・<b>共分散</b>・<b>相関係数</b>（−1 ≦ r ≦ 1）'],
  ['結果が偶然かどうか判断したい', '<b>仮説検定</b>：仮説のもとでの確率を、基準（5% など）とくらべる'],
];

const PITFALLS = [
  '四分位数は、個数が奇数のとき中央値を除いて前半・後半に分ける',
  '中央値や四分位数は、必ず小さい順に並べてから求める',
  '分散は「偏差の2乗の平均」。標準偏差は分散の正の平方根（単位が元のデータと同じ）',
  '変量を y = ax + b に変えても、b（足す数）は分散・標準偏差に関係しない',
  '箱ひげ図からは平均値は分からない（ヒストグラムの細かい形も分からない）',
  '相関があっても、因果関係（原因と結果）があるとは限らない',
  '仮説検定で「正しくないとは言えない」は「正しいと証明された」という意味ではない',
];

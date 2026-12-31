'use strict';

/* 数列（数学B）の表記・図・問題パターン。アプリ（index.html）とプリント（print.html）で共用する */

/* ---------- 表記 ---------- */
const MINUS = '−';
// 小数第 d 位までで丸め、余分な 0 は書かない
function fmt(x, d = 6) {
  if (!Number.isFinite(x)) return '—';
  let v = Math.round(x * 10 ** d) / 10 ** d;
  if (Object.is(v, -0)) v = 0;
  return (v < 0 ? MINUS : '') + String(Math.abs(v));
}
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
// 有理数を分数で書く（分母 12 まで）。負の数は − を前に
function rat(x) {
  if (Number.isInteger(x)) return fmt(x);
  for (let d = 2; d <= 12; d++) {
    const p = Math.round(x * d);
    if (Math.abs(p / d - x) < 1e-9) return (p < 0 ? MINUS : '') + frac(Math.abs(p), d);
  }
  return fmt(x);
}
// 負の数はかっこをつける（かけ算の中で使う）
const par = (x) => (x < 0 ? `(${fmt(x)})` : fmt(x));
const sub = (s) => `a<sub>${s}</sub>`;
const pw = (b, e) => `${b}<sup>${e}</sup>`;
const rpow = (r, e) => (r < 0 ? `(${fmt(r)})<sup>${e}</sup>` : `${fmt(r)}<sup>${e}</sup>`);
// Σ の記号（上に上端、下に k = 下端）
const sigma = (lo, hi, body) => `<span class="nw"><span class="sig"><small>${hi}</small><span class="s">Σ</span><small>k=${lo}</small></span>${body}</span>`;
// [係数, 項] の並びを「3n² − 2n + 1」のように書く。係数 1 は省き、数字やかっこで始まる項の前には · を入れる
function terms(parts) {
  let s = '';
  parts.filter(([c]) => Math.abs(c) > 1e-12).forEach(([c, m], i) => {
    const neg = c < 0, a = Math.abs(c);
    let body;
    if (!m) body = rat(a);
    else if (Math.abs(a - 1) < 1e-12) body = m;
    else body = rat(a) + (/^[0-9(]/.test(m) ? '·' : '') + m;
    s += i === 0 ? (neg ? MINUS : '') + body : (neg ? ' − ' : ' + ') + body;
  });
  return s || '0';
}
const lin = (a, b, v = 'n') => terms([[a, v], [b, '']]);
// 等比数列 a·r^(e) の形
const geo = (a, r, e) => terms([[a, rpow(r, e)]]);
const list = (a) => a.map((x) => rat(x)).join(', ');

/* ---------- 乱数 ---------- */
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const nz = (a, b) => { let v; do { v = ri(a, b); } while (v === 0); return v; };

/* ---------- 図：項の棒グラフ（色はページの CSS で決める） ---------- */
function termBars(vals, { W = 460, H = 220, mark = -1, line = null, labels = true, start = 1 } = {}) {
  const L = 40, R = W - 10, T = 14, B = H - 26;
  const finite = vals.filter(Number.isFinite);
  let lo = Math.min(0, ...finite, line ?? 0), hi = Math.max(0, ...finite, line ?? 0);
  if (hi - lo < 1e-9) hi = lo + 1;
  const pad = (hi - lo) * 0.08; lo -= lo < 0 ? pad : 0; hi += pad;
  const Y = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
  const n = vals.length, bw = (R - L) / n;
  let g = '';
  const raw = (hi - lo) / 5, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw);
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
    const t = Math.round(v * 1e6) / 1e6;
    g += `<line x1="${L}" y1="${Y(t)}" x2="${R}" y2="${Y(t)}" class="ch-grid"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end" class="ch-tick">${fmt(t)}</text>`;
  }
  vals.forEach((v, i) => {
    if (!Number.isFinite(v)) return;
    const x = L + i * bw + bw * 0.15, y0 = Y(0), y1 = Y(v);
    g += `<rect x="${x}" y="${Math.min(y0, y1)}" width="${bw * 0.7}" height="${Math.max(0.5, Math.abs(y1 - y0))}" class="ch-bar${i === mark ? ' hi' : ''}${v < 0 ? ' neg' : ''}"/>`;
    if (labels && n <= 12) g += `<text x="${x + bw * 0.35}" y="${v >= 0 ? y1 - 4 : y1 + 12}" text-anchor="middle" class="ch-val">${fmt(v, 2)}</text>`;
    g += `<text x="${x + bw * 0.35}" y="${B + 16}" text-anchor="middle" class="ch-tick">${i + start}</text>`;
  });
  g += `<line x1="${L}" y1="${Y(0)}" x2="${R}" y2="${Y(0)}" class="ch-axis"/>`;
  if (line !== null) g += `<line x1="${L}" y1="${Y(line)}" x2="${R}" y2="${Y(line)}" class="ch-line"/><text x="${R - 2}" y="${Y(line) - 5}" text-anchor="end" class="ch-label">α = ${fmt(line, 3)}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="項の値の棒グラフ">${g}</svg>`;
}

/* ---------- 分野 ---------- */
const TOPICS = {
  ap: { name: '等差・等比' },
  sig: { name: 'Σと和' },
  dif: { name: '階差数列' },
  rec: { name: '漸化式・帰納法' },
};

/* ---------- 答えの形 ---------- */
const numAns = (v, html) => ({ kind: 'num', v, html: html ?? rat(v) });
// n の式で答える問題：n = 1〜8 の値でくらべる
const exprAns = (f, html) => ({ kind: 'expr', f, html: `a<sub>n</sub> = ${html}` });
const sumAns = (f, html) => ({ kind: 'expr', f, html, sum: true });
function choiceAns(correct, wrongs) {
  const options = shuffle([correct, ...wrongs]);
  return { kind: 'choice', options, correct: options.indexOf(correct), html: correct };
}
const NCHECK = [1, 2, 3, 4, 5, 6, 7, 8];
const seqOf = (f, n = 6) => Array.from({ length: n }, (_, i) => f(i + 1));

/* ---------- 問題パターン ---------- */
const GENS = [
  /* ===== 等差数列・等比数列 ===== */
  { id: 'A1', t: 'ap', level: 1, title: '等差数列の一般項', make() {
    const a = ri(-9, 12), d = nz(-7, 7);
    const f = (n) => a + (n - 1) * d, h = lin(d, a - d);
    return {
      q: `初項 ${fmt(a)}、公差 ${fmt(d)} の等差数列 {a<sub>n</sub>} の一般項 a<sub>n</sub> を求めよ。`,
      ans: exprAns(f, h),
      hint: '等差数列の一般項は aₙ = a₁ + (n − 1)d。第 n 項までに公差を n − 1 回足す。',
      why: '等差数列 → aₙ = a₁ + (n − 1)d',
      steps: [`a<sub>n</sub> = ${fmt(a)} + (n − 1) × ${par(d)}`, `= ${h}`],
    };
  } },
  { id: 'A2', t: 'ap', level: 2, title: '2つの項から等差数列', make() {
    const d = nz(-6, 6), a1 = ri(-10, 20), p = ri(2, 5), q = p + ri(3, 8);
    const ap = a1 + (p - 1) * d, aq = a1 + (q - 1) * d;
    const f = (n) => a1 + (n - 1) * d, h = lin(d, a1 - d);
    return {
      q: `等差数列 {a<sub>n</sub>} で、${sub(p)} = ${fmt(ap)}、${sub(q)} = ${fmt(aq)} のとき、一般項 a<sub>n</sub> を求めよ。`,
      ans: exprAns(f, h),
      hint: '初項を a、公差を d として、2つの項を a と d の式で表し、連立方程式を解こう。',
      why: '等差数列の2つの項 → a + (p − 1)d、a + (q − 1)d の連立方程式',
      steps: [`初項 a、公差 d とすると a + ${p - 1 === 1 ? '' : p - 1}d = ${fmt(ap)}、a + ${q - 1}d = ${fmt(aq)}`,
        `引くと ${q - p}d = ${fmt(aq - ap)} より d = ${fmt(d)}、a = ${fmt(a1)}`, `a<sub>n</sub> = ${fmt(a1)} + (n − 1) × ${par(d)} = ${h}`],
    };
  } },
  { id: 'A3', t: 'ap', level: 1, title: '等差数列の和', make() {
    const a = ri(-5, 10), d = nz(-4, 5), n = ri(10, 30);
    const last = a + (n - 1) * d, S = (n * (a + last)) / 2;
    return {
      q: `初項 ${fmt(a)}、公差 ${fmt(d)} の等差数列の、初項から第 ${n} 項までの和を求めよ。`,
      ans: numAns(S),
      hint: '和は Sₙ = n/2 {2a + (n − 1)d}、または Sₙ = n(a₁ + aₙ)/2（項数 ×（初項 + 末項）÷ 2）。',
      why: '等差数列の和 → Sₙ = ½ n(初項 + 末項)',
      steps: [`末項 ${sub(n)} = ${fmt(a)} + ${n - 1} × ${par(d)} = ${fmt(last)}`, `S = ${frac(`${n} × (${fmt(a)} + ${par(last)})`, 2)} = ${fmt(S)}`],
    };
  } },
  { id: 'A4', t: 'ap', level: 2, title: '初めて負になる項', make() {
    const a = ri(30, 90), d = -ri(2, 7);
    const n = Math.floor(a / -d) + 2;
    return {
      q: `初項 ${a}、公差 ${fmt(d)} の等差数列で、初めて負の数になるのは第何項か。`,
      ans: numAns(n),
      hint: 'aₙ を n の式で表し、aₙ < 0 となる最小の自然数 n を求めよう。',
      why: '一般項を n の式にして、不等式 aₙ < 0 を解く',
      steps: [`a<sub>n</sub> = ${a} + (n − 1) × (${fmt(d)}) = ${lin(d, a - d)}`, `${lin(d, a - d)} &lt; 0 より n &gt; ${rat((a - d) / -d)}`,
        `最小の自然数は n = ${n}（${sub(n - 1)} = ${fmt(a + (n - 2) * d)}、${sub(n)} = ${fmt(a + (n - 1) * d)}）`],
    };
  } },
  { id: 'M1', t: 'ap', level: 1, title: '等差中項・等比中項', make() {
    if (Math.random() < 0.5) {
      const p = ri(-8, 10), x = p + nz(-9, 9), q = 2 * x - p;
      return {
        q: `3つの数 ${fmt(p)}、x、${fmt(q)} がこの順に等差数列になるとき、x の値を求めよ。`,
        ans: numAns(x),
        hint: 'a, b, c が等差数列 ⇔ 2b = a + c（b は a と c の平均）。',
        why: '等差中項 → 2b = a + c',
        steps: [`2x = ${fmt(p)} + ${par(q)} = ${fmt(p + q)}`, `x = ${fmt(x)}`],
      };
    }
    const a = ri(1, 5), r = ri(2, 4), x = a * r, q = a * r * r;
    return {
      q: `3つの数 ${a}、x、${q} がこの順に等比数列になるとき、x の値を求めよ。ただし x &gt; 0 とする。`,
      ans: numAns(x),
      hint: 'a, b, c が等比数列 ⇔ b² = ac。',
      why: '等比中項 → b² = ac',
      steps: [`x² = ${a} × ${q} = ${a * q}`, `x &gt; 0 より x = ${x}`],
    };
  } },
  { id: 'G1', t: 'ap', level: 1, title: '等比数列の一般項', make() {
    const a = pick([1, 2, 3, 4, 5, -2, -3]), r = pick([2, 3, -2, -3, 4]);
    const f = (n) => a * r ** (n - 1), h = geo(a, r, 'n−1');
    return {
      q: `初項 ${fmt(a)}、公比 ${fmt(r)} の等比数列 {a<sub>n</sub>} の一般項 a<sub>n</sub> を求めよ。`,
      ans: exprAns(f, h),
      hint: '等比数列の一般項は aₙ = a₁ rⁿ⁻¹。累乗は「^」で入力（例：3·2^(n−1) は 3*2^(n-1)）。',
      why: '等比数列 → aₙ = a₁ rⁿ⁻¹',
      steps: [`a<sub>n</sub> = ${fmt(a)} × ${rpow(r, 'n−1')}`, `= ${h}`],
    };
  } },
  { id: 'G2', t: 'ap', level: 2, title: '2つの項から等比数列', make() {
    const a = pick([1, 2, 3, -1, -2]), r = pick([2, 3, -2, -3]);
    const a2 = a * r, a5 = a * r ** 4;
    const f = (n) => a * r ** (n - 1), h = geo(a, r, 'n−1');
    return {
      q: `等比数列 {a<sub>n</sub>} で、${sub(2)} = ${fmt(a2)}、${sub(5)} = ${fmt(a5)} のとき、一般項 a<sub>n</sub> を求めよ。ただし公比は実数とする。`,
      ans: exprAns(f, h),
      hint: '初項 a、公比 r とすると a₂ = ar、a₅ = ar⁴。割ると r³ が求まる。',
      why: '等比数列の2つの項 → 割り算で公比を求める',
      steps: [`ar = ${fmt(a2)}、ar⁴ = ${fmt(a5)}`, `割ると r³ = ${fmt(r ** 3)} より r = ${fmt(r)}、a = ${fmt(a)}`, `a<sub>n</sub> = ${h}`],
    };
  } },
  { id: 'G3', t: 'ap', level: 1, title: '等比数列の和', make() {
    const a = ri(1, 5), r = pick([2, 3]), n = ri(4, 8);
    const S = (a * (r ** n - 1)) / (r - 1);
    return {
      q: `初項 ${a}、公比 ${r} の等比数列の、初項から第 ${n} 項までの和を求めよ。`,
      ans: numAns(S),
      hint: '等比数列の和は Sₙ = a(rⁿ − 1)/(r − 1)（r ≠ 1）。',
      why: '等比数列の和 → Sₙ = a(rⁿ − 1)/(r − 1)',
      steps: [`S = ${frac(`${a}(${pw(r, n)} − 1)`, `${r} − 1`)} = ${frac(`${a} × ${r ** n - 1}`, r - 1)} = ${S}`],
    };
  } },

  /* ===== Σ と和 ===== */
  { id: 'S1', t: 'sig', level: 1, title: 'Σ(ak + b)', make() {
    const a = pick([2, 3, 4, 5, 6]), b = nz(-5, 5);
    const f = (n) => (a * n * (n + 1)) / 2 + b * n, h = terms([[a / 2, 'n²'], [a / 2 + b, 'n']]);
    return {
      q: `${sigma(1, 'n', `(${lin(a, b, 'k')})`)} を計算せよ。`,
      ans: sumAns(f, h),
      hint: 'Σ を分けて a Σk + Σb。Σk = n(n + 1)/2、Σb = bn（定数も n 回足す）。',
      why: 'Σ(ak + b) = a Σk + bn',
      steps: [`= ${a}${sigma(1, 'n', 'k')} ${b < 0 ? '−' : '+'} ${sigma(1, 'n', Math.abs(b))}`, `= ${a} × ${frac('n(n + 1)', 2)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}n`, `= ${h}`],
    };
  } },
  { id: 'S2', t: 'sig', level: 1, title: 'Σの値（k², k³）', make() {
    const kind = pick(['k2', 'k3', 'odd']);
    if (kind === 'k2') {
      const m = ri(5, 15), v = (m * (m + 1) * (2 * m + 1)) / 6;
      return { q: `${sigma(1, m, 'k²')} の値を求めよ。`, ans: numAns(v), hint: 'Σk² = n(n + 1)(2n + 1)/6 に n = ' + m + ' を代入。', why: 'Σk² = n(n + 1)(2n + 1)/6',
        steps: [`= ${frac(`${m} × ${m + 1} × ${2 * m + 1}`, 6)} = ${v}`] };
    }
    if (kind === 'k3') {
      const m = ri(4, 10), v = ((m * (m + 1)) / 2) ** 2;
      return { q: `${sigma(1, m, 'k³')} の値を求めよ。`, ans: numAns(v), hint: 'Σk³ = {n(n + 1)/2}²。', why: 'Σk³ = {n(n + 1)/2}²',
        steps: [`= (${frac(`${m} × ${m + 1}`, 2)})² = ${(m * (m + 1)) / 2}² = ${v}`] };
    }
    const m = ri(8, 20);
    return { q: `${sigma(1, m, '(2k − 1)')} の値を求めよ。`, ans: numAns(m * m), hint: 'Σ(2k − 1) = 2Σk − Σ1 = n(n + 1) − n = n²。', why: 'Σ(2k − 1) = 2Σk − n = n²',
      steps: [`= 2 × ${frac(`${m} × ${m + 1}`, 2)} − ${m} = ${m * (m + 1)} − ${m} = ${m * m}`] };
  } },
  { id: 'S3', t: 'sig', level: 2, title: 'Σk(k + c)', make() {
    const c = nz(-3, 4), e = 1 + 3 * c;
    const f = (n) => (n * (n + 1) * (2 * n + e)) / 6;
    const h = e % 2 === 0 ? frac(`n(n + 1)(${lin(1, e / 2)})`, 3) : frac(`n(n + 1)(${lin(2, e)})`, 6);
    const body = `k(${lin(1, c, 'k')})`;
    return {
      q: `${sigma(1, 'n', body)} を計算せよ。`,
      ans: sumAns(f, h),
      hint: `展開すると k² ${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}k。Σk² と Σk の公式を使い、n(n + 1)/6 でくくると計算が楽。`,
      why: 'Σ(k の多項式) → Σk²、Σk の公式',
      steps: [`= ${sigma(1, 'n', 'k²')} ${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${sigma(1, 'n', 'k')}`,
        `= ${frac('n(n + 1)(2n + 1)', 6)} ${c < 0 ? '−' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${frac('n(n + 1)', 2)}`,
        `= ${frac('n(n + 1)', 6)}{(2n + 1) ${c < 0 ? '−' : '+'} ${3 * Math.abs(c)}} = ${h}`],
    };
  } },
  { id: 'S4', t: 'sig', level: 2, title: '分数の和（部分分数）', make() {
    if (Math.random() < 0.5) {
      return {
        q: `${sigma(1, 'n', frac(1, 'k(k + 1)'))} を計算せよ。`,
        ans: sumAns((n) => n / (n + 1), frac('n', 'n + 1')),
        hint: `${frac(1, 'k(k + 1)')} = ${frac(1, 'k')} − ${frac(1, 'k + 1')} と分けると、となりどうしが消し合う。`,
        why: '分数の和 → 部分分数に分けて消し合う',
        steps: [`${frac(1, 'k(k + 1)')} = ${frac(1, 'k')} − ${frac(1, 'k + 1')}`,
          `和 = (1 − ${frac(1, 2)}) + (${frac(1, 2)} − ${frac(1, 3)}) + … + (${frac(1, 'n')} − ${frac(1, 'n + 1')})`, `= 1 − ${frac(1, 'n + 1')} = ${frac('n', 'n + 1')}`],
      };
    }
    return {
      q: `${sigma(1, 'n', frac(1, '(2k − 1)(2k + 1)'))} を計算せよ。`,
      ans: sumAns((n) => n / (2 * n + 1), frac('n', '2n + 1')),
      hint: `${frac(1, '(2k − 1)(2k + 1)')} = ${frac(1, 2)}(${frac(1, '2k − 1')} − ${frac(1, '2k + 1')})。½ を忘れずに。`,
      why: '分数の和 → 部分分数に分けて消し合う',
      steps: [`${frac(1, '(2k − 1)(2k + 1)')} = ${frac(1, 2)}(${frac(1, '2k − 1')} − ${frac(1, '2k + 1')})`,
        `和 = ${frac(1, 2)}{(1 − ${frac(1, 3)}) + (${frac(1, 3)} − ${frac(1, 5)}) + … + (${frac(1, '2n − 1')} − ${frac(1, '2n + 1')})}`,
        `= ${frac(1, 2)}(1 − ${frac(1, '2n + 1')}) = ${frac('n', '2n + 1')}`],
    };
  } },
  { id: 'S5', t: 'sig', level: 2, title: '(等差)×(等比) の和', make() {
    const kind = pick(['k2', 'odd2', 'k3']);
    const D = {
      k2: { body: `k·${pw(2, 'k−1')}`, f: (n) => (n - 1) * 2 ** n + 1, h: `(n − 1)·${pw(2, 'n')} + 1`, r: 2,
        steps: [`S = 1 + 2·2 + 3·2² + … + n·${pw(2, 'n−1')}`, `2S = 1·2 + 2·2² + … + (n − 1)·${pw(2, 'n−1')} + n·${pw(2, 'n')}`,
          `S − 2S = 1 + 2 + 2² + … + ${pw(2, 'n−1')} − n·${pw(2, 'n')} = (${pw(2, 'n')} − 1) − n·${pw(2, 'n')}`, `S = (n − 1)·${pw(2, 'n')} + 1`] },
      odd2: { body: `(2k − 1)·${pw(2, 'k−1')}`, f: (n) => (2 * n - 3) * 2 ** n + 3, h: `(2n − 3)·${pw(2, 'n')} + 3`, r: 2,
        steps: [`S = 1 + 3·2 + 5·2² + … + (2n − 1)·${pw(2, 'n−1')}`, `2S = 1·2 + 3·2² + … + (2n − 3)·${pw(2, 'n−1')} + (2n − 1)·${pw(2, 'n')}`,
          `S − 2S = 1 + 2(2 + 2² + … + ${pw(2, 'n−1')}) − (2n − 1)·${pw(2, 'n')} = 1 + 2(${pw(2, 'n')} − 2) − (2n − 1)·${pw(2, 'n')}`, `S = (2n − 3)·${pw(2, 'n')} + 3`] },
      k3: { body: `k·${pw(3, 'k−1')}`, f: (n) => ((2 * n - 1) * 3 ** n + 1) / 4, h: frac(`(2n − 1)·${pw(3, 'n')} + 1`, 4), r: 3,
        steps: [`S = 1 + 2·3 + 3·3² + … + n·${pw(3, 'n−1')}`, `3S = 1·3 + 2·3² + … + (n − 1)·${pw(3, 'n−1')} + n·${pw(3, 'n')}`,
          `S − 3S = 1 + 3 + 3² + … + ${pw(3, 'n−1')} − n·${pw(3, 'n')} = ${frac(`${pw(3, 'n')} − 1`, 2)} − n·${pw(3, 'n')}`, `−2S = ${frac(`(1 − 2n)·${pw(3, 'n')} − 1`, 2)} より S = ${frac(`(2n − 1)·${pw(3, 'n')} + 1`, 4)}`] },
    }[kind];
    return {
      q: `S = ${sigma(1, 'n', D.body)} を求めよ。`,
      ans: sumAns(D.f, D.h),
      hint: `(等差) × (等比) の和は、S から ${D.r}S（公比倍）を引くと、等比数列の和が出てくる。`,
      why: '(等差)×(等比) の和 → S − rS を計算する',
      steps: D.steps,
    };
  } },
  { id: 'S6', t: 'sig', level: 2, title: 'k = 1 から始まらない Σ', make() {
    const a = pick([2, 3, 4]), b = nz(-4, 5), p = ri(3, 6), m = ri(10, 16);
    const T = (k) => a * k + b;
    const cnt = m - p + 1, S = (cnt * (T(p) + T(m))) / 2;
    const up = (x) => (a * x * (x + 1)) / 2 + b * x;
    return {
      q: `${sigma(p, m, `(${lin(a, b, 'k')})`)} の値を求めよ。`,
      ans: numAns(S),
      hint: `k = 1 から ${m} までの和から、k = 1 から ${p - 1} までの和を引く。または、等差数列（項数 ${m} − ${p} + 1）の和として計算する。`,
      why: `Σ(k = ${p}〜${m}) = Σ(k = 1〜${m}) − Σ(k = 1〜${p - 1})`,
      steps: [`k = 1 から ${m} までの和：${fmt(up(m))}、k = 1 から ${p - 1} までの和：${fmt(up(p - 1))}`, `${fmt(up(m))} − ${par(up(p - 1))} = ${fmt(S)}`,
        `（別解）項数 ${cnt}、初項 ${fmt(T(p))}、末項 ${fmt(T(m))} の等差数列の和 ${frac(`${cnt} × (${fmt(T(p))} + ${par(T(m))})`, 2)} = ${fmt(S)}`],
    };
  } },

  /* ===== 階差数列 ===== */
  { id: 'D1', t: 'dif', level: 1, title: '階差数列（等差）', make() {
    const a1 = ri(-3, 5), p = ri(1, 4), q = ri(-3, 3);
    const f = (n) => a1 + (p * (n - 1) * n) / 2 + q * (n - 1);
    const h = terms([[p / 2, 'n²'], [q - p / 2, 'n'], [a1 - q, '']]);
    const s = seqOf(f, 6), b = s.slice(1).map((v, i) => v - s[i]);
    return {
      q: `数列 ${list(s)}, … の一般項 a<sub>n</sub> を求めよ。`,
      ans: exprAns(f, h),
      hint: 'となりどうしの差（階差数列）を調べよう。n ≥ 2 のとき aₙ = a₁ + Σ(k = 1〜n−1) bₖ。',
      why: '差も比も一定でない → 階差数列 bₙ をとる',
      steps: [`階差数列：${list(b)}, … → b<sub>n</sub> = ${lin(p, q)}（等差数列）`,
        `n ≥ 2 のとき a<sub>n</sub> = ${fmt(a1)} + ${sigma(1, 'n−1', q === 0 ? (p === 1 ? 'k' : `${p}k`) : `(${lin(p, q, 'k')})`)} = ${fmt(a1)} + ${p === 1 ? '' : p}${frac('(n − 1)n', 2)}${q === 0 ? '' : ` ${q < 0 ? '−' : '+'} ${Math.abs(q) === 1 ? '' : Math.abs(q)}(n − 1)`}`,
        `= ${h}（n = 1 のとき ${fmt(a1)} となり成り立つ）`],
    };
  } },
  { id: 'D2', t: 'dif', level: 2, title: '階差数列（等比）', make() {
    const a1 = ri(1, 5), r = pick([2, 3]), c = r === 2 ? ri(1, 3) : pick([2, 4]);
    const k = c / (r - 1);
    const f = (n) => a1 + c * (r ** (n - 1) - 1) / (r - 1), h = terms([[k, pw(r, 'n−1')], [a1 - k, '']]);
    const s = seqOf(f, 6), b = s.slice(1).map((v, i) => v - s[i]);
    return {
      q: `数列 ${list(s)}, … の一般項 a<sub>n</sub> を求めよ。`,
      ans: exprAns(f, h),
      hint: '階差数列が等比数列になっている。Σ(k = 1〜n−1) の等比数列の和は、項数が n − 1 であることに注意。',
      why: '階差数列が等比数列 → aₙ = a₁ + (等比数列の和)',
      steps: [`階差数列：${list(b)}, … → b<sub>n</sub> = ${geo(c, r, 'n−1')}（等比数列）`,
        `n ≥ 2 のとき a<sub>n</sub> = ${a1} + ${sigma(1, 'n−1', geo(c, r, 'k−1'))} = ${a1} + ${frac(`${c === 1 ? '' : c}(${pw(r, 'n−1')} − 1)`, r - 1)}`,
        `= ${h}（n = 1 のとき ${a1} となり成り立つ）`],
    };
  } },
  { id: 'D3', t: 'dif', level: 1, title: '和 Sₙ から一般項', make() {
    const p = ri(1, 4), q = nz(-3, 5);
    const f = (n) => 2 * p * n + q - p, h = lin(2 * p, q - p);
    const S = terms([[p, 'n²'], [q, 'n']]);
    return {
      q: `初項から第 n 項までの和 S<sub>n</sub> が S<sub>n</sub> = ${S} で表される数列 {a<sub>n</sub>} の一般項を求めよ。`,
      ans: exprAns(f, h),
      hint: 'a₁ = S₁。n ≥ 2 のとき aₙ = Sₙ − Sₙ₋₁。最後に n = 1 でも成り立つか確かめる。',
      why: '和 Sₙ が分かっている → aₙ = Sₙ − Sₙ₋₁（n ≥ 2）、a₁ = S₁',
      steps: [`a<sub>1</sub> = S<sub>1</sub> = ${fmt(p + q)}`, `n ≥ 2 のとき a<sub>n</sub> = S<sub>n</sub> − S<sub>n−1</sub> = (${S}) − {${p === 1 ? '' : p}(n − 1)² ${q < 0 ? '−' : '+'} ${Math.abs(q) === 1 ? '' : Math.abs(q)}(n − 1)} = ${h}`,
        `n = 1 を代入すると ${fmt(p + q)} で a<sub>1</sub> と一致するので、a<sub>n</sub> = ${h}`],
    };
  } },
  { id: 'D4', t: 'dif', level: 2, title: 'Sₙ に定数項があるとき', make() {
    const p = ri(1, 3), q = ri(-2, 4), c = nz(-5, 5);
    const S = terms([[p, 'n²'], [q, 'n'], [c, '']]), g = lin(2 * p, q - p);
    const A = `a<sub>1</sub> = ${fmt(p + q + c)}、n ≥ 2 のとき a<sub>n</sub> = ${g}`;
    return {
      q: `S<sub>n</sub> = ${S} で表される数列 {a<sub>n</sub>} の一般項として正しいものを選べ。（S<sub>n</sub> は初項から第 n 項までの和）`,
      ans: choiceAns(A, [`a<sub>n</sub> = ${g}（すべての自然数 n）`, `a<sub>n</sub> = ${lin(2 * p, q - p + c)}（すべての自然数 n）`, `a<sub>1</sub> = ${fmt(p + q)}、n ≥ 2 のとき a<sub>n</sub> = ${g}`]),
      hint: 'a₁ = S₁ を計算して、n ≥ 2 の式に n = 1 を代入した値と一致するか確かめよう。',
      why: 'Sₙ に定数項がある → a₁ だけ別の値になる',
      steps: [`a<sub>1</sub> = S<sub>1</sub> = ${fmt(p + q + c)}`, `n ≥ 2 のとき a<sub>n</sub> = S<sub>n</sub> − S<sub>n−1</sub> = ${g}（定数 ${fmt(c)} は引き算で消える）`,
        `${g} に n = 1 を代入すると ${fmt(p + q)} で、a<sub>1</sub> = ${fmt(p + q + c)} と一致しない → 分けて書く`],
    };
  } },

  /* ===== 漸化式・数学的帰納法 ===== */
  { id: 'R1', t: 'rec', level: 1, title: '漸化式から項を求める', make() {
    if (Math.random() < 0.5) {
      const p = pick([2, 3, -1]), q = nz(-3, 3), a1 = ri(1, 4), m = p === 3 ? 4 : 5;
      const s = [a1]; for (let i = 1; i < m; i++) s.push(p * s[i - 1] + q);
      return {
        q: `a<sub>1</sub> = ${a1}、a<sub>n+1</sub> = ${terms([[p, 'a<sub>n</sub>'], [q, '']])} で定められる数列の第 ${m} 項 ${sub(m)} を求めよ。`,
        ans: numAns(s[m - 1]),
        hint: 'n = 1, 2, 3, … を順に代入して、a₂, a₃, … と1つずつ求めよう。',
        why: '漸化式 → n = 1, 2, 3, … を順に代入する',
        steps: s.slice(1).map((v, i) => `${sub(i + 2)} = ${fmt(p)} × ${par(s[i])} ${q < 0 ? '−' : '+'} ${Math.abs(q)} = ${fmt(v)}`),
      };
    }
    const a1 = ri(1, 5), c = pick([1, 2, 3]), m = 5;
    const s = [a1]; for (let i = 1; i < m; i++) s.push(s[i - 1] + c * i);
    return {
      q: `a<sub>1</sub> = ${a1}、a<sub>n+1</sub> = a<sub>n</sub> + ${c === 1 ? '' : c}n で定められる数列の第 ${m} 項 ${sub(m)} を求めよ。`,
      ans: numAns(s[m - 1]),
      hint: 'n = 1 のとき a₂ = a₁ + ' + c + '×1、n = 2 のとき a₃ = a₂ + ' + c + '×2、…',
      why: '漸化式 → n = 1, 2, 3, … を順に代入する',
      steps: s.slice(1).map((v, i) => `${sub(i + 2)} = ${fmt(s[i])} + ${c} × ${i + 1} = ${fmt(v)}`),
    };
  } },
  { id: 'R2', t: 'rec', level: 1, title: '漸化式の型の見分け', make() {
    const L = ['等差数列', '等比数列', '階差数列を使う', 'α = pα + q を使って等比数列に直す'];
    const kind = ri(0, 3);
    const d = nz(-5, 6), r = pick([2, 3, -2, 5]), c = ri(1, 4), p = pick([2, 3, 4]), q = nz(-5, 5);
    const rel = [
      `a<sub>n+1</sub> = a<sub>n</sub> ${d < 0 ? '−' : '+'} ${Math.abs(d)}`,
      `a<sub>n+1</sub> = ${fmt(r)}a<sub>n</sub>`,
      pick([`a<sub>n+1</sub> = a<sub>n</sub> + ${lin(c, ri(-3, 3))}`, `a<sub>n+1</sub> = a<sub>n</sub> + ${pw(pick([2, 3]), 'n')}`]),
      `a<sub>n+1</sub> = ${p}a<sub>n</sub> ${q < 0 ? '−' : '+'} ${Math.abs(q)}`,
    ][kind];
    return {
      q: `漸化式 ${rel} から一般項を求めるときの考え方として、最も適切なものを選べ。`,
      ans: choiceAns(L[kind], L.filter((_, i) => i !== kind)),
      hint: 'aₙ に何をしたら aₙ₊₁ になるか。「同じ数を足す」「同じ数をかける」「n の式を足す」「かけて足す」のどれ？',
      why: '漸化式の形 → 解き方が決まる',
      steps: [['毎回同じ数を足している → 等差数列', '毎回同じ数をかけている → 等比数列', '毎回 n の式を足している → 階差数列が bₙ になる（aₙ = a₁ + Σbₖ）',
        'かけて足している → α = pα + q の解 α を使うと aₙ₊₁ − α = p(aₙ − α) で、{aₙ − α} が等比数列'][kind]],
    };
  } },
  { id: 'R3', t: 'rec', level: 2, title: 'aₙ₊₁ = paₙ + q', make() {
    const p = pick([2, 3]), al = nz(-5, 5), q = al * (1 - p);
    let a1; do { a1 = ri(-3, 6); } while (a1 === al);
    const f = (n) => (a1 - al) * p ** (n - 1) + al, h = terms([[a1 - al, pw(p, 'n−1')], [al, '']]);
    return {
      q: `a<sub>1</sub> = ${fmt(a1)}、a<sub>n+1</sub> = ${p}a<sub>n</sub> ${q < 0 ? '−' : '+'} ${Math.abs(q)} で定められる数列 {a<sub>n</sub>} の一般項を求めよ。`,
      ans: exprAns(f, h),
      hint: `α = ${p}α ${q < 0 ? '−' : '+'} ${Math.abs(q)} を解いて α を求めると、aₙ₊₁ − α = ${p}(aₙ − α) と変形できる。`,
      why: 'aₙ₊₁ = paₙ + q → α = pα + q で {aₙ − α} が等比数列',
      steps: [`α = ${p}α ${q < 0 ? '−' : '+'} ${Math.abs(q)} より α = ${fmt(al)}`, `a<sub>n+1</sub> − ${par(al)} = ${p}(a<sub>n</sub> − ${par(al)})`,
        `数列 {a<sub>n</sub> − ${par(al)}} は初項 ${a1} − ${par(al)} = ${fmt(a1 - al)}、公比 ${p} の等比数列`, `a<sub>n</sub> − ${par(al)} = ${geo(a1 - al, p, 'n−1')} より a<sub>n</sub> = ${h}`],
    };
  } },
  { id: 'R4', t: 'rec', level: 2, title: '階差型の漸化式', make() {
    const a1 = ri(1, 5);
    if (Math.random() < 0.5) {
      const r = pick([2, 3]);
      const f = (n) => a1 + (r ** n - r) / (r - 1), h = terms([[1 / (r - 1), pw(r, 'n')], [a1 - r / (r - 1), '']]);
      return {
        q: `a<sub>1</sub> = ${a1}、a<sub>n+1</sub> = a<sub>n</sub> + ${pw(r, 'n')} で定められる数列 {a<sub>n</sub>} の一般項を求めよ。`,
        ans: exprAns(f, h),
        hint: `階差数列が bₙ = ${r}ⁿ。n ≥ 2 のとき aₙ = a₁ + Σ(k = 1〜n−1) ${r}ᵏ（初項 ${r}、公比 ${r}、項数 n − 1）。`,
        why: 'aₙ₊₁ = aₙ + f(n) → aₙ = a₁ + Σ(k=1〜n−1) f(k)',
        steps: [`n ≥ 2 のとき a<sub>n</sub> = ${a1} + ${sigma(1, 'n−1', pw(r, 'k'))} = ${a1} + ${frac(`${r}(${pw(r, 'n−1')} − 1)`, `${r} − 1`)}`, `= ${h}（n = 1 のとき ${a1} で成り立つ）`],
      };
    }
    const c = pick([2, 4, 6]), e = ri(-3, 3);
    const f = (n) => a1 + (c * (n - 1) * n) / 2 + e * (n - 1), h = terms([[c / 2, 'n²'], [e - c / 2, 'n'], [a1 - e, '']]);
    return {
      q: `a<sub>1</sub> = ${a1}、a<sub>n+1</sub> = a<sub>n</sub> + ${lin(c, e)} で定められる数列 {a<sub>n</sub>} の一般項を求めよ。`,
      ans: exprAns(f, h),
      hint: `階差数列が bₙ = ${lin(c, e).replace(/<[^>]+>/g, '')}。n ≥ 2 のとき aₙ = a₁ + Σ(k = 1〜n−1) bₖ。Σk は n − 1 までなので (n − 1)n/2。`,
      why: 'aₙ₊₁ = aₙ + f(n) → aₙ = a₁ + Σ(k=1〜n−1) f(k)',
      steps: [`n ≥ 2 のとき a<sub>n</sub> = ${a1} + ${sigma(1, 'n−1', `(${lin(c, e, 'k')})`)} = ${a1} + ${c}·${frac('(n − 1)n', 2)} ${e < 0 ? '−' : '+'} ${Math.abs(e)}(n − 1)`, `= ${h}（n = 1 のとき ${a1} で成り立つ）`],
    };
  } },
  { id: 'R5', t: 'rec', level: 2, title: '数学的帰納法の k + 1 の式', make() {
    const S = pick([
      { P: `1 + 2 + 3 + … + n = ${frac('n(n + 1)', 2)}`, A: `1 + 2 + … + k = ${frac('k(k + 1)', 2)}`, T: `1 + 2 + … + k + (k + 1) = ${frac('(k + 1)(k + 2)', 2)}`,
        W: [`1 + 2 + … + k + (k + 1) = ${frac('k(k + 1)', 2)} + 1`, `1 + 2 + … + (k + 1) = ${frac('(k + 1)k', 2)}`],
        steps: [`仮定より 左辺 = ${frac('k(k + 1)', 2)} + (k + 1) = ${frac('(k + 1)(k + 2)', 2)}`] },
      { P: '1 + 3 + 5 + … + (2n − 1) = n²', A: '1 + 3 + … + (2k − 1) = k²', T: '1 + 3 + … + (2k − 1) + (2k + 1) = (k + 1)²',
        W: ['1 + 3 + … + (2k − 1) + (2k + 1) = k² + 1', '1 + 3 + … + (2k − 1) + 2k = (k + 1)²'],
        steps: ['仮定より 左辺 = k² + (2k + 1) = (k + 1)²'] },
      { P: `1 + 2 + 2² + … + ${pw(2, 'n−1')} = ${pw(2, 'n')} − 1`, A: `1 + 2 + … + ${pw(2, 'k−1')} = ${pw(2, 'k')} − 1`, T: `1 + 2 + … + ${pw(2, 'k−1')} + ${pw(2, 'k')} = ${pw(2, 'k+1')} − 1`,
        W: [`1 + 2 + … + ${pw(2, 'k−1')} + ${pw(2, 'k')} = ${pw(2, 'k')}`, `1 + 2 + … + ${pw(2, 'k')} + ${pw(2, 'k+1')} = ${pw(2, 'k+1')} − 1`],
        steps: [`仮定より 左辺 = (${pw(2, 'k')} − 1) + ${pw(2, 'k')} = 2·${pw(2, 'k')} − 1 = ${pw(2, 'k+1')} − 1`] },
    ]);
    return {
      q: `すべての自然数 n について ${S.P} …(*) が成り立つことを数学的帰納法で証明する。n = k のとき (*) が成り立つと仮定して、n = k + 1 のときに示す等式はどれか。`,
      ans: choiceAns(S.T, [S.A, ...S.W]),
      hint: '(*) の n をすべて k + 1 に置きかえた式を示す。左辺は「n = k の左辺」に次の1項を足したもの。',
      why: '数学的帰納法 → ① n = 1 で成り立つ ② n = k の仮定を使って n = k + 1 を示す',
      steps: [`n = k + 1 のとき示す式：${S.T}`, ...S.steps, '① n = 1 のとき成り立つことと合わせて、すべての自然数 n で成り立つ'],
    };
  } },
];

/* ---------- まとめ（ガイドとプリントで共用） ---------- */
const WHICH = [
  ['となりどうしの<b>差</b>が一定', '<b>等差数列</b>　aₙ = a₁ + (n − 1)d'],
  ['となりどうしの<b>比</b>が一定', '<b>等比数列</b>　aₙ = a₁rⁿ⁻¹'],
  ['差も比も一定でない', '<b>階差数列</b> bₙ をとる → aₙ = a₁ + Σ<sub>k=1</sub><sup>n−1</sup> bₖ（n ≥ 2）'],
  ['和 Sₙ が分かっている', 'a₁ = S₁、n ≥ 2 で <b>aₙ = Sₙ − Sₙ₋₁</b>'],
  ['Σ(k の多項式)', '<b>Σk、Σk²、Σk³、Σc の公式</b>に分ける'],
  ['Σ(分数)　例：1/(k(k + 1))', '<b>部分分数</b>に分けて、となりどうしを消す'],
  ['Σ(等差)×(等比)　例：k·2ᵏ⁻¹', '<b>S − rS</b> を計算する'],
  ['aₙ₊₁ = aₙ + d、aₙ₊₁ = raₙ', '<b>等差数列・等比数列</b>'],
  ['aₙ₊₁ = aₙ + (n の式)', '<b>階差型</b>　aₙ = a₁ + Σ<sub>k=1</sub><sup>n−1</sup>(n の式)'],
  ['aₙ₊₁ = paₙ + q', '<b>α = pα + q</b> を解き、aₙ₊₁ − α = p(aₙ − α)'],
  ['自然数 n についての等式・不等式の証明', '<b>数学的帰納法</b>'],
];

const PITFALLS = [
  '等差数列の一般項は a₁ + (n − 1)d。第 n 項までに公差を足すのは n − 1 回',
  '等比数列の和の公式は r ≠ 1 のとき。r = 1 なら Sₙ = na₁',
  'Σc = nc（定数も n 回足す）。Σ(k=1〜n) 3 は 3 ではなく 3n',
  'Σ(k=1〜n−1) は n − 1 項。公式の n を n − 1 に置きかえる',
  '階差数列や Sₙ − Sₙ₋₁ で求めた式は n ≥ 2 のもの。n = 1 でも成り立つか必ず確かめる',
  'Sₙ に定数項があると、a₁ だけ別の値になる',
  '数学的帰納法では、n = k の仮定を使って n = k + 1 を示す（n = 1 の確認も忘れない）',
];

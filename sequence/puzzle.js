'use strict';

/* 導入：数字や図形の規則性を見つけて選ぶ問題（IQテスト・適性検査のような形式）。
   data.js（fmt, frac, ri, pick, shuffle など）のあとに読み込む。アプリと印刷用プリントで共用する */

/* ---------- 図形の部品（SVG） ---------- */
const PZ = { ink: 'pz-ink', fill: 'pz-fill', soft: 'pz-soft' };
function shapeSvg(type, cx, cy, r, filled = false) {
  const cls = filled ? 'pz-solid' : 'pz-line';
  if (type === 'circle') return `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls}"/>`;
  if (type === 'square') return `<rect x="${cx - r * 0.88}" y="${cy - r * 0.88}" width="${r * 1.76}" height="${r * 1.76}" class="${cls}"/>`;
  if (type === 'triangle') return `<polygon points="${cx},${cy - r} ${cx + r * 0.95},${cy + r * 0.75} ${cx - r * 0.95},${cy + r * 0.75}" class="${cls}"/>`;
  if (type === 'diamond') return `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" class="${cls}"/>`;
  return '';
}
function polygonSvg(n, cx, cy, r) {
  const pts = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; });
  return `<polygon points="${pts.join(' ')}" class="pz-line"/>`;
}
const svgBox = (w, h, inner, label = '図') => `<svg class="pz-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${inner}</svg>`;
// 何番目かの図を横に並べる
const frames = (items, caption = (i) => `${i + 1}番目`) => `<div class="pz-frames">${items.map((s, i) => `<figure>${s}<figcaption>${caption(i)}</figcaption></figure>`).join('')}</div>`;
const qmark = (w = 90, h = 90) => svgBox(w, h, `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="8" class="pz-q"/><text x="${w / 2}" y="${h / 2 + 12}" text-anchor="middle" class="pz-qt">?</text>`, 'わからない図');

// 点の図（正方形・三角形・長方形・L字）
function dotFigure(kind, k) {
  const g = 14, pts = [];
  if (kind === 'square') for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pts.push([j, i]);
  if (kind === 'triangle') for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) pts.push([j + (k - 1 - i) / 2, i]);
  if (kind === 'rect') for (let i = 0; i < k; i++) for (let j = 0; j <= k; j++) pts.push([j, i]);
  if (kind === 'L') { for (let i = 0; i < k; i++) pts.push([0, i]); for (let j = 1; j < k; j++) pts.push([j, k - 1]); }
  const cols = Math.max(...pts.map((p) => p[0])) + 1, rows = k;
  const w = Math.max(40, cols * g + 12), h = Math.max(40, rows * g + 12);
  return svgBox(w, h, pts.map(([x, y]) => `<circle cx="${8 + x * g + 4}" cy="${8 + y * g + 4}" r="4.5" class="pz-dot"/>`).join(''), `点 ${pts.length} 個`);
}
// マッチ棒の図（正方形が横に並ぶ・三角形が並ぶ・正方形の階段）
function stickFigure(kind, k) {
  const s = 22, lines = [];
  if (kind === 'squares') {
    for (let i = 0; i < k; i++) { lines.push([i, 0, i + 1, 0], [i, 1, i + 1, 1]); }
    for (let i = 0; i <= k; i++) lines.push([i, 0, i, 1]);
  }
  if (kind === 'triangles') {
    // 上向き・下向きの三角形を交互に k 個
    const h = Math.sqrt(3) / 2;
    for (let i = 0; i < k; i++) {
      const x = i / 2;
      if (i % 2 === 0) lines.push([x, h, x + 0.5, 0], [x + 0.5, 0, x + 1, h], [x, h, x + 1, h]);
      else lines.push([x, 0, x + 1, 0], [x + 0.5, h, x + 1, 0]);
    }
  }
  if (kind === 'stairs') {
    for (let r = 0; r < k; r++) for (let c = 0; c <= r; c++) { lines.push([c, r, c + 1, r], [c, r + 1, c + 1, r + 1], [c, r, c, r + 1], [c + 1, r, c + 1, r + 1]); }
  }
  const key = (l) => { const a = [l[0], l[1]].map((v) => v.toFixed(2)).join(','), b = [l[2], l[3]].map((v) => v.toFixed(2)).join(','); return a < b ? a + '|' + b : b + '|' + a; };
  const uniq = [...new Map(lines.map((l) => [key(l), l])).values()];
  const maxX = Math.max(...uniq.flatMap((l) => [l[0], l[2]])), maxY = Math.max(...uniq.flatMap((l) => [l[1], l[3]]));
  const w = maxX * s + 16, h = maxY * s + 16;
  return { svg: svgBox(w, h, uniq.map((l) => `<line x1="${8 + l[0] * s}" y1="${8 + l[1] * s}" x2="${8 + l[2] * s}" y2="${8 + l[3] * s}" class="pz-stick"/>`).join(''), `マッチ棒 ${uniq.length} 本`), count: uniq.length };
}
// 旗（左右が区別できる形）を回す
function flagSvg(angle, mirror = false, size = 70) {
  const c = size / 2;
  const flag = mirror ? `<polygon points="${c},${c - 24} ${c - 18},${c - 16} ${c},${c - 8}" class="pz-solid"/>` : `<polygon points="${c},${c - 24} ${c + 18},${c - 16} ${c},${c - 8}" class="pz-solid"/>`;
  return svgBox(size, size, `<circle cx="${c}" cy="${c}" r="${c - 3}" class="pz-soft"/><g transform="rotate(${angle} ${c} ${c})"><line x1="${c}" y1="${c + 22}" x2="${c}" y2="${c - 24}" class="pz-stick"/>${flag}</g>`, '旗の図');
}
// 円を 8 等分して 1 つを塗る
function sectorSvg(pos, size = 70) {
  const c = size / 2, r = c - 4;
  let g = `<circle cx="${c}" cy="${c}" r="${r}" class="pz-line"/>`;
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (Math.PI / 4) * i;
    g += `<line x1="${c}" y1="${c}" x2="${(c + r * Math.cos(a)).toFixed(1)}" y2="${(c + r * Math.sin(a)).toFixed(1)}" class="pz-thin"/>`;
  }
  const a1 = -Math.PI / 2 + (Math.PI / 4) * pos, a2 = a1 + Math.PI / 4;
  g += `<path d="M${c} ${c} L${(c + r * Math.cos(a1)).toFixed(1)} ${(c + r * Math.sin(a1)).toFixed(1)} A${r} ${r} 0 0 1 ${(c + r * Math.cos(a2)).toFixed(1)} ${(c + r * Math.sin(a2)).toFixed(1)} Z" class="pz-solid"/>`;
  return svgBox(size, size, g, '円の図');
}
// 3×3 のマス（1マスに図形を count 個）
function cellSvg(shape, count, filled, size = 70) {
  const pos = { 1: [[0.5, 0.5]], 2: [[0.3, 0.5], [0.7, 0.5]], 3: [[0.5, 0.28], [0.27, 0.7], [0.73, 0.7]], 4: [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]] }[count];
  return svgBox(size, size, `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="6" class="pz-cell"/>` + pos.map(([x, y]) => shapeSvg(shape, x * size, y * size, size * 0.13, filled)).join(''), '図形');
}

/* ---------- 問題パターン ---------- */
const optNums = (correct, cands) => {
  const seen = new Set([String(correct)]), wrong = [];
  for (const c of cands) { const k = String(c); if (!seen.has(k) && Number.isInteger(Number(c))) { seen.add(k); wrong.push(c); } if (wrong.length === 3) break; }
  let d = 1; while (wrong.length < 3) { for (const c of [correct + d, correct - d]) if (!seen.has(String(c)) && wrong.length < 3) { seen.add(String(c)); wrong.push(c); } d++; }
  return { correct, wrong };
};
const seqLine = (arr, qAt = arr.length) => {
  const a = [...arr]; a.splice(qAt, 0, '?');
  return `<p class="pz-seq">${a.map((x) => (x === '?' ? '<b class="pz-blank">?</b>' : typeof x === 'string' ? x : fmt(x))).join('<span class="pz-comma">,</span> ')}</p>`;
};

const PUZZLES = [
  /* ===== 数字 ===== */
  { id: 'N1', t: 'num', name: '同じ数ずつ増える・減る', make() {
    const a = ri(-5, 20), d = pick([2, 3, 4, 5, 6, 7, 9, 11, -3, -4, -6]), s = Array.from({ length: 5 }, (_, i) => a + i * d), ans = a + 5 * d;
    const o = optNums(ans, [ans + d, ans - d, ans + 1, 2 * s[4] - s[0]]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `となりどうしの差がいつも ${fmt(d)}（${d > 0 ? '同じ数ずつ増える' : '同じ数ずつ減る'}）。${fmt(s[4])} ${d > 0 ? '+' : '−'} ${Math.abs(d)} = ${fmt(ans)}`,
      link: `<b>等差数列</b>（公差 ${fmt(d)}）。第 n 項は ${lin(d, a - d)}` };
  } },
  { id: 'N2', t: 'num', name: '同じ数ずつかける', make() {
    const a = pick([1, 2, 3, 5]), r = pick([2, 3, -2]), s = Array.from({ length: 5 }, (_, i) => a * r ** i), ans = a * r ** 5;
    const o = optNums(ans, [s[4] + (s[4] - s[3]), s[4] * (r + 1), -ans, ans / r * (r - 1)]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `となりどうしの比がいつも ${fmt(r)}（毎回 ${fmt(r)} 倍）。${fmt(s[4])} × ${par(r)} = ${fmt(ans)}`,
      link: `<b>等比数列</b>（公比 ${fmt(r)}）。第 n 項は ${geo(a, r, 'n−1')}` };
  } },
  { id: 'N3', t: 'num', name: '差が1つずつ増える', make() {
    const a = ri(1, 6), d0 = ri(1, 3), dd = pick([1, 2]);
    const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + d0 + dd * i);
    const ans = s.pop(), diffs = s.slice(1).map((v, i) => v - s[i]);
    const o = optNums(ans, [s[4] + diffs[3], ans + 1, ans + dd, 2 * s[4] - s[3] + 2 * dd]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `差が ${diffs.join(', ')} と ${dd} ずつ増えている。次の差は ${diffs[3] + dd} なので ${s[4]} + ${diffs[3] + dd} = ${ans}`,
      link: '<b>階差数列</b>（差の並び）が等差数列になっている' };
  } },
  { id: 'N4', t: 'num', name: '平方数・立方数', make() {
    const k = pick(['sq', 'sq', 'cube', 'sq1']), st = ri(1, 3);
    const f = { sq: (n) => n * n, cube: (n) => n ** 3, sq1: (n) => n * n + 1 }[k];
    const s = Array.from({ length: k === 'cube' ? 4 : 5 }, (_, i) => f(st + i)), m = st + s.length, ans = f(m);
    const o = optNums(ans, [s[s.length - 1] + (s[s.length - 1] - s[s.length - 2]), ans + 1, f(m + 1), ans - 2]);
    const name = { sq: `${st}², ${st + 1}², ${st + 2}², … と 2乗の数`, cube: `${st}³, ${st + 1}³, ${st + 2}³, … と 3乗の数`, sq1: `${st}² + 1, ${st + 1}² + 1, … と「2乗 + 1」`}[k];
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `${name}。次は ${m}${k === 'cube' ? '³' : '²'}${k === 'sq1' ? ' + 1' : ''} = ${ans}`,
      link: k === 'cube' ? '第 n 項が n の3次式。和の公式 Σk³ にもつながる' : '差が奇数 3, 5, 7, … と増える → 階差数列が等差数列' };
  } },
  { id: 'N5', t: 'num', name: '前の2つを足す', make() {
    const a = ri(1, 4), b = ri(a, a + 3), s = [a, b]; for (let i = 0; i < 5; i++) s.push(s[i] + s[i + 1]);
    const ans = s.pop();
    const o = optNums(ans, [s[5] + (s[5] - s[4]), 2 * s[5], ans + 1, s[5] + s[3]]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `前の2つの数を足すと次の数になる。${s[4]} + ${s[5]} = ${ans}`,
      link: '「前の2つから次が決まる」漸化式 aₙ₊₂ = aₙ₊₁ + aₙ（フィボナッチ数列の仲間）' };
  } },
  { id: 'N6', t: 'num', name: '2つの数列が交互に並ぶ', make() {
    const a = ri(1, 5), d = ri(1, 4), b = ri(10, 30), e = pick([-3, -2, 2, 5, 10]);
    const s = []; for (let i = 0; i < 4; i++) { s.push(a + i * d, b + i * e); }
    const ans = a + 4 * d;
    const o = optNums(ans, [b + 4 * e, s[7] + e, ans + d, s[7] + (s[7] - s[6])]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `1つおきに見ると、奇数番目は ${a}, ${a + d}, ${a + 2 * d}, … と ${d} ずつ増え、偶数番目は ${b}, ${b + e}, … と ${e > 0 ? `${e} ずつ増える` : `${-e} ずつ減る`}。? は奇数番目なので ${ans}`,
      link: '奇数番目と偶数番目で別の数列（2つの等差数列）が交互に並んでいる' };
  } },
  { id: 'N7', t: 'num', name: '2倍して足す', make() {
    const p = pick([2, 3]), q = pick([1, -1, 2]), a = ri(2, 3), s = [a];
    for (let i = 0; i < 5; i++) s.push(p * s[i] + q);
    const ans = s.pop();
    const o = optNums(ans, [p * s[4], s[4] + (s[4] - s[3]) * p - q, ans + q * 2, p * s[4] - q]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `前の数を ${p} 倍して ${q > 0 ? `${q} を足す` : `${-q} を引く`}と次の数。${s[4]} × ${p} ${q > 0 ? '+' : '−'} ${Math.abs(q)} = ${ans}`,
      link: `漸化式 a<sub>n+1</sub> = ${p}a<sub>n</sub> ${q > 0 ? '+' : '−'} ${Math.abs(q)} の形（α を使って等比数列に直せる）` };
  } },
  { id: 'N8', t: 'num', name: '増えて減ってをくり返す', make() {
    const a = ri(3, 12), u = ri(3, 7), v = ri(1, u - 1), s = [a];
    for (let i = 0; i < 6; i++) s.push(s[i] + (i % 2 === 0 ? u : -v));
    const ans = s.pop();
    const o = optNums(ans, [s[5] - v, s[5] + v, ans + u, s[5] + u - v]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `+${u}、−${v} を交互にくり返している。次は +${u} なので ${s[5]} + ${u} = ${ans}`,
      link: `2つおきに見ると ${s[0]}, ${s[2]}, ${s[4]}, … は ${u - v} ずつ増える等差数列` };
  } },
  { id: 'N9', t: 'num', name: '分数の並び', make() {
    const kind = pick(['nn1', 'odd', 'half']);
    let s, ans, wrong, rule, link;
    if (kind === 'nn1') { s = [1, 2, 3, 4].map((n) => frac(n, n + 1)); ans = frac(5, 6); wrong = [frac(5, 7), frac(6, 7), frac(4, 6)]; rule = '分子は 1, 2, 3, …、分母はそれより 1 大きい。次は 5/6'; link = '第 n 項は n/(n + 1)。Σ1/(k(k + 1)) の答えと同じ形'; }
    else if (kind === 'odd') { s = [1, 3, 5, 7].map((n) => frac(1, n)); ans = frac(1, 9); wrong = [frac(1, 8), frac(1, 11), frac(2, 9)]; rule = '分子は 1 のまま、分母が 1, 3, 5, 7, … と奇数。次は 1/9'; link = '分母が等差数列 2n − 1'; }
    else { s = [1, 2, 4, 8].map((n) => frac(1, n)); ans = frac(1, 16); wrong = [frac(1, 10), frac(1, 12), frac(1, 32)]; rule = '毎回 1/2 倍になっている。次は 1/16'; link = '公比 1/2 の等比数列。項は 0 に近づいていく'; }
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), correct: ans, wrong, rule, link, html: true };
  } },
  { id: 'N10', t: 'num', name: '途中の空らん', make() {
    const a = pick([2, 3, 5]), r = pick([2, 3]), s = Array.from({ length: 5 }, (_, i) => a * r ** i), at = ri(1, 3), ans = s[at];
    const shown = s.filter((_, i) => i !== at);
    const o = optNums(ans, [(s[at - 1] + s[at + 1]) / 2, ans + a, ans - a, s[at - 1] + a * r]);
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(shown, at), ...o,
      rule: `毎回 ${r} 倍になっている。${s[at - 1]} × ${r} = ${ans}（${ans} × ${r} = ${s[at + 1]} も確かめる）`,
      link: '等比数列では、となりの2つの項 b² = ac（等比中項）。足して2で割る（等差中項）のではない' };
  } },
  { id: 'N11', t: 'num', name: '素数', make() {
    const P = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37], st = ri(0, 4), s = P.slice(st, st + 5), ans = P[st + 5];
    const o = optNums(ans, [s[4] + 2, s[4] + (s[4] - s[3]), ans + 2, ans - 2].filter((x) => x !== ans && !P.includes(x)));
    return { stem: '規則にしたがって並んでいる。? に入る数は？', fig: seqLine(s), ...o,
      rule: `1 とその数自身でしか割り切れない数（素数）が小さい順に並んでいる。${s[4]} の次の素数は ${ans}`,
      link: '式で表せない数列もある（素数の並びには一般項の簡単な式がない）' };
  } },

  /* ===== 図形 ===== */
  { id: 'F1', t: 'fig', name: '点の図形の数', make() {
    const kind = pick(['square', 'triangle', 'rect', 'L']), m = pick([6, 7, 8, 10]);
    const f = { square: (k) => k * k, triangle: (k) => (k * (k + 1)) / 2, rect: (k) => k * (k + 1), L: (k) => 2 * k - 1 }[kind];
    const ans = f(m);
    const lin4 = f(4) + (m - 4) * (f(4) - f(3));
    const o = optNums(ans, [lin4, f(m + 1), f(m - 1), ans + m]);
    const nm = { square: 'たて・よこ k 個の正方形 → k² 個', triangle: '1 + 2 + … + k 個 → k(k + 1)/2 個（三角数）', rect: 'たて k 個・よこ (k + 1) 個 → k(k + 1) 個', L: 'たて k 個とよこ k 個で、角の1個が重なる → 2k − 1 個' }[kind];
    return { stem: `図のように点を並べていく。${m}番目の図の点の数は？`, fig: frames([1, 2, 3, 4].map((k) => dotFigure(kind, k))), ...o,
      rule: `k番目は ${nm}。${m}番目は ${ans} 個`,
      link: kind === 'L' ? '点の数 1, 3, 5, 7, … は等差数列' : `点の数 ${[1, 2, 3, 4].map(f).join(', ')}, … の差は ${[2, 3, 4].map((k) => f(k) - f(k - 1)).join(', ')}, … → 階差数列が等差数列` };
  } },
  { id: 'F2', t: 'fig', name: 'マッチ棒の数', make() {
    const kind = pick(['squares', 'squares', 'triangles', 'stairs']), m = kind === 'stairs' ? pick([5, 6]) : pick([8, 10, 12, 20]);
    const cnt = (k) => stickFigure(kind, k).count, ans = cnt(m);
    const c = [1, 2, 3, 4].map(cnt);
    const askFormula = kind !== 'stairs' && Math.random() < 0.4;
    const unit = { squares: '正方形', triangles: '三角形', stairs: '段' }[kind];
    if (askFormula) {
      const d = c[1] - c[0], b = c[0] - d;
      const F = (p, q) => lin(p, q);
      return { stem: `図のようにマッチ棒で${unit}を作っていく。n番目の図のマッチ棒の本数を表す式は？`, fig: frames([1, 2, 3, 4].map((k) => stickFigure(kind, k).svg)),
        correct: F(d, b), wrong: [F(d + 1, b - 1 === 0 ? -1 : b - 1), F(d, b === 0 ? 1 : 0), F(d + 1, 0), F(c[0], 0)].filter((x, i, arr) => x !== F(d, b) && arr.indexOf(x) === i).slice(0, 3), html: true,
        rule: `本数は ${c.join(', ')}, … と ${d} 本ずつ増える。1番目が ${c[0]} 本なので ${c[0]} + (n − 1) × ${d} = ${F(d, b)}`,
        link: `等差数列の一般項 a + (n − 1)d と同じ考え方` };
    }
    const o = optNums(ans, kind === 'stairs' ? [ans - 2, ans + m, (m * (m + 1)) / 2 * 4, ans + 2] : [c[0] * m, ans + 1, ans - 1, (c[1] - c[0]) * m]);
    return { stem: `図のようにマッチ棒で${unit}を作っていく。${m}番目の図のマッチ棒は何本？`, fig: frames((kind === 'stairs' ? [1, 2, 3] : [1, 2, 3, 4]).map((k) => stickFigure(kind, k).svg)), ...o,
      rule: kind === 'stairs' ? `本数は ${c.slice(0, 3).join(', ')}, … と、差が ${c[1] - c[0]}, ${c[2] - c[1]}, … と 2 ずつ増える。差を足していくと ${m}番目は ${ans} 本`
        : `本数は ${c.join(', ')}, … と ${c[1] - c[0]} 本ずつ増える。${m}番目は ${c[0]} + ${m - 1} × ${c[1] - c[0]} = ${ans} 本（${unit}を1つ増やすごとに ${c[1] - c[0]} 本）`,
      link: kind === 'stairs' ? '差が等差数列 → 階差数列を使うと一般項が求まる' : `本数は等差数列。${c[0] * m} 本（1つ分 × 個数）とすると、重なる辺を数えすぎる` };
  } },
  { id: 'F3', t: 'fig', name: '回転する旗', make() {
    const step = pick([45, 90, -45, -90]), a0 = pick([0, 45, 90, 180]);
    const ang = (i) => a0 + step * i, next = ang(4);
    const C = { a: next, m: false }, W = [{ a: next + 90, m: false }, { a: next, m: true }, { a: next + 180, m: false }];
    return { stem: '旗が規則にしたがって動いている。? に入る図は？', fig: frames([0, 1, 2, 3].map((i) => flagSvg(ang(i))).concat([qmark(70, 70)])),
      correct: flagSvg(C.a, C.m), wrong: W.map((w) => flagSvg(w.a, w.m)), svg: true,
      rule: `毎回 ${Math.abs(step)}° ずつ${step > 0 ? '時計回り' : '反時計回り'}に回っている。旗の向き（左右）は変わらない`,
      link: '向きの角度 ' + [0, 1, 2, 3].map((i) => `${((ang(i) % 360) + 360) % 360}°`).join(', ') + ', … は等差数列' };
  } },
  { id: 'F4', t: 'fig', name: '動いていく黒い部分', make() {
    const kind = pick(['const', 'grow']), p0 = ri(0, 7), s = ri(1, 3);
    const pos = (i) => (kind === 'const' ? p0 + s * i : p0 + (i * (i + 1)) / 2) % 8;
    const ans = pos(4), cand = [pos(3) + (kind === 'const' ? 2 * s : 3), pos(4) + 1, pos(4) + 4, pos(3) + 1, pos(4) + 2].map((x) => x % 8).filter((x) => x !== ans);
    const wrong = [...new Set(cand)];
    for (let x = 1; wrong.length < 3; x++) { const y = (ans + x) % 8; if (!wrong.includes(y)) wrong.push(y); }
    wrong.length = 3;
    return { stem: '黒い部分が規則にしたがって動いている。? に入る図は？', fig: frames([0, 1, 2, 3].map((i) => sectorSvg(pos(i))).concat([qmark(70, 70)])),
      correct: sectorSvg(ans), wrong: wrong.map((w) => sectorSvg(w)), svg: true,
      rule: kind === 'const' ? `毎回 ${s} マスずつ時計回りに進んでいる` : '進むマスの数が 1, 2, 3, … と1つずつ増えている。次は 4 マス進む',
      link: kind === 'const' ? '進んだマスの合計は等差数列' : '進んだマスの合計 1, 3, 6, 10, … は三角数（階差数列が等差数列）' };
  } },
  { id: 'F5', t: 'fig', name: '3×3 のマス', make() {
    const S = shuffle(['circle', 'square', 'triangle']), mode = pick(['count', 'fill']);
    const cell = (i, j) => (mode === 'count' ? { s: S[(i + j) % 3], c: j + 1, f: false } : { s: S[(i + j) % 3], c: 1 + ((i + 2 * j) % 3 === 0 ? 0 : 0) + (i % 3), f: j === 1 });
    let grid = '';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) grid += i === 2 && j === 2 ? qmark(70, 70) : (() => { const x = cell(i, j); return cellSvg(x.s, x.c, x.f); })();
    const a = cell(2, 2), other = S.find((x) => x !== a.s);
    const C = cellSvg(a.s, a.c, a.f);
    const wrong = mode === 'count'
      ? [cellSvg(other, a.c, false), cellSvg(a.s, a.c === 3 ? 2 : 3, false), cellSvg(S.find((x) => x !== a.s && x !== other), a.c === 1 ? 2 : 1, false)]
      : [cellSvg(a.s, a.c, !a.f), cellSvg(other, a.c, a.f), cellSvg(a.s, a.c === 3 ? 2 : a.c + 1, a.f)];
    return { stem: '3×3 のマスに、規則にしたがって図形が入っている。? に入る図は？', fig: `<div class="pz-grid">${grid}</div>`,
      correct: C, wrong, svg: true,
      rule: mode === 'count' ? 'どの行にも ○・□・△ が1つずつ入り、左から 1個、2個、3個と増える' : 'どの行にも ○・□・△ が1つずつ入る。まん中の列だけ塗りつぶし、個数は行ごとに 1個、2個、3個',
      link: 'たてとよこ、2つの方向の規則を同時に見る（行ごと・列ごとに考える）' };
  } },
  { id: 'F6', t: 'fig', name: '辺の数が増える図形', make() {
    // 選択肢の図形が見分けやすいように、辺の数は 8 までにする
    const st = pick([3, 4]), d = 1;
    const n = (i) => st + d * i, ans = n(3);
    const opts = [ans, ans + 1, ans - 1, ans - 2];
    const svg = (k) => svgBox(70, 70, polygonSvg(k, 35, 37, 28), `${k}角形`);
    return { stem: '図形が規則にしたがって変わっていく。? に入る図は？', fig: frames([0, 1, 2].map((i) => svg(n(i))).concat([qmark(70, 70)])),
      correct: svg(ans), wrong: opts.slice(1).map(svg), svg: true,
      rule: `辺（頂点）の数が ${n(0)}, ${n(1)}, ${n(2)}, … と ${d} ずつ増えている。次は ${ans} 角形`,
      link: `辺の数は等差数列（公差 ${d}）` };
  } },
];
const PUZZLE_TOPICS = { num: '数字', fig: '図形' };
// 選択肢を並べる（order が指定されていなければ、正解と誤答をまぜる）
function puzzleOptions(p) {
  const all = shuffle([p.correct, ...p.wrong]);
  return { options: all, correct: all.indexOf(p.correct) };
}
const optHtml = (p, o) => (p.svg || p.html ? String(o) : fmt(Number(o)));

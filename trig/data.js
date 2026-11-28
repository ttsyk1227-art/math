'use strict';

/* 三角比の公式・問題パターンのデータ。アプリ（index.html）とプリント（print.html）で共用する */

/* ---------- 計算の道具 ---------- */
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

// m = k² × m' に分ける（m' は平方因数をもたない）
function squareFree(m) {
  let k = 1;
  for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) { m /= i * i; k *= i; }
  return [k, m];
}

// p√m / q の形の数。√ の中は最も小さく、分数は約分しておく
function R(p, q = 1, m = 1) {
  if (p === 0 || m === 0) return { p: 0, q: 1, m: 1 };
  const [k, mm] = squareFree(m);
  p *= k;
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1;
  return { p: p / g, q: q / g, m: mm };
}
const val = (r) => (r.p * Math.sqrt(r.m)) / r.q;
const rmul = (a, b) => R(a.p * b.p, a.q * b.q, a.m * b.m);
// 割り算は、分母の √ を払って（有理化して）おく
const rdiv = (a, b) => R(a.p * b.q, a.q * b.p * b.m, a.m * b.m);
const rsq = (a) => R(a.p * a.p * a.m, a.q * a.q);     // 2乗（有理数になる）
const rneg = (a) => R(-a.p, a.q, a.m);

/* ---------- 表記（HTML） ---------- */
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
// √ の記号は図形（SVG）で描き、横線（中身の上の線）とぴったりつなげる
const root = (m) => `<span class="rt"><svg class="rt-sign" viewBox="0 0 10 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0.5 15 L3 13.3 L6.2 23.5 L10 0.6"/></svg><span class="rt-in">${m}</span></span>`;
const MINUS = '−';
function rhtml(r) {
  if (r.p === 0) return '0';
  const sign = r.p < 0 ? MINUS : '';
  const a = Math.abs(r.p);
  // 2√3 の「2」と「√3」の間や、符号のあとで改行しないようにまとめる
  const num = r.m === 1 ? `${a}` : `<span class="nw">${a === 1 ? '' : a}${root(r.m)}</span>`;
  return r.q === 1 ? `<span class="nw">${sign}${num}</span>` : sign + frac(num, r.q);
}
const deg = (d) => `${d}°`;

/* ---------- 有名角の三角比 ---------- */
const ANGLES = [0, 30, 45, 60, 90, 120, 135, 150, 180];
const SIN = { 0: R(0), 30: R(1, 2), 45: R(1, 2, 2), 60: R(1, 2, 3), 90: R(1), 120: R(1, 2, 3), 135: R(1, 2, 2), 150: R(1, 2), 180: R(0) };
const COS = { 0: R(1), 30: R(1, 2, 3), 45: R(1, 2, 2), 60: R(1, 2), 90: R(0), 120: R(-1, 2), 135: R(-1, 2, 2), 150: R(-1, 2, 3), 180: R(-1) };
const TAN = { 0: R(0), 30: R(1, 3, 3), 45: R(1), 60: R(1, 1, 3), 90: null, 120: R(-1, 1, 3), 135: R(-1), 150: R(-1, 3, 3), 180: R(0) };
const TRIG = { sin: SIN, cos: COS, tan: TAN };
// 教科書でよく使う形（tan30° = 1/√3 など）。答えは有理化した形でも示す
const TAN_TEXT = { 30: frac(1, root(3)), 150: MINUS + frac(1, root(3)) };
const trigText = (f, d) => (f === 'tan' && TAN_TEXT[d] ? TAN_TEXT[d] : TRIG[f][d] ? rhtml(TRIG[f][d]) : 'なし');

/* ---------- 図 ---------- */
// ∠C = 90° の直角三角形。A は左下、C は右下、B は右上。辺の長さの比に合わせて描く
// names を渡すと、長さの代わりにその文字（a, b, c など）を書く。at（'A' か 'B'）を渡すと、その角に印を付ける
function rightTriFig(a, b, c, names, at) {
  const W = 260, H = 170, pad = 30;
  const ratio = val(a) / val(b);
  let w = W - pad * 2 - 20, h = w * ratio;
  if (h > H - pad * 2) { h = H - pad * 2; w = h / ratio; }
  const Ax = pad, Ay = H - pad, Cx = pad + w, Cy = Ay, Bx = Cx, By = Ay - h;
  // 角の印（扇形）：A は「右向き → B の向き」、B は「下向き → A の向き」の間
  const wedge = (vx, vy, d1, d2, sweep) => { const r = 22;
    return `<path d="M ${vx} ${vy} L ${vx + r * d1[0]} ${vy + r * d1[1]} A ${r} ${r} 0 0 ${sweep} ${vx + r * d2[0]} ${vy + r * d2[1]} Z" class="ang"/>`; };
  const unit = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
  const mark = at === 'A' ? wedge(Ax, Ay, [1, 0], unit(Bx - Ax, By - Ay), 0)
    : at === 'B' ? wedge(Bx, By, [0, 1], unit(Ax - Bx, Ay - By), 1) : '';
  return `<svg class="fig" viewBox="0 0 ${W} ${H}" role="img" aria-label="∠C が直角の直角三角形ABC${at ? `（角${at}に印）` : ''}">
    <polygon points="${Ax},${Ay} ${Cx},${Cy} ${Bx},${By}" class="tri"/>${mark}
    <polyline points="${Cx - 10},${Cy} ${Cx - 10},${Cy - 10} ${Cx},${Cy - 10}" class="mark"/>
    <text x="${Ax - 14}" y="${Ay + 16}">A</text><text x="${Cx + 6}" y="${Cy + 16}">C</text><text x="${Bx + 6}" y="${By - 4}">B</text>
    <text x="${Bx + 8}" y="${(By + Cy) / 2 + 5}" class="len">${names ? names[0] : plain(a)}</text>
    <text x="${(Ax + Cx) / 2}" y="${Ay + 18}" class="len" text-anchor="middle">${names ? names[1] : plain(b)}</text>
    <text x="${(Ax + Bx) / 2 - 10}" y="${(Ay + By) / 2 - 8}" class="len" text-anchor="end">${names ? names[2] : plain(c)}</text>
  </svg>`;
}
// 分子・分母がどちらも整数で、約分もできない（これ以上直さなくてよい）分数か
const simple = (x, y) => x.m === 1 && y.m === 1 && x.q === 1 && y.q === 1 && gcd(x.p, y.p) === 1;
// SVG の中では HTML が使えないので、√ をそのまま書く
function plain(r) {
  const sign = r.p < 0 ? MINUS : '';
  const a = Math.abs(r.p);
  const num = r.m === 1 ? `${a}` : `${a === 1 ? '' : a}√${r.m}`;
  return sign + (r.q === 1 ? num : `${num}/${r.q}`);
}

// 一般の三角形ABC（形は正確ではない）。分かっている辺・角に値を、求めるものに「?」を書く
function triFig(lab = {}) {
  const A = [40, 160], B = [250, 160], C = [150, 34];
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const t = (k, x, y, anchor = 'middle') => (lab[k] ? `<text x="${x}" y="${y}" class="len${lab[k] === '?' ? ' ask' : ''}" text-anchor="${anchor}">${lab[k]}</text>` : '');
  const ma = mid(B, C), mb = mid(A, C), mc = mid(A, B);
  return `<svg class="fig" viewBox="0 0 290 190" role="img" aria-label="三角形ABC">
    <polygon points="${A} ${B} ${C}" class="tri"/>
    <text x="${A[0] - 16}" y="${A[1] + 16}">A</text><text x="${B[0] + 6}" y="${B[1] + 16}">B</text><text x="${C[0] - 5}" y="${C[1] - 8}">C</text>
    ${t('A', A[0] + 34, A[1] - 8)}${t('B', B[0] - 34, B[1] - 8)}${t('C', C[0], C[1] + 30)}
    ${t('a', ma[0] + 12, ma[1], 'start')}${t('b', mb[0] - 12, mb[1], 'end')}${t('c', mc[0], mc[1] + 20)}
  </svg>`;
}

/* ---------- 分野 ---------- */
const TOPICS = {
  basic: { name: '三角比の基本', desc: '直角三角形での定義・有名角・相互関係' },
  obtuse: { name: '0°〜180°の三角比', desc: '単位円・鈍角・180°−θ・方程式' },
  law: { name: '正弦定理・余弦定理', desc: '三角形の辺・角・外接円の半径' },
  area: { name: '三角形の面積', desc: '½bc sinA・ヘロンの公式・内接円' },
};

// 相互関係で使う直角三角形（対辺²、隣辺²）。三角比がきれいな値になるものだけ
const RIGHT_SQ = [[9, 16], [25, 144], [1, 8], [4, 5], [1, 15], [16, 9], [4, 1], [9, 1], [21, 4], [8, 1], [5, 4]];

// sin・cos・tan のどれか1つから残りを求める手順（cosSign: 鋭角なら 1、鈍角なら −1）
function relation(given, opp2, adj2, cosSign) {
  const hyp = R(1, 1, opp2 + adj2);
  const s = rdiv(R(1, 1, opp2), hyp);
  const cAbs = rdiv(R(1, 1, adj2), hyp);
  const c = cosSign > 0 ? cAbs : rneg(cAbs);
  const t = rdiv(s, c);
  const range = cosSign > 0 ? '0° < θ < 90°' : '90° < θ < 180°';
  const sgn = cosSign > 0 ? '> 0' : '< 0';
  const steps = [];
  if (given === 'sin') {
    steps.push(`sin²θ + cos²θ = 1 より、cos²θ = 1 − (${rhtml(s)})² = ${rhtml(rsq(c))}`);
    steps.push(`${range} なので cosθ ${sgn}。よって cosθ = ${rhtml(c)}`);
    steps.push(`tanθ = ${frac('sinθ', 'cosθ')} = ${rhtml(t)}`);
  } else if (given === 'cos') {
    steps.push(`sin²θ + cos²θ = 1 より、sin²θ = 1 − (${rhtml(c)})² = ${rhtml(rsq(s))}`);
    steps.push(`0° < θ < 180° なので sinθ > 0。よって sinθ = ${rhtml(s)}`);
    steps.push(`tanθ = ${frac('sinθ', 'cosθ')} = ${rhtml(t)}`);
  } else {
    const cos2 = rsq(c);
    steps.push(`1 + tan²θ = ${frac(1, 'cos²θ')} より、${frac(1, 'cos²θ')} = 1 + (${rhtml(t)})² = ${rhtml(rdiv(R(1), cos2))}、cos²θ = ${rhtml(cos2)}`);
    steps.push(`${range} なので cosθ ${sgn}。よって cosθ = ${rhtml(c)}`);
    steps.push(`sinθ = tanθ × cosθ = ${rhtml(s)}`);
  }
  return { s, c, t, steps, range };
}

/* ---------- ドリルの問題パターン ----------
   make() は { q, fig?, ans: {kind:'num', r} | {kind:'deg', list}, unit?, hint, why, steps } を返す */
const GENS = [
  /* ===== 三角比の基本 ===== */
  { id: 'B1', t: 'basic', level: 1, title: '直角三角形の辺から三角比', make() {
    const [x2, y2] = pick([[9, 16], [16, 9], [25, 144], [144, 25], [64, 225], [49, 576], [1, 4], [4, 1], [4, 9], [9, 4]]);
    const a = R(1, 1, x2), b = R(1, 1, y2), c = R(1, 1, x2 + y2);
    const f = pick(['sin', 'cos', 'tan']), at = pick(['A', 'B']);
    const opp = at === 'A' ? a : b, adj = at === 'A' ? b : a;
    const oppName = at === 'A' ? 'BC' : 'CA', adjName = at === 'A' ? 'CA' : 'BC';
    const ans = f === 'sin' ? rdiv(opp, c) : f === 'cos' ? rdiv(adj, c) : rdiv(opp, adj);
    const def = { sin: `${frac('向かいの辺', '斜辺')} = ${frac(oppName, 'AB')}`, cos: `${frac('となりの辺', '斜辺')} = ${frac(adjName, 'AB')}`, tan: `${frac('向かいの辺', 'となりの辺')} = ${frac(oppName, adjName)}` }[f];
    const vals = { sin: [opp, c], cos: [adj, c], tan: [opp, adj] }[f];
    return {
      q: `∠C = 90° の直角三角形ABCで、BC = ${rhtml(a)}、CA = ${rhtml(b)}、AB = ${rhtml(c)} のとき、${f}${at} の値を求めよ。`,
      fig: rightTriFig(a, b, c, null, at),
      ans: { kind: 'num', r: ans },
      hint: `角${at}から見て「向かいの辺」「となりの辺」「斜辺」がどれかを確かめよう。`,
      why: '直角三角形の辺の長さが分かっている → 三角比の定義（向かいの辺・となりの辺・斜辺）',
      steps: [
        `角${at}から見ると、向かいの辺は ${oppName}、となりの辺は ${adjName}、斜辺は AB`,
        `${f}${at} = ${def} = ${frac(rhtml(vals[0]), rhtml(vals[1]))}${simple(vals[0], vals[1]) ? '' : ` = ${rhtml(ans)}`}`,
      ],
    };
  } },
  { id: 'B2', t: 'basic', level: 1, title: '30°・45°・60° の三角比', make() {
    const d = pick([30, 45, 60]), f = pick(['sin', 'cos', 'tan']);
    const tri = d === 45 ? '45° の直角二等辺三角形の辺の比は 1 : 1 : √2' : '30°・60° の直角三角形の辺の比は 1 : 2 : √3（短い辺 : 斜辺 : 長い辺）';
    return {
      q: `${f}${d}° の値を求めよ。`,
      ans: { kind: 'num', r: TRIG[f][d] },
      hint: d === 45 ? '辺の比が 1 : 1 : √2 の三角形を思い出そう。' : '辺の比が 1 : 2 : √3 の三角形を思い出そう。',
      why: '有名角（30°・45°・60°）→ 決まった形の直角三角形の辺の比から求める',
      steps: [tri, `${f}${d}° = ${trigText(f, d)}${f === 'tan' && d === 30 ? `（= ${rhtml(TAN[30])}）` : ''}`],
    };
  } },
  { id: 'B3', t: 'basic', level: 1, title: '相互関係（鋭角）', make() {
    const [o2, a2] = pick(RIGHT_SQ);
    const given = pick(['sin', 'cos', 'tan']);
    const ask = pick(['sin', 'cos', 'tan'].filter((x) => x !== given));
    const rel = relation(given, o2, a2, 1);
    const gv = { sin: rel.s, cos: rel.c, tan: rel.t };
    return {
      q: `0° < θ < 90° で ${given}θ = ${rhtml(gv[given])} のとき、${ask}θ の値を求めよ。`,
      ans: { kind: 'num', r: gv[ask] },
      hint: given === 'tan' ? '1 + tan²θ = 1/cos²θ を使って、まず cosθ を求めよう。' : 'sin²θ + cos²θ = 1 を使おう。',
      why: '三角比の1つが分かっている → 相互関係（sin²θ + cos²θ = 1、tanθ = sinθ/cosθ、1 + tan²θ = 1/cos²θ）',
      steps: rel.steps,
    };
  } },
  { id: 'B4', t: 'basic', level: 1, title: '90°−θ の三角比', make() {
    const d = pick([10, 15, 20, 25, 35, 40, 50, 55, 65, 70, 75, 80]);
    const f = pick(['sin', 'cos']), g = f === 'sin' ? 'cos' : 'sin';
    return {
      q: `${f}${d}° を、${g} を使って ${g} □° の形で表す。□ に入る角度を求めよ。（0° < □ < 90°）`,
      ans: { kind: 'deg', list: [90 - d] },
      hint: `${f}(90° − θ) = ${g}θ を使おう。`,
      why: 'sin と cos の入れかえ → 90° − θ の公式',
      steps: [`${f}(90° − θ) = ${g}θ より`, `${f}${d}° = ${f}(90° − ${90 - d}°) = ${g}${90 - d}°`],
    };
  } },
  { id: 'B5', t: 'basic', level: 2, title: '高さ・距離を求める', make() {
    const dist = pick([6, 10, 12, 20, 30]), d = pick([30, 45, 60]);
    const ans = rmul(R(dist), TAN[d]);
    return {
      q: `木の根元 H から水平に ${dist} m はなれた地点 A で、木の先端 P を見上げた角（∠PAH）が ${d}° だった。木の高さ PH を求めよ。（目の高さは考えない）`,
      ans: { kind: 'num', r: ans }, unit: 'm',
      hint: 'PH は ∠A の向かいの辺、AH はとなりの辺。どの三角比を使うと結びつく？',
      why: '向かいの辺ととなりの辺の関係 → tan',
      steps: [`tan${d}° = ${frac('PH', 'AH')} より、PH = AH × tan${d}°`, `= ${dist} × ${trigText('tan', d)} = ${rhtml(ans)}（m）`],
    };
  } },

  /* ===== 0°〜180°の三角比 ===== */
  { id: 'O1', t: 'obtuse', level: 1, title: '0°〜180° の三角比の値', make() {
    let d, f;
    do { d = pick([0, 90, 120, 135, 150, 180]); f = pick(['sin', 'cos', 'tan']); } while (f === 'tan' && d === 90);
    const x = COS[d], y = SIN[d];
    return {
      q: `${f}${d}° の値を求めよ。`,
      ans: { kind: 'num', r: TRIG[f][d] },
      hint: `半径1の円（単位円）で、${d}° の点の座標を考えよう。x 座標が cos、y 座標が sin。`,
      why: '90° 以上の角 → 単位円の点の座標（x = cosθ、y = sinθ、tanθ = y/x）',
      steps: [`単位円で ${d}° の点 P の座標は (${rhtml(x)}, ${rhtml(y)})`, `${f}${d}° = ${f === 'sin' ? 'y 座標' : f === 'cos' ? 'x 座標' : frac('y', 'x')} = ${trigText(f, d)}`],
    };
  } },
  { id: 'O2', t: 'obtuse', level: 1, title: '180°−θ の三角比', make() {
    const d = pick([100, 105, 110, 115, 125, 130, 140, 145, 155, 160, 165, 170]);
    const f = pick(['sin', 'cos', 'tan']);
    const sign = f === 'sin' ? '' : MINUS;
    return {
      q: `${f}${d}° を鋭角の三角比で表すと ${sign}${f} □° になる。□ に入る角度を求めよ。`,
      ans: { kind: 'deg', list: [180 - d] },
      hint: 'sin(180° − θ) = sinθ、cos(180° − θ) = −cosθ、tan(180° − θ) = −tanθ',
      why: '鈍角を鋭角になおす → 180° − θ の公式',
      steps: [`${f}(180° − θ) = ${sign}${f}θ より`, `${f}${d}° = ${f}(180° − ${180 - d}°) = ${sign}${f}${180 - d}°`],
    };
  } },
  { id: 'O3', t: 'obtuse', level: 1, title: '三角比の方程式', make() {
    const list = [
      ['sin', R(1, 2), [30, 150]], ['sin', R(1, 2, 3), [60, 120]], ['sin', R(1, 2, 2), [45, 135]], ['sin', R(1), [90]], ['sin', R(0), [0, 180]],
      ['cos', R(1, 2), [60]], ['cos', R(-1, 2), [120]], ['cos', R(1, 2, 2), [45]], ['cos', R(-1, 2, 2), [135]], ['cos', R(1, 2, 3), [30]], ['cos', R(-1, 2, 3), [150]], ['cos', R(0), [90]],
      ['tan', R(1), [45]], ['tan', R(-1), [135]], ['tan', R(1, 1, 3), [60]], ['tan', R(-1, 1, 3), [120]], ['tan', R(1, 3, 3), [30]], ['tan', R(-1, 3, 3), [150]],
    ];
    const [f, k, sol] = pick(list);
    const how = { sin: `単位円と直線 y = ${rhtml(k)} の交点を考える`, cos: `単位円と直線 x = ${rhtml(k)} の交点を考える`, tan: `原点と点 (1, ${rhtml(k)}) を通る直線と、単位円の交点を考える` }[f];
    return {
      q: `0° ≦ θ ≦ 180° のとき、${f}θ = ${rhtml(k)} を満たす θ を求めよ。（2つあるときは「30, 150」のようにすべて答える）`,
      ans: { kind: 'deg', list: sol },
      hint: f === 'sin' ? 'sin の値が同じ角は、θ と 180° − θ の2つあることが多い。' : `${f} の値が負なら、θ は 90° より大きい。`,
      why: `${f}θ = k の形 → 単位円で${f === 'sin' ? '高さ（y 座標）' : f === 'cos' ? '横の位置（x 座標）' : '傾き'}が k の点を探す`,
      steps: [how, `θ = ${sol.map(deg).join('、')}`],
    };
  } },
  { id: 'O4', t: 'obtuse', level: 2, title: '相互関係（鈍角）', make() {
    const [o2, a2] = pick(RIGHT_SQ);
    const given = pick(['sin', 'cos', 'tan']);
    const ask = pick(['sin', 'cos', 'tan'].filter((x) => x !== given));
    const rel = relation(given, o2, a2, -1);
    const gv = { sin: rel.s, cos: rel.c, tan: rel.t };
    return {
      q: `90° < θ < 180° で ${given}θ = ${rhtml(gv[given])} のとき、${ask}θ の値を求めよ。`,
      ans: { kind: 'num', r: gv[ask] },
      hint: '鈍角では cosθ < 0、tanθ < 0、sinθ > 0。符号に注意しよう。',
      why: '三角比の1つが分かっている → 相互関係。鈍角なので cos と tan は負',
      steps: rel.steps,
    };
  } },

  /* ===== 正弦定理・余弦定理 ===== */
  { id: 'L1', t: 'law', level: 1, title: '正弦定理で辺を求める', make() {
    let A, B;
    do { A = pick([30, 45, 60, 120, 135]); B = pick([30, 45, 60, 120, 135]); } while (A === B || A + B >= 180);
    const a = pick([2, 4, 6, 8, 10, 12]);
    const ans = rdiv(rmul(R(a), SIN[B]), SIN[A]);
    return {
      q: `△ABC において、a = ${a}、A = ${A}°、B = ${B}° のとき、b を求めよ。`,
      fig: triFig({ a: String(a), A: `${A}°`, B: `${B}°`, b: '?' }),
      ans: { kind: 'num', r: ans },
      hint: '分かっているのは「辺 a と向かいの角 A」の組と、角 B。正弦定理で b を求めよう。',
      why: '向かい合う辺と角の組が分かっている → 正弦定理',
      steps: [`正弦定理より ${frac('a', 'sinA')} = ${frac('b', 'sinB')}`, `b = ${frac('a sinB', 'sinA')} = ${frac(`${a} × ${rhtml(SIN[B])}`, rhtml(SIN[A]))} = ${rhtml(ans)}`],
    };
  } },
  { id: 'L2', t: 'law', level: 1, title: '外接円の半径', make() {
    const A = pick([30, 45, 60, 90, 120, 135, 150]), a = pick([2, 3, 4, 6, 8, 10]);
    const ans = rdiv(R(a), rmul(R(2), SIN[A]));
    return {
      q: `△ABC において、a = ${a}、A = ${A}° のとき、外接円の半径 R を求めよ。`,
      fig: triFig({ a: String(a), A: `${A}°` }),
      ans: { kind: 'num', r: ans },
      hint: '外接円の半径 R は、正弦定理 a/sinA = 2R に出てくる。',
      why: '外接円の半径 → 正弦定理（a/sinA = 2R）',
      steps: [`正弦定理より ${frac('a', 'sinA')} = 2R`, `R = ${frac('a', '2sinA')} = ${frac(a, `2 × ${rhtml(SIN[A])}`)} = ${rhtml(ans)}`],
    };
  } },
  { id: 'L3', t: 'law', level: 1, title: '余弦定理で辺を求める', make() {
    const p = cosineSetup();
    return {
      q: `△ABC において、b = ${rhtml(p.b)}、c = ${rhtml(p.c)}、A = ${p.A}° のとき、a を求めよ。`,
      fig: triFig({ b: plain(p.b), c: plain(p.c), A: `${p.A}°`, a: '?' }),
      ans: { kind: 'num', r: p.a },
      hint: '2辺とその間の角が分かっている。余弦定理 a² = b² + c² − 2bc cosA を使おう。',
      why: '2辺とその間の角が分かっている → 余弦定理で残りの辺',
      steps: [`余弦定理より a² = b² + c² − 2bc cosA`, `= ${p.b2} + ${p.c2} − 2 × ${rhtml(p.b)} × ${rhtml(p.c)} × (${rhtml(COS[p.A])}) = ${p.N}`, `a > 0 なので a = ${rhtml(p.a)}`],
    };
  } },
  { id: 'L4', t: 'law', level: 2, title: '余弦定理で角を求める', make() {
    const p = cosineSetup();
    return {
      q: `△ABC において、a = ${rhtml(p.a)}、b = ${rhtml(p.b)}、c = ${rhtml(p.c)} のとき、角 A を求めよ。`,
      fig: triFig({ a: plain(p.a), b: plain(p.b), c: plain(p.c), A: '?' }),
      ans: { kind: 'deg', list: [p.A] },
      hint: '3辺が分かっている。余弦定理を cosA = (b² + c² − a²)/(2bc) の形で使おう。',
      why: '3辺が分かっている → 余弦定理で角（まず cos を求める）',
      steps: [`余弦定理より cosA = ${frac('b² + c² − a²', '2bc')}`, `= ${frac(`${p.b2} + ${p.c2} − ${p.N}`, `2 × ${rhtml(p.b)} × ${rhtml(p.c)}`)} = ${rhtml(COS[p.A])}`, `0° < A < 180° なので A = ${p.A}°`],
    };
  } },
  { id: 'L5', t: 'law', level: 2, title: '残りの角を出してから正弦定理', make() {
    let A, B;
    do { A = pick([30, 45, 60, 90, 120, 135]); B = pick([30, 45, 60, 120, 135]); } while (A === B || A + B >= 180);
    const C = 180 - A - B, a = pick([2, 4, 6, 8, 12]);
    const ans = rdiv(rmul(R(a), SIN[B]), SIN[A]);
    return {
      q: `△ABC において、a = ${a}、B = ${B}°、C = ${C}° のとき、b を求めよ。`,
      fig: triFig({ a: String(a), B: `${B}°`, C: `${C}°`, b: '?' }),
      ans: { kind: 'num', r: ans },
      hint: '辺 a の向かいの角 A が分からない。まず三角形の角の和が 180° であることから A を求めよう。',
      why: '1辺と2角 → 残りの角を 180° から求めて、正弦定理',
      steps: [`A = 180° − (${B}° + ${C}°) = ${A}°`, `正弦定理より b = ${frac('a sinB', 'sinA')} = ${frac(`${a} × ${rhtml(SIN[B])}`, rhtml(SIN[A]))} = ${rhtml(ans)}`],
    };
  } },

  /* ===== 三角形の面積 ===== */
  { id: 'S1', t: 'area', level: 1, title: '2辺とその間の角から面積', make() {
    const A = pick([30, 45, 60, 90, 120, 135, 150]), b = ri(2, 8), c = ri(2, 8);
    const ans = rmul(R(b * c, 2), SIN[A]);
    return {
      q: `△ABC において、b = ${b}、c = ${c}、A = ${A}° のとき、△ABC の面積 S を求めよ。`,
      fig: triFig({ b: String(b), c: String(c), A: `${A}°` }),
      ans: { kind: 'num', r: ans },
      hint: '2辺とその間の角が分かっている。S = ½bc sinA を使おう。',
      why: '2辺とその間の角 → S = ½bc sinA',
      steps: [`S = ${frac(1, 2)} bc sinA = ${frac(1, 2)} × ${b} × ${c} × ${rhtml(SIN[A])} = ${rhtml(ans)}`],
    };
  } },
  { id: 'S2', t: 'area', level: 2, title: '3辺から面積（ヘロンの公式）', make() {
    const [a, b, c] = pick(HERON);
    const h = heron(a, b, c);
    return {
      q: `3辺の長さが a = ${a}、b = ${b}、c = ${c} の三角形の面積 S を求めよ。`,
      fig: triFig({ a: String(a), b: String(b), c: String(c) }),
      ans: { kind: 'num', r: h.S },
      hint: `3辺が分かっている。ヘロンの公式 S = ${root('s(s − a)(s − b)(s − c)')}（s = ${frac('a + b + c', 2)}）が使える。`,
      why: '3辺 → ヘロンの公式（または余弦定理で cos → sin → ½bc sinA）',
      steps: [`s = ${frac('a + b + c', 2)} = ${rhtml(h.s)}`, `S = ${root('s(s − a)(s − b)(s − c)')} = ${root(`${rhtml(h.s)} × ${rhtml(h.sa)} × ${rhtml(h.sb)} × ${rhtml(h.sc)}`)} = ${rhtml(h.S)}`],
    };
  } },
  { id: 'S3', t: 'area', level: 2, title: '内接円の半径', make() {
    const [a, b, c] = pick(HERON);
    const h = heron(a, b, c);
    const r = rdiv(rmul(R(2), h.S), R(a + b + c));
    return {
      q: `3辺の長さが a = ${a}、b = ${b}、c = ${c} の三角形の内接円の半径 r を求めよ。`,
      fig: triFig({ a: String(a), b: String(b), c: String(c) }),
      ans: { kind: 'num', r },
      hint: 'まず面積 S を求め、S = ½r(a + b + c) を使おう。',
      why: '内接円の半径 → 面積 S = ½r(a + b + c)',
      steps: [`ヘロンの公式より S = ${rhtml(h.S)}（s = ${rhtml(h.s)}）`, `S = ${frac(1, 2)} r(a + b + c) より r = ${frac('2S', 'a + b + c')} = ${frac(`2 × ${rhtml(h.S)}`, a + b + c)} = ${rhtml(r)}`],
    };
  } },
];

// 余弦定理の問題：a² が整数になるように、A に合わせて c を整数・k√2・k√3 にする
function cosineSetup() {
  const A = pick([60, 120, 45, 135, 30, 150, 90]);
  const b = ri(2, 6), k = ri(1, 4);
  let c, cross;      // cross = 2bc cosA（整数）
  if (A === 60 || A === 120 || A === 90) { c = R(ri(2, 7)); cross = A === 90 ? 0 : (A === 60 ? 1 : -1) * b * c.p; }
  else if (A === 45 || A === 135) { c = R(k, 1, 2); cross = (A === 45 ? 2 : -2) * b * k; }
  else { c = R(k, 1, 3); cross = (A === 30 ? 3 : -3) * b * k; }
  const b2 = b * b, c2 = Math.round(val(c) ** 2);
  const N = b2 + c2 - cross;
  return { A, b: R(b), c, b2, c2, N, a: R(1, 1, N) };
}

// ヘロンの公式で面積がきれいになる三角形
const HERON = [[5, 6, 7], [13, 14, 15], [3, 4, 5], [4, 5, 6], [7, 8, 9], [5, 5, 6], [6, 8, 10], [5, 12, 13], [3, 5, 6], [4, 6, 8]];
function heron(a, b, c) {
  const s = R(a + b + c, 2);
  const sa = R(-a + b + c, 2), sb = R(a - b + c, 2), sc = R(a + b - c, 2);
  const P = (a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c); // 16S²
  return { s, sa, sb, sc, S: R(1, 4, P) };
}

/* ---------- まとめ（ガイドとプリントで共用） ---------- */
const WHICH = [
  ['1辺と2角', '残りの角を 180° から求めて <b>正弦定理</b>'],
  ['向かい合う辺と角の組 ＋ もう1つの角（辺）', '<b>正弦定理</b>（a/sinA = b/sinB）'],
  ['2辺とその間の角', '<b>余弦定理</b>で残りの辺、面積は <b>½bc sinA</b>'],
  ['3辺', '<b>余弦定理</b>で角（cos から）、面積は <b>ヘロンの公式</b>'],
  ['外接円の半径 R', '<b>正弦定理</b>（a/sinA = 2R）'],
  ['内接円の半径 r', '面積 <b>S = ½r(a + b + c)</b>'],
];

const PITFALLS = [
  '三角比は「どの角から見るか」で向かいの辺・となりの辺が変わる',
  'tan90° は定義されない（値なし）',
  '鈍角（90° < θ < 180°）では cosθ < 0、tanθ < 0。sinθ は正のまま',
  'sinθ = k（0 < k < 1）の解は θ と 180° − θ の2つ',
  '余弦定理は「−2bc cosA」。cosA が負なら、結果的に足し算になる',
  '正弦定理は「向かい合う」辺と角の組で使う',
  '答えの分母に √ が残ったら有理化する（1/√3 = √3/3）',
];

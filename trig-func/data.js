'use strict';

/* 三角関数（数学Ⅱ）の公式・問題パターンのデータ。アプリ（index.html）とプリント（print.html）で共用する */

/* ---------- 計算の道具 ---------- */
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const mod360 = (d) => ((d % 360) + 360) % 360;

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
const rdiv = (a, b) => R(a.p * b.q, a.q * b.p * b.m, a.m * b.m);   // 分母は有理化しておく
const rneg = (a) => R(-a.p, a.q, a.m);
const radd = (a, b) => R(a.p * b.q + b.p * a.q, a.q * b.q);         // 有理数どうしの足し算
const rsqrt = (a) => R(1, a.q, a.p * a.q);                          // 正の有理数の平方根

/* ---------- 表記（HTML） ---------- */
const MINUS = '−';
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
// √ の記号は図形（SVG）で描き、横線（中身の上の線）とぴったりつなげる
const root = (m) => `<span class="rt"><svg class="rt-sign" viewBox="0 0 10 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0.5 15 L3 13.3 L6.2 23.5 L10 0.6"/></svg><span class="rt-in">${m}</span></span>`;
function numPart(r) { // 符号をつけない分子の部分
  const a = Math.abs(r.p);
  // 2√3 の「2」と「√3」の間で改行しないようにまとめる
  return r.m === 1 ? `${a}` : `<span class="nw">${a === 1 ? '' : a}${root(r.m)}</span>`;
}
function rhtml(r) {
  if (r.p === 0) return '0';
  const sign = r.p < 0 ? MINUS : '';
  return r.q === 1 ? `<span class="nw">${sign}${numPart(r)}</span>` : sign + frac(numPart(r), r.q);
}
// 分母が同じ2つの数の和 (n1 ± n2)/q を、1つの分数にまとめて書く
function sumHtml(t1, t2) {
  const head = (t1.p < 0 ? MINUS : '') + numPart(t1);
  const tail = `${t2.p < 0 ? ' − ' : ' + '}${numPart(t2)}`;
  return t1.q === 1 ? head + tail : frac(head + tail, t1.q);
}
// 角度（度）を nπ/d の形で書く（度は 0.5 刻みまで）
function piParts(degree) {
  const n0 = Math.round(degree * 2), d0 = 360;
  const g = gcd(n0, d0) || 1;
  return [n0 / g, d0 / g];
}
function piText(degree) {
  const [n, d] = piParts(degree);
  if (n === 0) return '0';
  const sign = n < 0 ? MINUS : '';
  const a = Math.abs(n);
  const top = `${a === 1 ? '' : a}π`;
  return sign + (d === 1 ? top : frac(top, d));
}
const piPlain = (degree) => { const [n, d] = piParts(degree); if (n === 0) return '0'; const a = Math.abs(n); return `${n < 0 ? MINUS : ''}${a === 1 ? '' : a}π${d === 1 ? '' : '/' + d}`; };
const radOf = (degree) => (degree * Math.PI) / 180;
// sin(θ + α) の「+ α」の部分（α が負なら「− |α|」）
const plusAngle = (degree) => (degree < 0 ? ` − ${piText(-degree)}` : ` + ${piText(degree)}`);

/* ---------- 三角関数の正確な値（30°・45° の倍数） ---------- */
const SIN0 = { 0: R(0), 30: R(1, 2), 45: R(1, 2, 2), 60: R(1, 2, 3), 90: R(1) };
const COS0 = { 0: R(1), 30: R(1, 2, 3), 45: R(1, 2, 2), 60: R(1, 2), 90: R(0) };
function exact(f, degree) {
  const d = mod360(degree);
  let ref, ss, cs;
  if (d <= 90) { ref = d; ss = 1; cs = 1; }
  else if (d <= 180) { ref = 180 - d; ss = 1; cs = -1; }
  else if (d <= 270) { ref = d - 180; ss = -1; cs = -1; }
  else { ref = 360 - d; ss = -1; cs = 1; }
  const s = ss > 0 ? SIN0[ref] : rneg(SIN0[ref]);
  const c = cs > 0 ? COS0[ref] : rneg(COS0[ref]);
  if (f === 'sin') return s;
  if (f === 'cos') return c;
  return c.p === 0 ? null : rdiv(s, c);
}
const F = { sin: Math.sin, cos: Math.cos, tan: Math.tan };

// 答えの形：{ kind:'num', v, html } / { kind:'list', vs, html } / { kind:'choice', options, correct }
const numAns = (v, html) => ({ kind: 'num', v, html });
const rAns = (r) => numAns(val(r), rhtml(r));
const piAns = (degree) => numAns(radOf(degree), piText(degree));
const listAns = (degrees) => ({ kind: 'list', vs: degrees.map(radOf), html: degrees.length ? degrees.map(piText).join('、') : 'なし' });

/* ---------- 図・グラフ（SVG） ---------- */
// 0 ≦ θ < 2π で、条件を満たす角度（度）を探す
function solveDeg(test, step = 0.25) {
  const out = [];
  for (let d = 0; d < 360; d += step) if (test(radOf(d))) out.push(Math.round(d * 4) / 4);
  return out;
}

/* ---------- 分野 ---------- */
const TOPICS = {
  rad: { name: '弧度法・一般角', desc: '度とラジアン、扇形、動径' },
  val: { name: '値・グラフ', desc: '一般角の三角関数の値、周期、平行移動' },
  add: { name: '加法定理・2倍角・半角', desc: '75° などの値、2倍角・半角の公式' },
  comp: { name: '合成', desc: 'a sinθ + b cosθ = r sin(θ + α)、最大・最小' },
  eq: { name: '方程式・不等式', desc: '単位円で解く、2θ、置き換え' },
};

// 加法定理などで使う、辺がすべて整数の直角三角形（対辺, 隣辺, 斜辺）
const TRIPLES = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25]];

/* ---------- ドリルの問題パターン ----------
   make() は { q, ans, unit?, hint, why, steps } を返す */
const GENS = [
  /* ===== 弧度法・一般角 ===== */
  { id: 'R1', t: 'rad', level: 1, title: '度をラジアンに', make() {
    const d = pick([30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360]);
    return {
      q: `${d}° を弧度法（ラジアン）で表せ。`,
      ans: piAns(d),
      hint: '180° = π を使って、π/180 をかけよう。',
      why: '度 → ラジアン：180° = π',
      steps: [`180° = π なので、${d}° = ${d} × ${frac('π', 180)} = ${piText(d)}`],
    };
  } },
  { id: 'R2', t: 'rad', level: 1, title: 'ラジアンを度に', make() {
    const d = pick([15, 30, 45, 60, 72, 90, 108, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330]);
    return {
      q: `${piText(d)} を度数法で表せ。`,
      ans: numAns(d, `${d}`), unit: '°',
      hint: 'π を 180° におきかえよう。',
      why: 'ラジアン → 度：π = 180°',
      steps: [`π = 180° なので、${piText(d)} = ${d}°`],
    };
  } },
  { id: 'R3', t: 'rad', level: 1, title: '扇形の弧の長さ・面積', make() {
    const r = pick([2, 3, 4, 6, 8]), d = pick([30, 45, 60, 90, 120, 135, 150]);
    const area = Math.random() < 0.5;
    const ans = area ? piAns((r * r * d) / 2) : piAns(r * d);
    return {
      q: `半径 ${r}、中心角 ${piText(d)} の扇形の${area ? '面積 S' : '弧の長さ l'} を求めよ。`,
      ans,
      hint: area ? 'S = ½r²θ（θ はラジアン）' : 'l = rθ（θ はラジアン）',
      why: '扇形 → 弧度法の公式 l = rθ、S = ½r²θ',
      steps: [area ? `S = ${frac(1, 2)} r²θ = ${frac(1, 2)} × ${r}² × ${piText(d)} = ${ans.html}` : `l = rθ = ${r} × ${piText(d)} = ${ans.html}`],
    };
  } },
  { id: 'R4', t: 'rad', level: 1, title: '一般角（動径の位置）', make() {
    const base = pick([30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330]);
    const n = pick([-2, -1, 1, 2]);
    const d = base + 360 * n;
    return {
      q: `${piText(d)} の動径を、θ = α + 2nπ（0 ≦ α < 2π、n は整数）の形で表すとき、α を求めよ。`,
      ans: piAns(base),
      hint: '2π（= 360°）を足したり引いたりして、0 以上 2π 未満にしよう。',
      why: '一般角 → 2π ずつ足し引きしても動径は同じ',
      steps: [`${piText(d)} = ${piText(base)} + 2π × (${n})`, `よって α = ${piText(base)}`],
    };
  } },

  /* ===== 値・グラフ ===== */
  { id: 'V1', t: 'val', level: 1, title: '一般角の三角関数の値', make() {
    let d, f;
    do { d = pick([30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]) + 360 * pick([-1, 0, 0, 1]); f = pick(['sin', 'cos', 'tan']); } while (!exact(f, d));
    const r = exact(f, d), x = exact('cos', d), y = exact('sin', d), base = mod360(d);
    return {
      q: `${f}${d < 0 ? `(${piText(d)})` : piText(d)} の値を求めよ。`,
      ans: rAns(r),
      hint: '単位円の上で、その角の動径がどこにくるかを考えよう。x 座標が cos、y 座標が sin。',
      why: '一般角の値 → 単位円の点の座標（必要なら 2π ずつ足し引き）',
      steps: [
        ...(base !== d ? [`${piText(d)} の動径は ${piText(base)} と同じ`] : []),
        `単位円で ${piText(base)} の点の座標は (${rhtml(x)}, ${rhtml(y)})`,
        `${f}θ = ${f === 'sin' ? 'y' : f === 'cos' ? 'x' : frac('y', 'x')} = ${rhtml(r)}`,
      ],
    };
  } },
  { id: 'V2', t: 'val', level: 1, title: '周期', make() {
    const f = pick(['sin', 'cos', 'tan']), k = pick([2, 3, 4, 6]);
    const base = f === 'tan' ? 180 : 360;
    return {
      q: `y = ${f} ${k}θ の周期を求めよ。（正の周期のうち最小のもの）`,
      ans: piAns(base / k),
      hint: `y = ${f}θ の周期は ${f === 'tan' ? 'π' : '2π'}。θ の係数で割ろう。`,
      why: '周期 → y = sin kθ、cos kθ は 2π/k、tan kθ は π/k',
      steps: [`y = ${f}θ の周期は ${f === 'tan' ? 'π' : '2π'}`, `θ が ${k} 倍になっているので、周期は ${frac(f === 'tan' ? 'π' : '2π', k)} = ${piText(base / k)}`],
    };
  } },
  { id: 'V3', t: 'val', level: 2, title: 'グラフの平行移動・最大最小', make() {
    const A = pick([1, 2, 3]), k = pick([1, 2, 3]), shiftDeg = pick([30, 45, 60, 90]), c = pick([-1, 0, 1, 2]);
    const f = pick(['sin', 'cos']);
    const inner = `${k === 1 ? '' : k}θ − ${piText(k * shiftDeg)}`;
    const cText = c === 0 ? '' : c > 0 ? ` + ${c}` : ` − ${-c}`;
    const fx = `y = ${A === 1 ? '' : A}${f}(${inner})${cText}`;
    const type = pick(['shift', 'max', 'min']);
    if (type === 'shift') {
      return {
        q: `${fx} のグラフは、y = ${A === 1 ? '' : A}${f} ${k === 1 ? '' : k}θ${cText} のグラフを θ 軸方向にどれだけ平行移動したものか。`,
        ans: piAns(shiftDeg),
        hint: `${k === 1 ? '' : k}θ − ${piText(k * shiftDeg)} = ${k === 1 ? '' : k}(θ − □) の形にくくり出そう。`,
        why: 'グラフの平行移動 → θ の係数でくくって、θ − p の形にする',
        steps: [`${inner} = ${k === 1 ? '' : k}(θ − ${piText(shiftDeg)})`, `よって θ 軸方向に ${piText(shiftDeg)} だけ平行移動したもの`],
      };
    }
    const ans = type === 'max' ? A + c : -A + c;
    return {
      q: `${fx} の${type === 'max' ? '最大値' : '最小値'}を求めよ。`,
      ans: numAns(ans, String(ans).replace('-', MINUS)),
      hint: `−1 ≦ ${f}(…) ≦ 1 を使おう。`,
      why: '最大・最小 → −1 ≦ sin(…) ≦ 1、−1 ≦ cos(…) ≦ 1',
      steps: [`−1 ≦ ${f}(${inner}) ≦ 1 なので、${MINUS}${A} ≦ ${A}${f}(${inner}) ≦ ${A}`, `${c === 0 ? '' : `${c > 0 ? c : MINUS + -c} を足して、`}${type === 'max' ? '最大値' : '最小値'}は ${String(ans).replace('-', MINUS)}`],
    };
  } },

  /* ===== 加法定理・2倍角・半角 ===== */
  { id: 'A1', t: 'add', level: 1, title: '加法定理で 15°・75° などの値', make() {
    const [target, a, b, op] = pick([[15, 45, 30, -1], [75, 45, 30, 1], [105, 60, 45, 1], [165, 120, 45, 1]]);
    const f = pick(['sin', 'cos', 'tan']);
    const ex = (g, d) => exact(g, d);
    if (f === 'tan') {
      const TAN = { 15: ['2 − ' + root(3), 2 - Math.sqrt(3)], 75: ['2 + ' + root(3), 2 + Math.sqrt(3)], 105: [MINUS + '2 − ' + root(3), -2 - Math.sqrt(3)], 165: [MINUS + '2 + ' + root(3), -2 + Math.sqrt(3)] };
      const ta = ex('tan', a), tb = ex('tan', b);
      return {
        q: `tan${target}° の値を求めよ。`,
        ans: numAns(TAN[target][1], TAN[target][0]),
        hint: `${target}° = ${a}° ${op > 0 ? '+' : '−'} ${b}° と分けて、tan の加法定理を使おう。`,
        why: '30°・45°・60° の和や差で表せる角 → 加法定理',
        steps: [
          `tan(α ${op > 0 ? '+' : '−'} β) = ${frac(`tanα ${op > 0 ? '+' : '−'} tanβ`, `1 ${op > 0 ? '−' : '+'} tanα tanβ`)}`,
          `tan${target}° = tan(${a}° ${op > 0 ? '+' : '−'} ${b}°) = ${frac(`${rhtml(ta)} ${op > 0 ? '+' : '−'} ${rhtml(tb)}`, `1 ${op > 0 ? '−' : '+'} ${rhtml(ta)} × ${rhtml(tb)}`)}`,
          `分母・分子を整理して有理化すると ${TAN[target][0]}`,
        ],
      };
    }
    let t1, t2, formula;
    if (f === 'sin') { t1 = rmul(ex('sin', a), ex('cos', b)); t2 = rmul(ex('cos', a), ex('sin', b)); if (op < 0) t2 = rneg(t2); formula = `sin(α ${op > 0 ? '+' : '−'} β) = sinα cosβ ${op > 0 ? '+' : '−'} cosα sinβ`; }
    else { t1 = rmul(ex('cos', a), ex('cos', b)); t2 = rmul(ex('sin', a), ex('sin', b)); if (op > 0) t2 = rneg(t2); formula = `cos(α ${op > 0 ? '+' : '−'} β) = cosα cosβ ${op > 0 ? '−' : '+'} sinα sinβ`; }
    const html = sumHtml(t1, t2);
    const g = f === 'sin' ? ['sin', 'cos', 'cos', 'sin'] : ['cos', 'cos', 'sin', 'sin'];
    const mid = f === 'sin' ? (op > 0 ? '+' : '−') : (op > 0 ? '−' : '+');
    return {
      q: `${f}${target}° の値を求めよ。`,
      ans: numAns(val(t1) + val(t2), html),
      hint: `${target}° = ${a}° ${op > 0 ? '+' : '−'} ${b}° と分けて、加法定理を使おう。`,
      why: '30°・45°・60° の和や差で表せる角 → 加法定理',
      steps: [
        formula,
        `${f}${target}° = ${g[0]}${a}° ${g[1]}${b}° ${mid} ${g[2]}${a}° ${g[3]}${b}° = ${rhtml(ex(g[0], a))} × ${rhtml(ex(g[1], b))} ${mid} ${rhtml(ex(g[2], a))} × ${rhtml(ex(g[3], b))}`,
        `= ${html}`,
      ],
    };
  } },
  { id: 'A2', t: 'add', level: 2, title: '加法定理（値が与えられたとき）', make() {
    const [o1, j1, h1] = pick(TRIPLES), [o2, j2, h2] = pick(TRIPLES);
    const sa = R(o1, h1), ca = R(j1, h1), sb = R(o2, h2), cb = R(j2, h2);
    const givenA = pick(['sin', 'cos']), givenB = pick(['sin', 'cos']);
    const ask = pick(['sin(α + β)', 'sin(α − β)', 'cos(α + β)', 'cos(α − β)']);
    const r = {
      'sin(α + β)': radd(rmul(sa, cb), rmul(ca, sb)), 'sin(α − β)': radd(rmul(sa, cb), rneg(rmul(ca, sb))),
      'cos(α + β)': radd(rmul(ca, cb), rneg(rmul(sa, sb))), 'cos(α − β)': radd(rmul(ca, cb), rmul(sa, sb)),
    }[ask];
    const formula = {
      'sin(α + β)': 'sinα cosβ + cosα sinβ', 'sin(α − β)': 'sinα cosβ − cosα sinβ',
      'cos(α + β)': 'cosα cosβ − sinα sinβ', 'cos(α − β)': 'cosα cosβ + sinα sinβ',
    }[ask];
    return {
      q: `α、β は鋭角で、${givenA}α = ${rhtml(givenA === 'sin' ? sa : ca)}、${givenB}β = ${rhtml(givenB === 'sin' ? sb : cb)} のとき、${ask} の値を求めよ。`,
      ans: rAns(r),
      hint: 'まず sin² + cos² = 1 から、足りない sin・cos を求めよう（鋭角なのでどちらも正）。',
      why: '和・差の角の三角関数 → 加法定理（足りない値は相互関係で求める）',
      steps: [
        `鋭角なので、sinα = ${rhtml(sa)}、cosα = ${rhtml(ca)}、sinβ = ${rhtml(sb)}、cosβ = ${rhtml(cb)}`,
        `${ask} = ${formula}`,
        `= ${rhtml(r)}`,
      ],
    };
  } },
  { id: 'A3', t: 'add', level: 1, title: '2倍角の公式', make() {
    const [o, j, h] = pick(TRIPLES);
    const obtuse = Math.random() < 0.5;
    const s = R(o, h), c = obtuse ? R(-j, h) : R(j, h);
    const ask = pick(['sin2θ', 'cos2θ', 'tan2θ']);
    const t = rdiv(s, c);
    const r = ask === 'sin2θ' ? rmul(R(2), rmul(s, c)) : ask === 'cos2θ' ? radd(R(1), rneg(rmul(R(2), rmul(s, s)))) : rdiv(rmul(R(2), t), radd(R(1), rneg(rmul(t, t))));
    const range = obtuse ? 'π/2 < θ < π' : '0 < θ < π/2';
    return {
      q: `${range} で sinθ = ${rhtml(s)} のとき、${ask} の値を求めよ。`,
      ans: rAns(r),
      hint: ask === 'cos2θ' ? 'cos2θ = 1 − 2sin²θ なら、sinθ だけで計算できる。' : 'まず cosθ を求めよう（θ の範囲で符号に注意）。',
      why: '2θ の三角関数 → 2倍角の公式',
      steps: [
        `cosθ = ${obtuse ? MINUS : ''}${root('1 − sin²θ')} = ${rhtml(c)}${obtuse ? '（π/2 < θ < π なので負）' : ''}`,
        ask === 'sin2θ' ? `sin2θ = 2 sinθ cosθ = 2 × ${rhtml(s)} × (${rhtml(c)}) = ${rhtml(r)}`
          : ask === 'cos2θ' ? `cos2θ = 1 − 2sin²θ = 1 − 2 × (${rhtml(s)})² = ${rhtml(r)}`
            : `tanθ = ${rhtml(t)}、tan2θ = ${frac('2tanθ', '1 − tan²θ')} = ${rhtml(r)}`,
      ],
    };
  } },
  { id: 'A4', t: 'add', level: 2, title: '半角の公式', make() {
    const [o, j, h] = pick(TRIPLES);
    const c = Math.random() < 0.5 ? R(j, h) : R(-j, h);
    const ask = pick(['sin', 'cos']);
    const sq = ask === 'sin' ? rmul(radd(R(1), rneg(c)), R(1, 2)) : rmul(radd(R(1), c), R(1, 2));
    const r = rsqrt(sq);
    return {
      q: `0 < θ < π で cosθ = ${rhtml(c)} のとき、${ask}${frac('θ', 2)} の値を求めよ。`,
      ans: rAns(r),
      hint: `${ask}²${frac('θ', 2)} = ${frac(`1 ${ask === 'sin' ? '−' : '+'} cosθ`, 2)} を使おう。θ/2 は 0 と π/2 の間。`,
      why: 'θ/2 の三角関数 → 半角の公式',
      steps: [
        `${ask}²${frac('θ', 2)} = ${frac(`1 ${ask === 'sin' ? '−' : '+'} cosθ`, 2)} = ${rhtml(sq)}`,
        `0 < ${frac('θ', 2)} < ${frac('π', 2)} なので ${ask}${frac('θ', 2)} > 0。よって ${ask}${frac('θ', 2)} = ${rhtml(r)}`,
      ],
    };
  } },

  /* ===== 合成 ===== */
  { id: 'C1', t: 'comp', level: 1, title: '三角関数の合成', make() {
    const p = compSetup();
    const askR = Math.random() < 0.5;
    return {
      q: `${p.expr} を r sin(θ + α) の形に表すとき、${askR ? 'r（r > 0）' : 'α（−π < α ≦ π）'} を求めよ。`,
      ans: askR ? rAns(p.r) : piAns(p.alpha),
      hint: '点 (a, b) =（sinθ の係数, cosθ の係数）を座標平面にとって、原点からの距離と角度を考えよう。',
      why: `a sinθ + b cosθ → 合成（r = ${root('a² + b²')}、点 (a, b) の角が α）`,
      steps: p.steps,
    };
  } },
  { id: 'C2', t: 'comp', level: 2, title: '合成して最大・最小', make() {
    const p = compSetup();
    const type = pick(['max', 'min', 'theta']);
    const thetaDeg = mod360(90 - p.alpha);
    const ans = type === 'max' ? rAns(p.r) : type === 'min' ? rAns(rneg(p.r)) : listAns([thetaDeg]);
    return {
      q: `0 ≦ θ < 2π のとき、y = ${p.expr} の${type === 'max' ? '最大値' : type === 'min' ? '最小値' : '最大値をとる θ'} を求めよ。`,
      ans,
      hint: 'まず r sin(θ + α) の形に合成しよう。',
      why: 'a sinθ + b cosθ の最大・最小 → 合成して −r ≦ y ≦ r',
      steps: [...p.steps, `−1 ≦ sin(θ${plusAngle(p.alpha)}) ≦ 1 なので、${MINUS}${rhtml(p.r)} ≦ y ≦ ${rhtml(p.r)}`,
        type === 'theta' ? `最大になるのは θ${plusAngle(p.alpha)} = ${frac('π', 2)} のときで、θ = ${piText(thetaDeg)}` : `${type === 'max' ? '最大値' : '最小値'}は ${ans.html}`],
    };
  } },

  /* ===== 方程式・不等式 ===== */
  { id: 'E1', t: 'eq', level: 1, title: '三角関数の方程式', make() {
    const [f, k] = pick([['sin', R(1, 2)], ['sin', R(-1, 2)], ['sin', R(1, 2, 3)], ['sin', R(-1, 2, 2)], ['cos', R(1, 2)], ['cos', R(-1, 2)], ['cos', R(1, 2, 2)], ['cos', R(-1, 2, 3)], ['tan', R(1)], ['tan', R(-1, 1, 3)], ['tan', R(1, 3, 3)], ['sin', R(-1)], ['cos', R(0)]]);
    const sol = solveDeg((t) => Math.abs(F[f](t) - val(k)) < 1e-9 && Math.abs(Math.cos(t)) + (f === 'tan' ? 0 : 1) > 1e-12, 15);
    const how = { sin: `単位円と直線 y = ${rhtml(k)} の交点`, cos: `単位円と直線 x = ${rhtml(k)} の交点`, tan: `原点と点 (1, ${rhtml(k)}) を通る直線と単位円の交点` }[f];
    return {
      q: `0 ≦ θ < 2π のとき、${f}θ = ${rhtml(k)} を解け。（解が2つ以上あるときは「π/6, 5π/6」のようにすべて答える）`,
      ans: listAns(sol),
      hint: '単位円をかいて、条件に合う点を探そう。0 ≦ θ < 2π では解が2つになることが多い。',
      why: '三角関数の方程式 → 単位円で条件に合う点を探す',
      steps: [`${how}を考える`, `θ = ${sol.map(piText).join('、')}`],
    };
  } },
  { id: 'E2', t: 'eq', level: 2, title: '2θ を含む方程式', make() {
    const [f, k] = pick([['sin', R(1, 2)], ['sin', R(1, 2, 3)], ['cos', R(1, 2)], ['cos', R(-1, 2)], ['sin', R(-1, 2, 2)], ['cos', R(0)]]);
    const sol = solveDeg((t) => Math.abs(F[f](2 * t) - val(k)) < 1e-9);
    const sol2 = solveDeg((t) => Math.abs(F[f](t) - val(k)) < 1e-9, 15).concat(solveDeg((t) => Math.abs(F[f](t) - val(k)) < 1e-9, 15).map((d) => d + 360));
    return {
      q: `0 ≦ θ < 2π のとき、${f}2θ = ${rhtml(k)} を解け。`,
      ans: listAns(sol),
      hint: '2θ = t とおくと、0 ≦ t < 4π。t の範囲が2倍になることに注意。',
      why: '2θ の方程式 → 2θ = t とおいて、範囲を 0 ≦ t < 4π にして解く',
      steps: [`2θ = t とおくと 0 ≦ t < 4π で、${f}t = ${rhtml(k)}`, `t = ${sol2.map(piText).join('、')}`, `θ = ${frac('t', 2)} = ${sol.map(piText).join('、')}`],
    };
  } },
  { id: 'E3', t: 'eq', level: 2, title: '三角関数の不等式', make() {
    const f = pick(['sin', 'cos']);
    const k = pick([R(1, 2), R(-1, 2), R(1, 2, 2), R(-1, 2, 2), R(1, 2, 3), R(-1, 2, 3)]);
    const op = pick(['>', '<', '≧', '≦']);
    const holds = (o) => (t) => { const v = F[f](t) - val(k); return o === '>' ? v > 1e-9 : o === '<' ? v < -1e-9 : o === '≧' ? v > -1e-9 : v < 1e-9; };
    const opp = { '>': '≦', '<': '≧', '≧': '<', '≦': '>' }[op];
    const strictFlip = { '>': '≧', '<': '≦', '≧': '>', '≦': '<' }[op];
    const correct = describe(holds(op));
    const cands = [correct, describe(holds(opp)), describe(holds(strictFlip))];
    // もう1つは、ちがう値の不等式の解（よくあるまちがい：境界の角をとりちがえる）
    const other = pick([R(1, 2), R(1, 2, 2), R(1, 2, 3)].filter((x) => Math.abs(val(x)) !== Math.abs(val(k))));
    const k2 = k.p < 0 ? rneg(other) : other;
    cands.push(describe((t) => { const v = F[f](t) - val(k2); return op === '>' ? v > 1e-9 : op === '<' ? v < -1e-9 : op === '≧' ? v > -1e-9 : v < 1e-9; }));
    const options = [...new Set(cands)];
    const order = options.map((_, i) => i).sort(() => Math.random() - 0.5);
    const shuffled = order.map((i) => options[i]);
    const ends = solveDeg((t) => Math.abs(F[f](t) - val(k)) < 1e-9, 15);
    return {
      q: `0 ≦ θ < 2π のとき、${f}θ ${op} ${rhtml(k)} を解け。正しいものを選べ。`,
      ans: { kind: 'choice', options: shuffled, correct: shuffled.indexOf(correct), html: correct },
      hint: `まず ${f}θ = ${rhtml(k)} となる θ を求め、単位円で${f === 'sin' ? '上下' : '左右'}のどちら側かを考えよう。`,
      why: '三角関数の不等式 → 単位円で、等号の角を境に条件を満たす範囲を読む',
      steps: [`${f}θ = ${rhtml(k)} となるのは θ = ${ends.map(piText).join('、')}`, `単位円で ${f === 'sin' ? 'y 座標' : 'x 座標'}が ${rhtml(k)} ${op.replace('≧', 'より大きいか等しい').replace('≦', 'より小さいか等しい').replace('>', 'より大きい').replace('<', 'より小さい')}部分を読むと、${correct}`],
    };
  } },
  { id: 'E4', t: 'eq', level: 2, title: '置き換えて2次方程式', make() {
    const f = pick(['sin', 'cos']);
    const r1 = pick([1, -1]) / 2, r2 = pick([1, -1, 0, 2, -2].filter((x) => x !== r1 * 2 && x !== -r1 * 2));
    // 2(t − r1)(t − r2) = 2t² − 2(r1 + r2)t + 2r1r2
    const b = -2 * (r1 + r2), c = 2 * r1 * r2;
    const term = (coef, s, first = false) => coef === 0 ? '' : `${coef < 0 ? ` ${MINUS} ` : first ? '' : ' + '}${Math.abs(coef) === 1 && s ? '' : Math.abs(coef)}${s}`;
    const poly = `2${f}²θ${term(b, `${f}θ`)}${term(c, '')} = 0`;
    const roots = [r1, r2].filter((x) => Math.abs(x) <= 1);
    const sol = [...new Set(roots.flatMap((v) => solveDeg((t) => Math.abs(F[f](t) - v) < 1e-9, 15)))].sort((x, y) => x - y);
    const rt = (v) => (Number.isInteger(v) ? String(v).replace('-', MINUS) : `${v < 0 ? MINUS : ''}${frac(1, 2)}`);
    const out = [r1, r2].filter((x) => Math.abs(x) > 1);
    return {
      q: `0 ≦ θ < 2π のとき、${poly} を解け。`,
      ans: listAns(sol),
      hint: `${f}θ = t とおくと t の2次方程式になる。−1 ≦ t ≦ 1 に注意。`,
      why: `${f}²θ と ${f}θ が混ざった式 → ${f}θ = t と置き換えて2次方程式（−1 ≦ t ≦ 1）`,
      steps: [
        `${f}θ = t とおくと、2t²${term(b, 't')}${term(c, '')} = 0、(2t ${r1 > 0 ? '−' : '+'} 1)(t ${r2 > 0 ? '−' : r2 < 0 ? '+' : ''}${r2 === 0 ? '' : ` ${Math.abs(r2)}`}) = 0 より t = ${rt(r1)}、${rt(r2)}`.replace('(t )', '(t)'),
        ...(out.length ? [`−1 ≦ t ≦ 1 なので t = ${out.map(rt).join('、')} は不適`] : []),
        `θ = ${sol.map(piText).join('、')}`,
      ],
    };
  } },
];

// 合成の問題：a sinθ + b cosθ で、r と α がきれいになるもの
function compSetup() {
  const [a0, b0, alpha] = pick([
    [R(1), R(1), 45], [R(1), R(1, 1, 3), 60], [R(1, 1, 3), R(1), 30], [R(1), R(-1), -45], [R(-1), R(1), 135],
    [R(1, 1, 3), R(-1), -30], [R(-1, 1, 3), R(1), 150], [R(1), R(-1, 1, 3), -60], [R(-1), R(1, 1, 3), 120], [R(-1), R(-1), -135],
  ]);
  const k = pick([1, 2]);
  const a = rmul(R(k), a0), b = rmul(R(k), b0);
  const r = R(1, 1, Math.round(val(a) ** 2 + val(b) ** 2));
  const coef = (x, first) => `${x.p < 0 ? (first ? MINUS : ` ${MINUS} `) : first ? '' : ' + '}${x.m === 1 && Math.abs(x.p) === 1 ? '' : numPart(x)}`;
  const expr = `${coef(a, true)}sinθ${coef(b, false)}cosθ`;
  return {
    a, b, r, alpha, expr,
    steps: [
      `r = ${root('a² + b²')} = ${root(`(${rhtml(a)})² + (${rhtml(b)})²`)} = ${rhtml(r)}`,
      `cosα = ${frac('a', 'r')} = ${rhtml(rdiv(a, r))}、sinα = ${frac('b', 'r')} = ${rhtml(rdiv(b, r))} より α = ${piText(alpha)}`,
      `${expr} = ${rhtml(r)} sin(θ${plusAngle(alpha)})`,
    ],
  };
}

// 不等式の解（0 ≦ θ < 2π で条件を満たす範囲）を、区間を並べた文で表す
function describe(test) {
  const N = 1440, ok = [];
  for (let i = 0; i < N; i++) ok.push(test(radOf(i / 4)));
  const parts = [];
  let i = 0;
  while (i < N) {
    if (!ok[i]) { i++; continue; }
    let j = i;
    while (j + 1 < N && ok[j + 1]) j++;
    parts.push([i, j]);
    i = j + 1;
  }
  if (!parts.length) return '解なし';
  if (parts.length === 1 && parts[0][0] === 0 && parts[0][1] === N - 1) return '0 ≦ θ < 2π（すべて）';
  // 1つの点だけのときは θ = … の形にする
  return parts.map(([s, e]) => {
    if (s === e) return `θ = ${piText(s / 4)}`;
    const a = boundary(test, s, -1), b = boundary(test, e, 1);
    const lo = a.deg === 0 && a.closed ? '0 ≦ θ' : `${piText(a.deg)} ${a.closed ? '≦' : '<'} θ`;
    const hi = b.deg === 360 ? '< 2π' : `${b.closed ? '≦' : '<'} ${piText(b.deg)}`;
    return `${lo} ${hi}`;
  }).join('、');
}
// 区間の端の角度と、端を含むかどうかを調べる（dir: −1 なら左端、1 なら右端）
function boundary(test, idx, dir) {
  if (dir > 0 && idx === 1439) return { deg: 360, closed: false };
  if (dir < 0 && idx === 0) return { deg: 0, closed: true };
  // 端の角度は 15° の倍数なので、近くの 15° の倍数を探す
  const d = idx / 4;
  const cand = Math.round(d / 15) * 15;
  const closed = test(radOf(cand));
  return { deg: cand, closed };
}

/* ---------- まとめ（ガイドとプリントで共用） ---------- */
const WHICH = [
  ['度とラジアンの変換', '180° = π を使う'],
  ['扇形の弧の長さ・面積', 'l = rθ、S = ½r²θ（θ はラジアン）'],
  ['2π より大きい角、負の角', '2π ずつ足し引きして 0 〜 2π にしてから単位円'],
  ['15°・75°・105° などの値', '30°・45°・60° の和・差にして<b>加法定理</b>'],
  ['sin2θ・cos2θ（角が2倍）', '<b>2倍角の公式</b>'],
  ['θ/2 の値、sin²θ・cos²θ の次数を下げたい', '<b>半角の公式</b>'],
  ['a sinθ + b cosθ（同じ角の sin と cos の和）', '<b>合成</b>して r sin(θ + α)'],
  ['sin²θ と sinθ が混ざった方程式・最大最小', 'sinθ = t と<b>置き換え</b>て2次関数（−1 ≦ t ≦ 1）'],
  ['cos2θ と sinθ（または cosθ）が混ざった式', '<b>2倍角</b>で sinθ（cosθ）だけにそろえて置き換え'],
  ['sin2θ = k などの方程式', '2θ = t とおき、t の範囲を2倍にして解く'],
];

const PITFALLS = [
  '弧度法の公式 l = rθ、S = ½r²θ は、θ をラジアンで使う',
  '0 ≦ θ < 2π では、sinθ = k や cosθ = k の解はふつう2つある',
  'sin(α + β) は sinα + sinβ ではない。加法定理を使う',
  'cos2θ の公式は3つ（cos²θ − sin²θ、1 − 2sin²θ、2cos²θ − 1）。使う文字に合わせて選ぶ',
  '合成の α は、点 (sinθ の係数, cosθ の係数) の角。cos と sin を逆にしない',
  '置き換えた t には −1 ≦ t ≦ 1 の条件がつく',
  '2θ の方程式は、2θ の範囲（0 ≦ 2θ < 4π）で解いてから 2 で割る',
  '不等式は、等号のときの角を境に、単位円で範囲を読む。等号を含むかに注意',
];

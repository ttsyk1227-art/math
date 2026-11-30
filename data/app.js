'use strict';

/* data.js（計算・図・GENS などの道具）を先に読み込むこと */

const $ = (sel, el = document) => el.querySelector(sel);

/* ---------- 記録（この端末のブラウザに保存） ---------- */
const STORE = 'data-lab-v1';
function loadStats() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function addStat(key, ok) {
  const s = loadStats();
  const t = s[key] || { ok: 0, all: 0 };
  t.all += 1;
  if (ok) t.ok += 1;
  s[key] = t;
  try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* 保存できない環境では記録しない */ }
}

// 入力されたデータを数の並びとして読む（スペース・カンマ・改行・タブ区切り、全角も可）
function parseNums(text) {
  const parts = text
    .replace(/[０-９．－−]/g, (c) => ({ '．': '.', '－': '-', '−': '-' }[c] ?? String.fromCharCode(c.charCodeAt(0) - 0xfee0)))
    .split(/[\s,、，;；]+/).filter(Boolean);
  const nums = [], bad = [];
  for (const p of parts) { const v = Number(p); if (p !== '' && Number.isFinite(v)) nums.push(v); else bad.push(p); }
  return { nums, bad };
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const statBox = (label, value) => `<div><b>${label}</b><span>${value}</span></div>`;

/* ---------- 公式まとめ ---------- */
$('#which').innerHTML = `<tr><th>知りたいこと</th><th>使う値・グラフ</th></tr>${WHICH.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}`;
$('#pitfalls-list').innerHTML = PITFALLS.map((p) => `<li>${p}</li>`).join('');

/* ---------- データを入れて分析 ---------- */
document.querySelectorAll('input[name="an-mode"]').forEach((el) => el.addEventListener('change', () => {
  const m = $('input[name="an-mode"]:checked').value;
  $('#an-one').hidden = m !== 'one';
  $('#an-groups').hidden = m !== 'groups';
  $('#an-two').hidden = m !== 'two';
}));

// 例のデータ（架空）
const SAMPLES_ONE = [
  ['小テスト（10点満点・20人）', [7, 8, 5, 9, 6, 7, 10, 4, 8, 7, 6, 9, 7, 5, 8, 3, 7, 9, 6, 8]],
  ['数学のテスト（100点満点・15人）', [62, 75, 48, 88, 70, 55, 93, 67, 81, 59, 72, 40, 85, 66, 78]],
  ['通学時間（分・12人、外れ値あり）', [12, 15, 18, 20, 22, 25, 25, 28, 30, 35, 40, 95]],
];
$('#one-samples').innerHTML = SAMPLES_ONE.map(([t], i) => `<button type="button" class="chip sample" data-i="${i}">${t}</button>`).join('');
$('#one-samples').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  $('#one-data').value = SAMPLES_ONE[Number(b.dataset.i)][1].join(' ');
  renderOne();
});

// 小さい順に並べ、Q₁・Q₂・Q₃ にあたる値に色をつける
function sortedHtml(a) {
  const q = quartiles(a), n = q.n, half = Math.floor(n / 2);
  const out = new Set(outlierInfo(a).out);
  const mid = (arr) => (arr.length % 2 ? [(arr.length - 1) / 2] : [arr.length / 2 - 1, arr.length / 2]);
  const chips = (arr, cls) => { const m = mid(arr); return arr.map((v, i) => `<span class="v${m.includes(i) ? ' ' + cls : ''}${out.has(v) ? ' out' : ''}">${fmt(v)}</span>`).join(''); };
  const left = chips(q.lower, 'q1'), right = chips(q.upper, 'q3');
  const center = n % 2 ? `<span class="sep">｜</span><span class="v q2">${fmt(q.s[half])}</span><span class="sep">｜</span>` : '<span class="sep">｜</span>';
  return `<p class="sorted">${left}${center}${right}</p>
    <p class="legend"><span>枠の色：<b style="color:var(--accent)">Q₁・Q₃ を求める値</b>、<b style="color:var(--c-sin)">中央値</b>${out.size ? '、赤字は外れ値' : ''}</span></p>`;
}

function renderOne() {
  const { nums: a, bad } = parseNums($('#one-data').value);
  const box = $('#one-result');
  if (a.length < 2) { box.innerHTML = `<div class="panel"><p class="msg-warn">数値を2つ以上入力してください。${bad.length ? `（読めなかったもの：${esc(bad.slice(0, 5).join(' '))}）` : ''}</p></div>`; return; }
  const q = quartiles(a), o = outlierInfo(a), m = mean(a), v = variance(a), md = modes(a);
  const range = axisRange(q.min, q.max);
  const w0 = niceStep(q.max - q.min || 1, 6);
  box.innerHTML = `
    ${bad.length ? `<p class="msg-warn">数値として読めないものは除きました：${esc(bad.slice(0, 5).join(' '))}</p>` : ''}
    <div class="panel"><h3>代表値とちらばり</h3><div class="stats">
      ${statBox('データの個数', a.length)}${statBox('合計', fmt(sum(a)))}${statBox('平均値', fmt(m))}${statBox('中央値', fmt(q.q2))}
      ${statBox('最頻値', md.length ? md.map((x) => fmt(x)).join(', ') : 'なし（同じ値がない）')}
      ${statBox('最小値', fmt(q.min))}${statBox('第1四分位数 Q₁', fmt(q.q1))}${statBox('第3四分位数 Q₃', fmt(q.q3))}${statBox('最大値', fmt(q.max))}
      ${statBox('範囲', fmt(q.max - q.min))}${statBox('四分位範囲', fmt(q.q3 - q.q1))}${statBox('分散', fmt(v))}${statBox('標準偏差', fmt(Math.sqrt(v)))}
      ${statBox('外れ値', o.out.length ? o.out.map((x) => fmt(x)).join(', ') : 'なし')}
    </div><p class="lab-note">値は小数第3位までで四捨五入しています。外れ値の基準：${fmt(o.lo)} より小さい、または ${fmt(o.hi)} より大きい値。</p></div>
    <div class="panel"><h3>小さい順に並べる（四分位数の求め方）</h3>${sortedHtml(a)}
      <p class="lab-note">${q.n % 2 ? `個数が奇数（${q.n}個）なので、中央値 ${fmt(q.q2)} を除いて前半・後半に分けています。` : `個数が偶数（${q.n}個）なので、半分ずつ前半・後半に分けています。`}</p></div>
    <div class="panel"><h3>ドットプロットと箱ひげ図</h3>
      ${dotPlotSVG(a, { range, marks: { 'mean-l': m, 'med-l': q.q2 } })}
      ${boxPlotSVG([{ data: a }], { range })}
      <p class="legend"><span><i style="background:var(--c-tan)"></i>平均値（▲）</span><span><i style="background:var(--c-sin)"></i>中央値</span><span>○ 外れ値</span></p></div>
    <div class="panel"><h3>度数分布表とヒストグラム</h3>
      <div class="row-ctrl"><label>階級の幅 <input type="number" id="cls-w" value="${w0}" min="0" step="any"></label><label>最初の階級のはじめ <input type="number" id="cls-s" value="${Math.floor(q.min / w0) * w0}" step="any"></label></div>
      <div id="hist-box"></div></div>
    <div class="panel"><h3>分散と標準偏差の計算</h3>
      <details class="more"><summary>偏差の表を見る</summary><div class="table-wrap"><table class="calc">
        <tr><th>x</th><th>偏差 x − x̄</th><th>偏差の2乗</th></tr>
        ${a.map((x) => `<tr><td>${fmt(x)}</td><td>${fmt(x - m)}</td><td>${fmt((x - m) ** 2)}</td></tr>`).join('')}
        <tr class="total"><th>合計</th><td>${fmt(sum(a.map((x) => x - m)))}</td><td>${fmt(sum(a.map((x) => (x - m) ** 2)))}</td></tr>
      </table></div></details>
      <p>平均値 x̄ = ${frac(fmt(sum(a)), a.length)} = ${fmt(m)}</p>
      <p>分散 = ${frac('偏差の2乗の合計', '個数')} = ${frac(fmt(sum(a.map((x) => (x - m) ** 2))), a.length)} = ${fmt(v)}</p>
      <p>標準偏差 = ${root('分散')} = ${root(fmt(v))} ≈ ${fmt(Math.sqrt(v))}</p></div>`;
  const drawHist = () => {
    const w = Number($('#cls-w').value), st = Number($('#cls-s').value);
    if (!(w > 0) || !Number.isFinite(st) || st > q.min || (q.max - st) / w > 60) { $('#hist-box').innerHTML = '<p class="msg-warn">階級の幅は正の数、最初の階級のはじめは最小値以下にしてください。</p>'; return; }
    const rows = freqTable(a, w, st);
    $('#hist-box').innerHTML = `${histogramSVG(rows)}<div class="table-wrap"><table class="calc">
      <tr><th>階級</th><th>階級値</th><th>度数</th><th>相対度数</th><th>累積度数</th></tr>
      ${rows.map((r) => `<tr><td style="text-align:left">${fmt(r.a)} 以上 ${fmt(r.b)} 未満</td><td>${fmt(r.mid)}</td><td>${r.f}</td><td>${fmt(r.rel, 2)}</td><td>${r.cum}</td></tr>`).join('')}
      <tr class="total"><th>合計</th><td></td><td>${a.length}</td><td>1</td><td></td></tr></table></div>
      <p class="lab-note">度数分布表から求めた平均値（階級値 × 度数の合計 ÷ 個数）：${fmt(sum(rows.map((r) => r.mid * r.f)) / a.length)}（もとのデータの平均値 ${fmt(m)} と少しちがうことがあります）</p>`;
  };
  $('#cls-w').addEventListener('input', drawHist);
  $('#cls-s').addEventListener('input', drawHist);
  drawHist();
}
$('#one-data').addEventListener('input', renderOne);

// グループ比較
$('#group-inputs').innerHTML = [1, 2, 3].map((i) => `<label>グループ${i}の名前<input type="text" id="g${i}-name" value="${['A組', 'B組', 'C組'][i - 1]}"><textarea class="datain" id="g${i}-data" spellcheck="false" placeholder="データ（空欄なら使わない）"></textarea></label>`).join('');
function renderGroups() {
  const groups = [1, 2, 3].map((i) => ({ name: $(`#g${i}-name`).value.trim() || `グループ${i}`, data: parseNums($(`#g${i}-data`).value).nums })).filter((g) => g.data.length >= 2);
  const box = $('#groups-result');
  if (!groups.length) { box.innerHTML = '<div class="panel"><p class="msg-warn">2つ以上の数値が入ったグループを1つ以上入力してください。</p></div>'; return; }
  const all = groups.flatMap((g) => g.data);
  const range = axisRange(Math.min(...all), Math.max(...all));
  const nameW = Math.max(40, ...groups.map((g) => g.name.length * 13 + 12));
  box.innerHTML = `<div class="panel"><h3>箱ひげ図でくらべる</h3>${boxPlotSVG(groups.map((g) => ({ name: esc(g.name), data: g.data })), { range, labelW: Math.min(120, nameW) })}
    <p class="legend"><span>▲ 平均値</span><span>○ 外れ値</span></p>
    <div class="table-wrap"><table class="calc"><tr><th></th>${groups.map((g) => `<th>${esc(g.name)}</th>`).join('')}</tr>
    ${[['個数', (a) => a.length], ['平均値', mean], ['最小値', (a) => quartiles(a).min], ['Q₁', (a) => quartiles(a).q1], ['中央値', median], ['Q₃', (a) => quartiles(a).q3], ['最大値', (a) => quartiles(a).max],
      ['範囲', (a) => quartiles(a).max - quartiles(a).min], ['四分位範囲', (a) => quartiles(a).q3 - quartiles(a).q1], ['標準偏差', sd]]
      .map(([t, f]) => `<tr><th>${t}</th>${groups.map((g) => `<td>${fmt(f(g.data))}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
}
[1, 2, 3].forEach((i) => { $(`#g${i}-data`).addEventListener('input', renderGroups); $(`#g${i}-name`).addEventListener('input', renderGroups); });
$('#group-sample').addEventListener('click', () => {
  $('#g1-data').value = '72 65 80 58 90 77 69 84 61 75 88 70 66 79 73';
  $('#g2-data').value = '55 95 40 82 68 100 35 77 60 90 48 85 72 30 88';
  $('#g3-data').value = '62 68 71 59 74 66 70 64 73 61 69 75 67 63 72';
  renderGroups();
});

// 2つのデータ（相関）
const SAMPLES_TWO = [
  ['勉強時間（分）とテストの得点（15人）', '勉強時間', '得点', [30, 45, 60, 20, 90, 75, 50, 40, 100, 65, 80, 55, 35, 70, 85], [52, 58, 66, 45, 85, 74, 63, 55, 88, 70, 79, 64, 50, 72, 81]],
  ['睡眠時間とスマホの利用時間（12人・時間）', '睡眠', 'スマホ', [6, 7, 8, 5, 6.5, 7.5, 9, 5.5, 8.5, 7, 6, 8], [4, 3, 2, 5, 3.5, 2.5, 1.5, 4.5, 2, 3, 4, 2.5]],
  ['出席番号と身長（10人・cm）', '番号', '身長', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [158, 171, 163, 149, 175, 160, 166, 152, 169, 161]],
];
$('#two-samples').innerHTML = SAMPLES_TWO.map(([t], i) => `<button type="button" class="chip sample" data-i="${i}">${t}</button>`).join('');
$('#two-samples').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  const [, xn, yn, x, y] = SAMPLES_TWO[Number(b.dataset.i)];
  $('#x-name').value = xn; $('#y-name').value = yn;
  $('#x-data').value = x.join('\n'); $('#y-data').value = y.join('\n');
  renderTwo();
});
function renderTwo() {
  const x = parseNums($('#x-data').value).nums, y = parseNums($('#y-data').value).nums;
  const xn = esc($('#x-name').value.trim() || 'x'), yn = esc($('#y-name').value.trim() || 'y');
  const box = $('#two-result');
  if (x.length < 2 || x.length !== y.length) { box.innerHTML = `<div class="panel"><p class="msg-warn">x と y に、同じ個数（2個以上）の数値を入力してください。（今は x が ${x.length}個、y が ${y.length}個）</p></div>`; return; }
  const mx = mean(x), my = mean(y), sx = sd(x), sy = sd(y), c = cov(x, y);
  const r = sx && sy ? c / (sx * sy) : NaN;
  const dx = x.map((v) => v - mx), dy = y.map((v) => v - my);
  box.innerHTML = `<div class="panel"><h3>散布図</h3>${scatterSVG(x, y, { xName: xn, yName: yn })}
      <p class="legend"><span><i style="background:var(--c-tan)"></i>平均値の線（x̄・ȳ）</span></p>
      <div class="stats">${statBox(`${xn} の平均値`, fmt(mx))}${statBox(`${yn} の平均値`, fmt(my))}${statBox(`${xn} の標準偏差`, fmt(sx))}${statBox(`${yn} の標準偏差`, fmt(sy))}
        ${statBox('共分散', fmt(c))}${statBox('相関係数 r', fmt(r))}</div>
      <p class="big-num" style="margin-top:10px">r ≈ ${fmt(r, 3)}　<span style="font-size:1rem">→ ${Number.isFinite(r) ? corrWords(r) : '計算できません（ちらばりが 0）'}</span></p>
      <p class="lab-note">相関係数は「関係の強さ」を表すもので、一方が原因でもう一方が変わる（因果関係がある）とは限りません。</p></div>
    <div class="panel"><h3>相関係数の計算</h3>
      <details class="more"><summary>偏差の表を見る</summary><div class="table-wrap"><table class="calc">
        <tr><th>${xn}</th><th>${yn}</th><th>x − x̄</th><th>y − ȳ</th><th>(x − x̄)²</th><th>(y − ȳ)²</th><th>(x − x̄)(y − ȳ)</th></tr>
        ${x.map((v, i) => `<tr><td>${fmt(v)}</td><td>${fmt(y[i])}</td><td>${fmt(dx[i])}</td><td>${fmt(dy[i])}</td><td>${fmt(dx[i] ** 2)}</td><td>${fmt(dy[i] ** 2)}</td><td>${fmt(dx[i] * dy[i])}</td></tr>`).join('')}
        <tr class="total"><th>合計</th><td></td><td></td><td>${fmt(sum(dx))}</td><td>${fmt(sum(dy))}</td><td>${fmt(sum(dx.map((d) => d * d)))}</td><td>${fmt(sum(dy.map((d) => d * d)))}</td><td>${fmt(sum(dx.map((d, i) => d * dy[i])))}</td></tr>
      </table></div></details>
      <p>共分散 = ${frac(fmt(sum(dx.map((d, i) => d * dy[i]))), x.length)} = ${fmt(c)}</p>
      <p>相関係数 r = ${frac('共分散', `${xn}の標準偏差 × ${yn}の標準偏差`)} = ${frac(fmt(c), `${fmt(sx)} × ${fmt(sy)}`)} ≈ ${fmt(r, 3)}</p></div>`;
}
['x-data', 'y-data', 'x-name', 'y-name'].forEach((id) => $('#' + id).addEventListener('input', renderTwo));

/* ---------- 動かして確かめる ---------- */
document.querySelectorAll('input[name="lab-mode"]').forEach((el) => el.addEventListener('change', () => {
  const m = $('input[name="lab-mode"]:checked').value;
  for (const k of ['mm', 'hb', 'cr', 'tf', 'ht']) $('#lab-' + k).hidden = k !== m;
}));

// 平均値と中央値（点をドラッグ）
(function labMeanMedian() {
  const START = [35, 42, 48, 50, 55, 58, 62, 66, 71];
  let vals = [...START];
  const W = 460, H = 120, L = 16, R = W - 16, base = 70;
  const X = (v) => L + (v / 100) * (R - L);
  function draw() {
    const m = mean(vals), md = median(vals);
    let g = `<line x1="${X(m)}" y1="10" x2="${X(m)}" y2="${base + 6}" class="ch-mark ch-mean-l"/><text x="${X(m)}" y="9" text-anchor="middle" class="ch-tick">平均 ${fmt(m, 1)}</text>
      <line x1="${X(md)}" y1="20" x2="${X(md)}" y2="${base + 6}" class="ch-mark ch-med-l"/><text x="${X(md)}" y="${base + 40}" text-anchor="middle" class="ch-tick">中央値 ${fmt(md, 1)}</text>`;
    vals.forEach((v, i) => { g += `<circle cx="${X(v)}" cy="${base - 8}" r="9" class="ch-drag" data-i="${i}"/>`; });
    g += xAxis(X, 0, 100, 10, base + 4, W);
    $('#mm-chart').innerHTML = `<svg class="chart" id="mm-svg" viewBox="0 0 ${W} ${H}" style="touch-action:none" role="img" aria-label="動かせる点">${g}</svg>`;
    $('#mm-stats').innerHTML = statBox('平均値', fmt(m, 2)) + statBox('中央値', fmt(md, 2)) + statBox('平均値 − 中央値', fmt(m - md, 2));
  }
  let drag = null;
  $('#mm-chart').addEventListener('pointerdown', (e) => {
    const c = e.target.closest('[data-i]');
    if (!c) return;
    drag = Number(c.dataset.i);
    e.target.closest('svg').setPointerCapture(e.pointerId);
  });
  $('#mm-chart').addEventListener('pointermove', (e) => {
    if (drag === null) return;
    const svg = $('#mm-svg'), pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    vals[drag] = Math.max(0, Math.min(100, Math.round(((p.x - L) / (R - L)) * 100)));
    draw();
  });
  $('#mm-chart').addEventListener('pointerup', () => { drag = null; });
  $('#mm-out').addEventListener('click', () => { vals = [...START]; vals[vals.length - 1] = 100; vals[vals.length - 2] = 98; draw(); });
  $('#mm-reset').addEventListener('click', () => { vals = [...START]; draw(); });
  draw();
})();

// ヒストグラムと箱ひげ図
(function labHistBox() {
  let shape = 'sym';
  $('#hb-shapes').innerHTML = Object.entries(SHAPES).map(([k, v], i) => `<label class="chip"><input type="radio" name="hb-shape" value="${k}"${i === 0 ? ' checked' : ''}>${v.name}</label>`).join('');
  function draw() {
    const d = clampData(SHAPES[shape].make(60), 0, 100);
    const rows = freqTable(d, 10, 0);
    const m = mean(d), md = median(d);
    $('#hb-chart').innerHTML = histogramSVG(rows, { range: { lo: 0, hi: 100, step: 10 } }) + boxPlotSVG([{ data: d }], { range: { lo: 0, hi: 100, step: 10 }, labelW: 34 });
    const NOTE = {
      sym: '左右対称に近いと、平均値と中央値は近くなる。',
      right: '右にすそが長いと、平均値は中央値より大きくなりやすい（大きい値に引っぱられる）。',
      left: '左にすそが長いと、平均値は中央値より小さくなりやすい（小さい値に引っぱられる）。',
      flat: '平らな分布では、箱（Q₁〜Q₃）が全体の真ん中半分に広がり、ひげと箱の長さが同じくらいになる。',
      two: '山が2つあっても、箱ひげ図ではそれが分からない。ヒストグラムといっしょに見ることが大切。',
    };
    $('#hb-note').textContent = `平均値 ${fmt(m, 1)}、中央値 ${fmt(md, 1)}。${NOTE[shape]}`;
  }
  $('#hb-shapes').addEventListener('change', () => { shape = $('input[name="hb-shape"]:checked').value; draw(); });
  $('#hb-new').addEventListener('click', draw);
  draw();
})();

// 相関係数あて
(function labCorr() {
  const C = [-0.9, -0.5, 0, 0.5, 0.9];
  let target, actual, done, ok = 0, all = 0;
  function next() {
    target = pick(C);
    let d; do { d = correlated(40, target); } while (Math.abs(corr(d.x, d.y) - target) > 0.08);
    actual = corr(d.x, d.y); done = false;
    $('#cr-chart').innerHTML = scatterSVG(d.x, d.y, { means: false, W: 400, H: 280 });
    $('#cr-choices').innerHTML = C.map((c) => `<button type="button" class="btn choice" data-c="${c}">r ≈ ${fmt(c)}</button>`).join('');
    $('#cr-note').textContent = '';
  }
  $('#cr-choices').addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (!b || done) return;
    done = true; all++;
    const right = Number(b.dataset.c) === target;
    if (right) ok++;
    document.querySelectorAll('#cr-choices .choice').forEach((x) => { x.disabled = true; if (Number(x.dataset.c) === target) x.classList.add('correct'); else if (x === b) x.classList.add('wrong'); });
    $('#cr-ok').textContent = ok; $('#cr-all').textContent = all;
    $('#cr-note').textContent = `${right ? '正解！' : '残念。'}この散布図の相関係数は ${fmt(actual, 2)}（${corrWords(actual)}）。`;
  });
  $('#cr-next').addEventListener('click', next);
  next();
})();

// 変量の変換
(function labTransform() {
  const X0 = [52, 48, 60, 55, 45, 58, 50, 62, 47, 53];
  function draw() {
    const a = Number($('#tf-a').value), b = Number($('#tf-b').value);
    const y = X0.map((x) => a * x + b);
    $('#tf-a-t').textContent = fmt(a); $('#tf-b-t').textContent = fmt(b);
    const all = [...X0, ...y], range = axisRange(Math.min(...all), Math.max(...all));
    $('#tf-chart').innerHTML = `<p class="lab-note" style="margin:0">x（もとのデータ）</p>${dotPlotSVG(X0, { range, marks: { 'mean-l': mean(X0) } })}
      <p class="lab-note" style="margin:0">y = ${fmt(a)}x ${b >= 0 ? '+' : MINUS} ${Math.abs(b)}</p>${dotPlotSVG(y, { range, marks: { 'mean-l': mean(y) } })}`;
    $('#tf-table').innerHTML = `<tr><th></th><th>x</th><th>y</th><th>公式で計算すると</th></tr>
      <tr><th>平均値</th><td>${fmt(mean(X0))}</td><td>${fmt(mean(y))}</td><td style="text-align:left">a x̄ + b = ${fmt(a)} × ${fmt(mean(X0))} ${b >= 0 ? '+' : MINUS} ${Math.abs(b)} = ${fmt(a * mean(X0) + b)}</td></tr>
      <tr><th>分散</th><td>${fmt(variance(X0))}</td><td>${fmt(variance(y))}</td><td style="text-align:left">a² sₓ² = ${fmt(a * a)} × ${fmt(variance(X0))} = ${fmt(a * a * variance(X0))}</td></tr>
      <tr><th>標準偏差</th><td>${fmt(sd(X0))}</td><td>${fmt(sd(y))}</td><td style="text-align:left">|a| sₓ = ${fmt(Math.abs(a))} × ${fmt(sd(X0))} = ${fmt(Math.abs(a) * sd(X0))}</td></tr>`;
  }
  $('#tf-a').addEventListener('input', draw);
  $('#tf-b').addEventListener('input', draw);
  draw();
})();

// 仮説検定のシミュレーション
(function labTest() {
  function run() {
    const n = Math.max(5, Math.min(100, Math.round(Number($('#ht-n').value) || 30)));
    const k = Math.max(0, Math.min(n, Math.round(Number($('#ht-k').value) || 0)));
    const alpha = Number($('#ht-alpha').value);
    const counts = Array(n + 1).fill(0);
    for (let t = 0; t < 1000; t++) { let h = 0; for (let i = 0; i < n; i++) if (Math.random() < 0.5) h++; counts[h]++; }
    const over = sum(counts.slice(k)), pSim = over / 1000, pExact = binomTail(n, k);
    // 棒グラフ：k 回以上の棒を赤くする
    const W = 460, H = 210, L = 36, R = W - 12, T = 12, B = H - 28;
    const lo = 0, hi = n + 1, X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
    const maxC = Math.max(...counts), step = niceStep(maxC, 4), top = Math.ceil(maxC / step) * step, Y = (c) => B - (c / top) * (B - T);
    let g = '';
    for (let c = 0; c <= top + 1e-9; c += step) g += `<line x1="${L}" y1="${Y(c)}" x2="${R}" y2="${Y(c)}" class="ch-grid"/><text x="${L - 6}" y="${Y(c) + 4}" text-anchor="end" class="ch-tick">${c}</text>`;
    counts.forEach((c, i) => { if (c) g += `<rect x="${X(i) + 0.5}" y="${Y(c)}" width="${Math.max(1, X(i + 1) - X(i) - 1)}" height="${B - Y(c)}" class="ch-bar${i >= k ? ' hi' : ''}"/>`; });
    const ts = niceStep(n, 8);
    for (let v = 0; v <= n; v += ts) g += `<text x="${X(v) + (X(1) - X(0)) / 2}" y="${B + 16}" text-anchor="middle" class="ch-tick">${v}</text>`;
    g += `<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" class="ch-axis"/>`;
    $('#ht-chart').innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="表の回数のヒストグラム">${g}</svg><p class="legend"><span>横：表が出た回数　縦：1000回のうち何回あったか　<b style="color:var(--c-sin)">赤</b>：${k}回以上</span></p>`;
    const reject = pSim <= alpha;
    $('#ht-result').innerHTML = `<div class="stats">${statBox(`${k}回以上表が出た回数`, `${over} / 1000`)}${statBox('シミュレーションでの確率', `${fmt(pSim * 100, 1)}%`)}${statBox('（参考）計算した確率', `${fmt(pExact * 100, 2)}%`)}</div>
      <div class="verdict-box ${reject ? 'rej' : 'keep'}"><b>${reject ? `${fmt(alpha * 100)}% 以下なので、「コインは公正」という仮説は正しくないと判断する（表が出やすいと考えられる）。`
        : `${fmt(alpha * 100)}% より大きいので、偶然でも起こりうる。「コインは公正」という仮説が正しくないとは言えない。`}</b>
        <br><span class="lab-note">「正しくないとは言えない」は「公正だと証明された」という意味ではありません。シミュレーションは毎回少し結果が変わります。</span></div>`;
  }
  $('#ht-run').addEventListener('click', run);
  run();
})();

/* ---------- ドリル ---------- */
$('#drill-topics').innerHTML = Object.entries(TOPICS).map(([k, v]) => `<label class="chip"><input type="checkbox" value="${k}" checked>${v.name}</label>`).join('');
const checkedValues = (sel) => [...document.querySelectorAll(`${sel} input:checked`)].map((el) => el.value);

// 答えを数として読む（小数・分数・√ に対応）。読めなければ null
function parseValue(raw) {
  const s = raw.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−ー－‐]/g, '-').replace(/[／÷]/g, '/').replace(/[．]/g, '.').replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/ルート|√/g, 'r').replace(/[×＊]/g, '*').replace(/[%％\s]/g, '');
  if (!s || /[^0-9.r()+\-*/]/.test(s)) return null;
  let i = 0;
  const peek = () => s[i];
  const expr = () => { let v = term(); while (peek() === '+' || peek() === '-') { const op = s[i++]; const t = term(); v = op === '+' ? v + t : v - t; } return v; };
  const term = () => { let v = unary(); for (;;) { if (peek() === '/') { i++; v /= unary(); } else if (peek() === '*') { i++; v *= unary(); } else if (peek() !== undefined && /[0-9.r(]/.test(peek())) v *= unary(); else break; } return v; };
  const unary = () => (peek() === '-' ? (i++, -unary()) : peek() === '+' ? (i++, unary()) : atom());
  const atom = () => {
    if (peek() === 'r') { i++; return Math.sqrt(atom()); }
    if (peek() === '(') { i++; const v = expr(); if (s[i++] !== ')') throw new Error('paren'); return v; }
    const m = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i));
    if (!m) throw new Error('number');
    i += m[0].length;
    return Number(m[0]);
  };
  try { const v = expr(); return i === s.length && Number.isFinite(v) ? v : null; } catch { return null; }
}

const drill = (function createDrill() {
  const root = $('#drill-trainer');
  const KEYS = ['7', '8', '9', '√', '⌫', '4', '5', '6', '.', 'C', '1', '2', '3', '−', '/', '0', '(', ')'];
  root.innerHTML = `
    <div class="score" aria-live="polite">
      <span>正解 <b class="s-ok">0</b> / <b class="s-all">0</b></span>
      <span>連続正解 <b class="s-streak">0</b></span>
    </div>
    <article class="qcard">
      <div class="body">
        <div class="tags"></div>
        <div class="qtext"></div>
        <div class="figbox"></div>
        <div class="typed">
          <form class="answer-row" autocomplete="off">
            <input class="ans wide" id="drill-answer" type="text" aria-label="答え" autocapitalize="off" spellcheck="false">
            <button type="submit" class="btn primary">答え合わせ</button>
          </form>
          <p class="preview" aria-live="polite"></p>
          <div class="keypad">${KEYS.map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
        </div>
        <div class="choice-list"></div>
        <p class="msg" hidden></p>
        <div class="tools">
          <button type="button" class="btn ghost hint-btn">ヒントを見る</button>
          <button type="button" class="btn ghost skip-btn">別の問題にする</button>
        </div>
        <p class="hint" hidden></p>
        <div class="result" hidden></div>
      </div>
      <p class="empty" hidden>分野を1つ以上えらんでください。</p>
    </article>`;
  const input = $('#drill-answer');
  const submit = $('button[type="submit"]', root);
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) input.setAttribute('inputmode', 'none');
  const session = { ok: 0, all: 0, streak: 0 };
  let cur = null;

  function pool() {
    const topics = checkedValues('#drill-topics');
    const level = checkedValues('#drill-level')[0];
    return GENS.filter((g) => topics.includes(g.t) && (level === 'all' || String(g.level) === level));
  }
  function load() {
    const list = pool();
    $('.body', root).hidden = !list.length;
    $('.empty', root).hidden = !!list.length;
    if (!list.length) return;
    let g, p;
    for (let t = 0; t < 6; t++) { g = pick(list); p = g.make(); if (!cur || p.q !== cur.q) break; }
    cur = { g, ...p };
    $('.tags', root).innerHTML = `<span class="tag">${TOPICS[g.t].name}</span><span class="tag lv">${g.level === 1 ? '基本' : '標準'}</span>`;
    $('.qtext', root).innerHTML = cur.q;
    $('.figbox', root).innerHTML = cur.fig || '';
    const isChoice = cur.ans.kind === 'choice';
    $('.typed', root).hidden = isChoice;
    $('.choice-list', root).innerHTML = isChoice ? cur.ans.options.map((o, i) => `<button type="button" class="btn choice" data-i="${i}">${o}</button>`).join('') : '';
    input.placeholder = '例：62.5、√2、−0.6';
    $('.hint', root).innerHTML = `<b>ヒント</b>${cur.hint}`;
    for (const el of ['.hint', '.result', '.msg']) $(el, root).hidden = true;
    $('.hint-btn', root).hidden = false;
    $('.preview', root).textContent = '';
    input.value = '';
    input.disabled = false;
    submit.disabled = false;
    root.querySelectorAll('.keypad button').forEach((b) => { b.disabled = false; });
  }
  function finish(ok) {
    session.all += 1;
    if (ok) { session.ok += 1; session.streak += 1; } else { session.streak = 0; }
    addStat('drill', ok);
    $('.s-ok', root).textContent = session.ok;
    $('.s-all', root).textContent = session.all;
    $('.s-streak', root).textContent = session.streak;
    const result = $('.result', root);
    result.innerHTML = `
      <p class="verdict ${ok ? 'ok' : 'ng'}">${ok ? '○ 正解！' : '× 不正解'}</p>
      <p class="why"><b>使う考え方</b>${cur.why}</p>
      <ol class="sol">${cur.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      ${cur.ans.kind === 'num' ? `<p class="final">答え：${cur.ans.html}</p>` : ''}
      <button type="button" class="btn primary next-btn">次の問題へ</button>`;
    result.hidden = false;
    input.disabled = true;
    submit.disabled = true;
    root.querySelectorAll('.keypad button').forEach((b) => { b.disabled = true; });
    $('.hint-btn', root).hidden = true;
    $('.next-btn', result).focus({ preventScroll: true });
  }
  $('form', root).addEventListener('submit', (e) => {
    e.preventDefault();
    const v = parseValue(input.value.trim());
    if (v === null) { $('.msg', root).textContent = '答えを「62.5」「√2」「−0.6」のように入力してください。'; $('.msg', root).hidden = false; return; }
    $('.msg', root).hidden = true;
    finish(Math.abs(v - cur.ans.v) < 1e-6 * Math.max(1, Math.abs(cur.ans.v)));
  });
  input.addEventListener('input', () => {
    const raw = input.value.trim(), v = parseValue(raw);
    $('.preview', root).innerHTML = !raw ? '' : v === null ? '式として読めません' : `読み取った値：<span class="v">≈ ${Number(v.toFixed(6))}</span>`;
  });
  $('.keypad', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || input.disabled) return;
    const k = b.dataset.k;
    if (k === '⌫') input.value = input.value.slice(0, -1);
    else if (k === 'C') input.value = '';
    else input.value += k;
    input.dispatchEvent(new Event('input'));
  });
  $('.choice-list', root).addEventListener('click', (e) => {
    const b = e.target.closest('.choice');
    if (!b || b.disabled) return;
    const i = Number(b.dataset.i);
    root.querySelectorAll('.choice-list .choice').forEach((x, j) => { x.disabled = true; if (j === cur.ans.correct) x.classList.add('correct'); else if (j === i) x.classList.add('wrong'); });
    finish(i === cur.ans.correct);
  });
  $('.hint-btn', root).addEventListener('click', () => { $('.hint', root).hidden = false; });
  $('.skip-btn', root).addEventListener('click', load);
  root.addEventListener('click', (e) => { if (e.target.closest('.next-btn')) load(); });
  load();
  return { load };
})();
$('#drill-topics').addEventListener('change', drill.load);
$('#drill-level').addEventListener('change', drill.load);

/* ---------- 画面の切りかえ ---------- */
const VIEWS = ['home', 'guide', 'analyze', 'lab', 'drill'];
function updateHome() {
  const t = loadStats().drill;
  $('#stat-drill').textContent = t && t.all ? `これまで ${t.all}問中 ${t.ok}問正解` : '';
}
function route() {
  const v = location.hash.slice(1);
  const view = VIEWS.includes(v) ? v : 'home';
  VIEWS.forEach((name) => { $(`#view-${name}`).hidden = name !== view; });
  document.querySelectorAll('.nav a').forEach((a) => {
    if (a.dataset.view === view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (view === 'home') updateHome();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
// 最初は例のデータを入れておく（何ができるかが分かるように）
$('#one-data').value = SAMPLES_ONE[1][1].join(' ');
$('#group-sample').click();
$('#two-samples [data-i="0"]').click();
renderOne();
route();

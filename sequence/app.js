'use strict';

/* data.js（表記・図・GENS などの道具）を先に読み込むこと */

const $ = (sel, el = document) => el.querySelector(sel);

/* ---------- 記録（この端末のブラウザに保存） ---------- */
const STORE = 'sequence-nav-v1';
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
const statBox = (label, value) => `<div><b>${label}</b><span>${value}</span></div>`;

/* ---------- 式の読み取り（n を含む式・数） ---------- */
// 例：3n-1、2*3^(n-1)、n(n+1)/2、-2^n+5、5/6。読めなければ null。n を含むかどうかも返す
function parseExpr(raw) {
  let s = String(raw).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−ー－‐–]/g, '-').replace(/[／÷]/g, '/').replace(/[．]/g, '.').replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/[×＊·・]/g, '*').replace(/[＾]/g, '^').replace(/[＋]/g, '+').replace(/²/g, '^2').replace(/³/g, '^3').replace(/[ｎＮN]/g, 'n').replace(/\s+/g, '');
  s = s.replace(/^(a_?n|an|s_?n|sn|s)=/i, '');
  if (!s || /[^0-9.n()+\-*/^]/.test(s)) return null;
  let i = 0, hasN = false;
  const peek = () => s[i];
  // 構文木の代わりに、n を受け取って値を返す関数を組み立てる
  const expr = () => {
    let f = term();
    while (peek() === '+' || peek() === '-') { const op = s[i++], a = f, b = term(); f = op === '+' ? (n) => a(n) + b(n) : (n) => a(n) - b(n); }
    return f;
  };
  const term = () => {
    let f = unary();
    for (;;) {
      if (peek() === '*' || peek() === '/') { const op = s[i++], a = f, b = unary(); f = op === '*' ? (n) => a(n) * b(n) : (n) => a(n) / b(n); }
      else if (peek() !== undefined && /[0-9.n(]/.test(peek())) { const a = f, b = power(); f = (n) => a(n) * b(n); }
      else break;
    }
    return f;
  };
  const unary = () => {
    if (peek() === '-') { i++; const a = unary(); return (n) => -a(n); }
    if (peek() === '+') { i++; return unary(); }
    return power();
  };
  const power = () => {
    const a = atom();
    if (peek() === '^') { i++; const b = unary(); return (n) => a(n) ** b(n); }
    return a;
  };
  const atom = () => {
    if (peek() === 'n') { i++; hasN = true; return (n) => n; }
    if (peek() === '(') { i++; const f = expr(); if (s[i++] !== ')') throw new Error('paren'); return f; }
    const m = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i));
    if (!m) throw new Error('number');
    i += m[0].length;
    const v = Number(m[0]);
    return () => v;
  };
  try {
    const f = expr();
    if (i !== s.length) return null;
    if (!NCHECK.every((n) => Number.isFinite(f(n)))) return null;
    return { f, hasN };
  } catch { return null; }
}
const near = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y));

/* ---------- 公式まとめ ---------- */
$('#which').innerHTML = `<tr><th>こんな形</th><th>解き方・公式</th></tr>${WHICH.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}`;
$('#pitfalls-list').innerHTML = PITFALLS.map((p) => `<li>${p}</li>`).join('');

/* ---------- 動かして確かめる ---------- */
document.querySelectorAll('input[name="lab-mode"]').forEach((el) => el.addEventListener('change', () => {
  const m = $('input[name="lab-mode"]:checked').value;
  for (const k of ['ag', 'sum', 'sig', 'dif', 'rec', 'ind']) $('#lab-' + k).hidden = k !== m;
}));
const num = (id) => Number($(id).value);

// 等差数列・等比数列
(function labAG() {
  function draw() {
    const type = $('input[name="ag-type"]:checked').value;
    const a = num('#ag-a'), d = num('#ag-d'), r = num('#ag-r');
    $('#ag-d-wrap').hidden = type !== 'a';
    $('#ag-r-wrap').hidden = type !== 'g';
    $('#ag-a-t').textContent = fmt(a); $('#ag-d-t').textContent = fmt(d); $('#ag-r-t').textContent = fmt(r);
    const f = type === 'a' ? (n) => a + (n - 1) * d : (n) => a * r ** (n - 1);
    const vals = seqOf(f, 10);
    const S10 = vals.reduce((s, v) => s + v, 0);
    $('#ag-formula').innerHTML = type === 'a' ? `a<sub>n</sub> = ${fmt(a)} + (n − 1) × ${par(d)} = ${lin(d, a - d)}` : `a<sub>n</sub> = ${fmt(a)} × ${rpow(r, 'n−1')}`;
    $('#ag-chart').innerHTML = termBars(vals);
    $('#ag-stats').innerHTML = statBox('第10項 a<sub>10</sub>', fmt(vals[9], 4)) + statBox('初項から第10項までの和 S<sub>10</sub>', fmt(S10, 4))
      + statBox('公式で計算した S<sub>10</sub>', type === 'a' ? `${frac(`10(${fmt(a)} + ${par(vals[9])})`, 2)} = ${fmt(S10, 4)}` : r === 1 ? `10 × ${par(a)} = ${fmt(10 * a)}` : `${frac(`${par(a)}(${rpow(r, 10)} − 1)`, `${fmt(r)} − 1`)} = ${fmt((a * (r ** 10 - 1)) / (r - 1), 4)}`);
    let note;
    if (type === 'a') note = d > 0 ? `毎回 ${d} ずつ増える。グラフは一定の傾きで上がる（1次関数のような並び）。` : d < 0 ? `毎回 ${-d} ずつ減る。どこかで負の数になる。` : '公差 0 なので、すべての項が同じ。';
    else if (a === 0) note = '初項が 0 なので、すべての項が 0。';
    else if (r === 0) note = '公比 0 なので、第2項からすべて 0。';
    else if (r === 1) note = '公比 1 なので、すべての項が同じ。和の公式は使えず S<sub>n</sub> = na。';
    else if (r === -1) note = '公比 −1 なので、符号が交互に変わり、大きさは変わらない。';
    else if (Math.abs(r) > 1) note = `|r| &gt; 1 なので、項の大きさはどんどん大きくなる${r < 0 ? '（符号は交互に変わる）' : ''}。`;
    else note = `|r| &lt; 1 なので、項は 0 に近づいていく${r < 0 ? '（符号は交互に変わる）' : ''}。`;
    $('#ag-note').innerHTML = note;
  }
  document.querySelectorAll('#lab-ag input').forEach((el) => el.addEventListener('input', draw));
  document.querySelectorAll('input[name="ag-type"]').forEach((el) => el.addEventListener('change', draw));
  draw();
})();

// 等差数列の和のしくみ（ブロックの図）
(function labSum() {
  function draw() {
    const a = num('#sum-a'), d = num('#sum-d'), n = num('#sum-n');
    $('#sum-a-t').textContent = a; $('#sum-d-t').textContent = d; $('#sum-n-t').textContent = n;
    const t = (k) => a + (k - 1) * d, last = t(n), w = a + last;
    const W = 460, L = 44, R = 96, c = Math.min(26, (W - L - R) / w), H = n * c + 12;
    let g = '';
    for (let k = 1; k <= n; k++) {
      const y = 6 + (k - 1) * c, x0 = L, m = t(k), rev = t(n + 1 - k);
      for (let j = 0; j < m; j++) g += `<rect x="${x0 + j * c + 1}" y="${y + 1}" width="${c - 2}" height="${c - 2}" rx="2" class="blk"/>`;
      for (let j = 0; j < rev; j++) g += `<rect x="${x0 + (m + j) * c + 1}" y="${y + 1}" width="${c - 2}" height="${c - 2}" rx="2" class="blk rev"/>`;
      g += `<text x="${L - 6}" y="${y + c / 2 + 4}" text-anchor="end" class="ch-tick">a<tspan baseline-shift="sub" font-size="9">${k}</tspan></text>`;
      g += `<text x="${L + w * c + 6}" y="${y + c / 2 + 4}" class="ch-tick">${m} + ${rev} = ${w}</text>`;
    }
    $('#sum-chart').innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="等差数列の和のブロック図">${g}</svg>`;
    const S = (n * w) / 2;
    $('#sum-calc').innerHTML = `<p>S = ${seqOf(t, n).join(' + ')}</p>
      <p>S = ${seqOf((k) => t(n + 1 - k), n).join(' + ')}（逆に並べた）</p>
      <p>2S = ${n} × (${a} + ${last}) = ${n * w}　→　<b>S = ${frac(`${n}(${a} + ${last})`, 2)} = ${S}</b></p>
      <p class="lab-note">長方形は たて n = ${n}、よこ（初項 + 末項）= ${w}。和はその半分なので S<sub>n</sub> = ${frac('n(a<sub>1</sub> + a<sub>n</sub>)', 2)}。</p>`;
  }
  document.querySelectorAll('#lab-sum input').forEach((el) => el.addEventListener('input', draw));
  draw();
})();

// Σ を展開
(function labSigma() {
  const F = [
    { name: 'k', body: 'k', term: (k) => `${k}`, v: (k) => k, formula: (n) => [frac('n(n + 1)', 2), frac(`${n} × ${n + 1}`, 2)] },
    { name: 'k²', body: 'k²', term: (k) => `${k}²`, v: (k) => k * k, formula: (n) => [frac('n(n + 1)(2n + 1)', 6), frac(`${n} × ${n + 1} × ${2 * n + 1}`, 6)] },
    { name: 'k³', body: 'k³', term: (k) => `${k}³`, v: (k) => k ** 3, formula: (n) => [`{${frac('n(n + 1)', 2)}}²`, `${(n * (n + 1)) / 2}²`] },
    { name: '2k − 1', body: '(2k − 1)', term: (k) => `${2 * k - 1}`, v: (k) => 2 * k - 1, formula: (n) => ['n²', `${n}²`] },
    { name: '3（定数）', body: '3', term: () => '3', v: () => 3, formula: (n) => ['3n', `3 × ${n}`] },
    { name: '2ᵏ⁻¹', body: pw(2, 'k−1'), term: (k) => pw(2, k - 1), v: (k) => 2 ** (k - 1), formula: (n) => [frac(`${pw(2, 'n')} − 1`, '2 − 1'), `${pw(2, n)} − 1`] },
    { name: '1/(k(k + 1))', body: frac(1, 'k(k + 1)'), term: (k) => frac(1, `${k}·${k + 1}`), v: (k) => 1 / (k * (k + 1)), formula: (n) => [frac('n', 'n + 1'), frac(n, n + 1)], tele: true },
  ];
  $('#sig-funcs').innerHTML = F.map((f, i) => `<label class="chip"><input type="radio" name="sig-f" value="${i}"${i === 1 ? ' checked' : ''}>${f.name}</label>`).join('');
  function draw() {
    const f = F[Number($('input[name="sig-f"]:checked').value)], n = num('#sig-n');
    $('#sig-n-t').textContent = n;
    const ks = Array.from({ length: n }, (_, i) => i + 1), total = ks.reduce((s, k) => s + f.v(k), 0);
    const [fh, fv] = f.formula(n);
    let html = `<p class="big-formula">${sigma(1, n, f.body)} = ${ks.map((k) => f.term(k)).join(' + ')}</p>`;
    if (f.tele) html += `<p>= ${ks.map((k) => `(${frac(1, k)} − ${frac(1, k + 1)})`).join(' + ')}</p><p>= 1 − ${frac(1, n + 1)}（となりどうしが消し合う）= <b>${rat(total)}</b></p>`;
    else html += `<p>= ${ks.map((k) => fmt(f.v(k))).join(' + ')} = <b>${fmt(total)}</b></p>`;
    html += `<p class="lab-note">公式：${sigma(1, 'n', f.body)} = ${fh}　→　n = ${n} を代入すると ${fv} = ${rat(total)}</p>`;
    $('#sig-out').innerHTML = html;
  }
  $('#sig-funcs').addEventListener('change', draw);
  $('#sig-n').addEventListener('input', draw);
  draw();
})();

// 階差数列を調べる
(function labDiff() {
  const SAMPLES = [['階差が等差', '1, 2, 5, 10, 17, 26, 37'], ['等差数列', '3, 7, 11, 15, 19, 23'], ['等比数列', '2, 6, 18, 54, 162'], ['階差が等比', '1, 3, 7, 15, 31, 63'], ['3回目で一定', '1, 4, 10, 20, 35, 56, 84']];
  $('#dif-samples').innerHTML = SAMPLES.map(([t, v]) => `<button type="button" class="chip sample" data-v="${v}">${t}</button>`).join('');
  $('#dif-samples').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; $('#dif-in').value = b.dataset.v; draw(); });
  const isConst = (a) => a.length >= 2 && a.every((x) => near(x, a[0]));
  const ratios = (a) => (a.every((x) => x !== 0) ? a.slice(1).map((x, i) => x / a[i]) : null);
  function draw() {
    const a = $('#dif-in').value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[−ー－]/g, '-')
      .split(/[\s,、，]+/).filter(Boolean).map(Number).filter(Number.isFinite).slice(0, 12);
    if (a.length < 3) { $('#dif-out').innerHTML = '<p class="msg-warn">3つ以上の数を入れてください。</p>'; return; }
    const rows = [a];
    while (rows.length < 4 && rows[rows.length - 1].length >= 2 && !isConst(rows[rows.length - 1])) {
      const r = rows[rows.length - 1];
      rows.push(r.slice(1).map((x, i) => x - r[i]));
    }
    const N = a.length;
    let grid = '';
    rows.forEach((r, d) => {
      grid += `<span class="dif-label" style="grid-row:${d + 1}">${d === 0 ? 'a<sub>n</sub>' : d === 1 ? '階差' : `${d}回目`}</span>`;
      r.forEach((x, i) => { grid += `<span class="dif-cell${d ? ' d' : ''}${d && isConst(r) ? ' c' : ''}" style="grid-row:${d + 1};grid-column:${2 + 2 * i + d} / span 2">${fmt(x, 4)}</span>`; });
    });
    let msg;
    const d1 = rows[1], r0 = ratios(a), rd = d1 && ratios(d1);
    if (isConst(d1)) msg = `となりどうしの差が一定（${fmt(d1[0])}）→ <b>等差数列</b>：a<sub>n</sub> = ${lin(d1[0], a[0] - d1[0])}`;
    else if (r0 && isConst(r0)) msg = `となりどうしの比が一定（${rat(r0[0])}）→ <b>等比数列</b>：a<sub>n</sub> = ${geo(a[0], r0[0], 'n−1')}`;
    else if (rows[2] && isConst(rows[2])) {
      // 2回目の階差が一定 → aₙ は n の2次式。a₁, a₂, a₃ から係数を決める
      const A = rows[2][0] / 2, B = d1[0] - 3 * A, C = a[0] - A - B;
      msg = `階差数列が<b>等差数列</b>（2回目の階差が一定）→ n ≥ 2 のとき a<sub>n</sub> = ${fmt(a[0])} + ${sigma(1, 'n−1', `(${lin(rows[2][0], d1[0] - rows[2][0], 'k')})`)} = <b>${terms([[A, 'n²'], [B, 'n'], [C, '']])}</b>（n = 1 でも成り立つ）`;
    } else if (rd && isConst(rd)) {
      const r = rd[0], b1 = d1[0], k = b1 / (r - 1);
      msg = `階差数列が<b>等比数列</b>（公比 ${rat(r)}）→ n ≥ 2 のとき a<sub>n</sub> = ${fmt(a[0])} + ${sigma(1, 'n−1', geo(b1, r, 'k−1'))} = <b>${terms([[k, rpow(r, 'n−1')], [a[0] - k, '']])}</b>（n = 1 でも成り立つ）`;
    } else if (rows.length === 4 && isConst(rows[3])) msg = '3回目の階差が一定 → a<sub>n</sub> は n の3次式になる（階差数列の階差数列が等差数列）。';
    else msg = 'この項数では規則が見つかりません。項を増やすか、別の数列で試してみよう。';
    $('#dif-out').innerHTML = `<div class="dif-grid" style="grid-template-columns: 4.2em repeat(${2 * N}, minmax(0, 1fr))">${grid}</div><p class="verdict-box keep">${msg}</p>`;
  }
  $('#dif-in').addEventListener('input', draw);
  draw();
})();

// 漸化式 aₙ₊₁ = paₙ + q
(function labRec() {
  function draw() {
    const p = num('#rec-p'), q = num('#rec-q'), a1 = num('#rec-a');
    $('#rec-p-t').textContent = fmt(p); $('#rec-q-t').textContent = fmt(q); $('#rec-a-t').textContent = fmt(a1);
    const N = 8, s = [a1];
    for (let i = 1; i < N; i++) s.push(p * s[i - 1] + q);
    const hasAl = p !== 1, al = hasAl ? q / (1 - p) : null;
    $('#rec-formula').innerHTML = `a<sub>n+1</sub> = ${terms([[p, 'a<sub>n</sub>'], [q, '']])}　（a<sub>1</sub> = ${fmt(a1)}）`;
    $('#rec-chart').innerHTML = termBars(s, { line: hasAl ? al : null });
    $('#rec-table').innerHTML = `<tr><th>n</th>${s.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr><tr><th>a<sub>n</sub></th>${s.map((v) => `<td>${fmt(v, 3)}</td>`).join('')}</tr>`
      + (hasAl ? `<tr><th>a<sub>n</sub> − α</th>${s.map((v) => `<td>${fmt(v - al, 3)}</td>`).join('')}</tr>` : '');
    let note;
    if (!hasAl) note = `p = 1 なので α はない。a<sub>n+1</sub> = a<sub>n</sub> ${q < 0 ? '−' : '+'} ${Math.abs(q)} で、公差 ${fmt(q)} の等差数列：a<sub>n</sub> = ${lin(q, a1 - q)}`;
    else {
      const gen = `α = ${fmt(p)}α ${q < 0 ? '−' : '+'} ${Math.abs(q)} より α = ${rat(al)}。a<sub>n</sub> − α は初項 ${rat(a1 - al)}、公比 ${fmt(p)} の等比数列なので、a<sub>n</sub> = ${terms([[a1 - al, rpow(p, 'n−1')], [al, '']])}`;
      let how;
      if (near(a1, al)) how = 'a<sub>1</sub> = α なので、すべての項が α のまま動かない。';
      else if (p === 0) how = 'p = 0 なので、第2項から q のまま。';
      else if (Math.abs(p) < 1) how = `|p| &lt; 1 なので、a<sub>n</sub> − α は小さくなり、項は α に近づく${p < 0 ? '（α の上下を行ったり来たり）' : ''}。`;
      else if (p === -1) how = 'p = −1 なので、α をはさんで2つの値を交互にとる。';
      else how = `|p| &gt; 1 なので、項は α からどんどんはなれていく${p < 0 ? '（上下に振れながら）' : ''}。`;
      note = `${gen}<br>${how}`;
    }
    $('#rec-note').innerHTML = note;
  }
  document.querySelectorAll('#lab-rec input').forEach((el) => el.addEventListener('input', draw));
  draw();
})();

// 数学的帰納法（ドミノ）
(function labInduction() {
  const st = { one: false, two: false };
  const N = 10;
  function draw(animate = false) {
    const W = 460, H = 130, gap = (W - 30) / N;
    let g = `<line x1="8" y1="104" x2="${W - 8}" y2="104" class="ch-axis"/>`;
    const fall = st.one && st.two;
    for (let i = 0; i < N; i++) {
      const x = 22 + i * gap;
      const cls = `domino${fall ? ' fallen' : ''}${st.one && i === 0 ? ' ok' : ''}`;
      g += `<rect x="${x}" y="40" width="12" height="64" rx="2" class="${cls}" style="transition-delay:${animate && fall ? i * 0.18 : 0}s"/>`;
      g += `<text x="${x + 6}" y="122" text-anchor="middle" class="ch-tick">${i + 1}</text>`;
      if (st.two && i < N - 1) g += `<path d="M${x + 14} 30 q ${gap / 2 - 6} -14 ${gap - 4} 0" class="ind-arrow"/>`;
    }
    g += `<text x="${W - 8}" y="20" text-anchor="end" class="ch-label">${fall ? 'すべての n で成り立つ！' : st.two ? '② k が倒れれば k + 1 も倒れる' : st.one ? '① 1枚目は倒れる' : ''}</text>`;
    $('#ind-fig').innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="ドミノ倒しの図">${g}</svg>`;
    let t = '';
    if (st.one) t += '<p><b>①</b> n = 1 のとき、左辺 = 1、右辺 = 1² = 1 なので、(*) は成り立つ。</p>';
    if (st.two) t += `<p><b>②</b> n = k のとき (*) が成り立つ、つまり 1 + 3 + … + (2k − 1) = k² と<b>仮定</b>する。<br>
      n = k + 1 のとき、左辺 = <u>1 + 3 + … + (2k − 1)</u> + (2k + 1) = <u>k²</u> + (2k + 1) = (k + 1)²（下線部に仮定を使った）<br>
      よって n = k + 1 のときも (*) は成り立つ。</p>`;
    if (fall) t += '<p class="verdict-box keep">① と ② から、(*) はすべての自然数 n について成り立つ。</p>';
    else if (st.two) t += '<p class="lab-note">② だけでは、最初のドミノが倒れることが分からない。① も必要。</p>';
    else if (st.one) t += '<p class="lab-note">① だけでは、2枚目以降が倒れる保証がない。② も必要。</p>';
    $('#ind-text').innerHTML = t;
  }
  // 倒れるアニメーション：一度立てた状態を描いてから、倒れた状態に切りかえる
  function update() {
    if (st.one && st.two) {
      const keep = { ...st }; st.two = false; draw(); st.two = keep.two;
      requestAnimationFrame(() => requestAnimationFrame(() => draw(true)));
    } else draw();
  }
  $('#ind-1').addEventListener('click', () => { st.one = true; update(); });
  $('#ind-2').addEventListener('click', () => { st.two = true; update(); });
  $('#ind-reset').addEventListener('click', () => { st.one = false; st.two = false; draw(); });
  draw();
})();

/* ---------- ドリル ---------- */
$('#drill-topics').innerHTML = Object.entries(TOPICS).map(([k, v]) => `<label class="chip"><input type="checkbox" value="${k}" checked>${v.name}</label>`).join('');
const checkedValues = (sel) => [...document.querySelectorAll(`${sel} input:checked`)].map((el) => el.value);

const drill = (function createDrill() {
  const root = $('#drill-trainer');
  const KEYS = ['7', '8', '9', 'n', '⌫', '4', '5', '6', '^', 'C', '1', '2', '3', '+', '−', '0', '.', '(', ')', '/'];
  root.innerHTML = `
    <div class="score" aria-live="polite">
      <span>正解 <b class="s-ok">0</b> / <b class="s-all">0</b></span>
      <span>連続正解 <b class="s-streak">0</b></span>
    </div>
    <article class="qcard">
      <div class="body">
        <div class="tags"></div>
        <div class="qtext"></div>
        <div class="typed">
          <form class="answer-row" autocomplete="off">
            <span class="ans-lead"></span>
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
    const k = cur.ans.kind;
    $('.typed', root).hidden = k === 'choice';
    $('.choice-list', root).innerHTML = k === 'choice' ? cur.ans.options.map((o, i) => `<button type="button" class="btn choice" data-i="${i}">${o}</button>`).join('') : '';
    $('.ans-lead', root).innerHTML = k === 'expr' ? (cur.ans.sum ? '答え =' : 'a<sub>n</sub> =') : '';
    input.placeholder = k === 'expr' ? (cur.ans.sum ? '例：n^2 + 2n、n/(n+1)' : '例：3n − 1、2*3^(n−1)') : '例：120、5/6、−3';
    $('.hint', root).innerHTML = `<b>ヒント</b>${cur.hint}`;
    for (const el of ['.hint', '.result', '.msg']) $(el, root).hidden = true;
    $('.hint-btn', root).hidden = false;
    $('.preview', root).textContent = '';
    input.value = '';
    input.disabled = false;
    submit.disabled = false;
    root.querySelectorAll('.keypad button').forEach((b) => { b.disabled = false; });
  }
  function finish(ok, yours) {
    session.all += 1;
    if (ok) { session.ok += 1; session.streak += 1; } else { session.streak = 0; }
    addStat('drill', ok);
    $('.s-ok', root).textContent = session.ok;
    $('.s-all', root).textContent = session.all;
    $('.s-streak', root).textContent = session.streak;
    const result = $('.result', root);
    const cmp = !ok && yours && cur.ans.kind === 'expr'
      ? `<p class="lab-note">n = 1, 2, 3, 4 のとき　正しい答え：${NCHECK.slice(0, 4).map((n) => rat(cur.ans.f(n))).join(', ')}　／　あなたの答え：${NCHECK.slice(0, 4).map((n) => rat(yours.f(n))).join(', ')}</p>` : '';
    result.innerHTML = `
      <p class="verdict ${ok ? 'ok' : 'ng'}">${ok ? '○ 正解！' : '× 不正解'}</p>
      ${cmp}
      <p class="why"><b>使う考え方</b>${cur.why}</p>
      <ol class="sol">${cur.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      ${cur.ans.kind !== 'choice' ? `<p class="final">答え：${cur.ans.html}</p>` : ''}
      <button type="button" class="btn primary next-btn">次の問題へ</button>`;
    result.hidden = false;
    input.disabled = true;
    submit.disabled = true;
    root.querySelectorAll('.keypad button').forEach((b) => { b.disabled = true; });
    $('.hint-btn', root).hidden = true;
    $('.next-btn', result).focus({ preventScroll: true });
  }
  function showMsg(t) { $('.msg', root).textContent = t; $('.msg', root).hidden = false; }
  $('form', root).addEventListener('submit', (e) => {
    e.preventDefault();
    const r = parseExpr(input.value.trim());
    if (!r) { showMsg('式として読めません。かっこの数や、累乗の ^ の使い方を確かめてください。'); return; }
    if (cur.ans.kind === 'num' && r.hasN) { showMsg('この問題の答えは数です（n を使わずに答えてください）。'); return; }
    if (cur.ans.kind === 'expr' && !r.hasN) { showMsg('n の式で答えてください。'); return; }
    $('.msg', root).hidden = true;
    if (cur.ans.kind === 'num') finish(near(r.f(1), cur.ans.v));
    else finish(NCHECK.every((n) => near(r.f(n), cur.ans.f(n))), r);
  });
  input.addEventListener('input', () => {
    const raw = input.value.trim(), r = parseExpr(raw);
    let t = '';
    if (raw) {
      if (!r) t = '式として読めません';
      else if (r.hasN) t = `読み取った式：n = 1, 2, 3, 4, 5 のとき <span class="v">${[1, 2, 3, 4, 5].map((n) => rat(r.f(n))).join(', ')}</span>`;
      else t = `読み取った値：<span class="v">${rat(r.f(1))}</span>`;
    }
    $('.preview', root).innerHTML = t;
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

/* ---------- 導入：規則性を見つけよう ---------- */
const puzzle = (function createPuzzle() {
  const root = $('#puzzle-trainer');
  const KANA = ['ア', 'イ', 'ウ', 'エ'];
  let cur = null, set = null, last = '';
  const session = { ok: 0, all: 0, streak: 0 };
  root.innerHTML = `
    <div class="score" aria-live="polite">
      <span class="pz-progress"></span>
      <span>正解 <b class="s-ok">0</b> / <b class="s-all">0</b></span>
      <span>連続正解 <b class="s-streak">0</b></span>
    </div>
    <article class="qcard pz-card">
      <div class="body">
        <div class="tags"></div>
        <p class="qtext"></p>
        <div class="pz-figure"></div>
        <div class="pz-options" role="group" aria-label="選択肢"></div>
        <div class="result" hidden></div>
      </div>
    </article>`;
  const kind = () => (document.querySelector('#puzzle-kind input:checked') || {}).value || 'all';
  const mode = () => (document.querySelector('#puzzle-mode input:checked') || {}).value || '10';
  function next(forced) {
    const pool = PUZZLES.filter((g) => kind() === 'all' || g.t === kind());
    // 同じパターンが続かないようにする
    let g = forced || pick(pool);
    for (let i = 0; i < 5 && !forced && g.id === last && pool.length > 1; i++) g = pick(pool);
    last = g.id;
    const p = g.make();
    cur = { g, p, ...puzzleOptions(p) };
    $('.tags', root).innerHTML = `<span class="tag">${PUZZLE_TOPICS[g.t]}</span><span class="tag lv">${g.name}</span>`;
    $('.qtext', root).innerHTML = p.stem;
    $('.pz-figure', root).innerHTML = p.fig;
    $('.pz-options', root).className = `pz-options${p.svg ? ' pics' : ''}`;
    $('.pz-options', root).innerHTML = cur.options.map((o, i) => `<button type="button" class="btn choice pz-opt" data-i="${i}"><b class="kana">${KANA[i]}</b><span>${optHtml(p, o)}</span></button>`).join('');
    $('.result', root).hidden = true;
    progress();
  }
  function progress() {
    $('.pz-progress', root).textContent = set ? `第 ${Math.min(set.done + 1, 10)} 問 / 10` : '';
    $('.s-ok', root).textContent = session.ok;
    $('.s-all', root).textContent = session.all;
    $('.s-streak', root).textContent = session.streak;
  }
  function start() {
    set = mode() === '10' ? { done: 0, ok: 0 } : null;
    Object.assign(session, { ok: 0, all: 0, streak: 0 });
    next();
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.pz-opt');
    if (b && !b.disabled) {
      const i = Number(b.dataset.i), ok = i === cur.correct;
      root.querySelectorAll('.pz-opt').forEach((x, j) => { x.disabled = true; if (j === cur.correct) x.classList.add('correct'); else if (j === i) x.classList.add('wrong'); });
      session.all += 1;
      if (ok) { session.ok += 1; session.streak += 1; } else session.streak = 0;
      addStat('puzzle', ok);
      let btn = '<button type="button" class="btn primary pz-next">次の問題へ</button>';
      if (set) {
        set.done += 1; if (ok) set.ok += 1;
        if (set.done >= 10) btn = '<button type="button" class="btn primary pz-end">結果を見る</button>';
      }
      const r = $('.result', root);
      r.innerHTML = `<p class="verdict ${ok ? 'ok' : 'ng'}">${ok ? '○ 正解！' : `× 不正解（正解は ${KANA[cur.correct]}）`}</p>
        <p class="why"><b>規則</b>${cur.p.rule}</p>
        <p class="pz-link"><b>数列では</b>${cur.p.link}</p>${btn}`;
      r.hidden = false;
      progress();
      $('.pz-next, .pz-end', r).focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('.pz-next')) next();
    if (e.target.closest('.pz-end')) {
      const msg = set.ok === 10 ? 'パーフェクト！ 規則を見つける力は十分です。' : set.ok >= 7 ? 'よくできました。まちがえた種類をもう一度やってみよう。' : '規則の見つけ方（差・比・前の項との関係）を意識して、もう一度挑戦しよう。';
      $('.tags', root).innerHTML = '';
      $('.qtext', root).innerHTML = '';
      $('.pz-figure', root).innerHTML = `<div class="pz-final"><p class="pz-score">${set.ok}<small> / 10 問正解</small></p><p>${msg}</p>
        <p class="lab-note">規則を見つけるときの順番：① となりどうしの<b>差</b> → ② となりどうしの<b>比</b> → ③ 差の差（階差） → ④ 前の2つとの関係 → ⑤ 1つおきに見る</p></div>`;
      $('.pz-options', root).innerHTML = '';
      $('.result', root).innerHTML = '<button type="button" class="btn primary pz-again">もう一度 10 問</button> <a class="btn" href="#guide">数列の公式へ進む</a>';
      set = null; progress();
    }
    if (e.target.closest('.pz-again')) start();
  });
  start();
  // 確認用：指定したパターンの問題を出す
  return { start, show: (id) => next(PUZZLES.find((g) => g.id === id)) };
})();
$('#puzzle-kind').addEventListener('change', puzzle.start);
$('#puzzle-mode').addEventListener('change', puzzle.start);

/* ---------- 画面の切りかえ ---------- */
const VIEWS = ['home', 'puzzle', 'guide', 'lab', 'drill'];
function updateHome() {
  const t = loadStats().drill;
  $('#stat-drill').textContent = t && t.all ? `これまで ${t.all}問中 ${t.ok}問正解` : '';
  const z = loadStats().puzzle;
  $('#stat-puzzle').textContent = z && z.all ? `これまで ${z.all}問中 ${z.ok}問正解` : '';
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
route();

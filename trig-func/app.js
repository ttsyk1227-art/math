'use strict';

/* data.js（GENS, TOPICS, exact などの道具）を先に読み込むこと */

const $ = (sel, el = document) => el.querySelector(sel);

/* ---------- 記録（この端末のブラウザに保存） ---------- */
const STORE = 'trig-func-navi-v1';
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

/* ---------- 答えの読み取り ---------- */
// 全角や記号のゆれをそろえる（√ は r、π は p、マイナスは -）
function normalize(raw) {
  return raw
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−ー－‐]/g, '-').replace(/[／÷]/g, '/').replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/ルート|√/g, 'r').replace(/π|pi|パイ/gi, 'p').replace(/[×＊]/g, '*').replace(/[°\s]/g, '');
}

// √・π・分数・かっこ・マイナスを含む式を数として読む。読めなければ null
function parseValue(raw) {
  const s = normalize(raw);
  if (!s || /[^0-9.rp()+\-*/]/.test(s)) return null;
  let i = 0;
  const peek = () => s[i];
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; const t = term(); v = op === '+' ? v + t : v - t; }
    return v;
  }
  function term() {
    let v = unary();
    for (;;) {
      if (peek() === '/') { i++; v /= unary(); }
      else if (peek() === '*') { i++; v *= unary(); }
      else if (peek() !== undefined && /[0-9.rp(]/.test(peek())) v *= unary(); // 2√3、5π のようなかけ算の省略
      else break;
    }
    return v;
  }
  function unary() {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    return atom();
  }
  function atom() {
    if (peek() === 'r') { i++; return Math.sqrt(atom()); }
    if (peek() === 'p') { i++; return Math.PI; }
    if (peek() === '(') { i++; const v = expr(); if (s[i++] !== ')') throw new Error('paren'); return v; }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error('number');
    i += m[0].length;
    return Number(m[0]);
  }
  try {
    const v = expr();
    return i === s.length && Number.isFinite(v) ? v : null;
  } catch { return null; }
}

// 「π/6, 5π/6」のような、カンマ区切りの値の並びを読む
function parseList(raw) {
  const parts = raw.replace(/θ\s*[=＝]/g, '').split(/[,、，]/).map((x) => x.trim()).filter(Boolean);
  if (!parts.length) return null;
  const vs = parts.map(parseValue);
  if (vs.some((v) => v === null)) return null;
  return vs.sort((a, b) => a - b).filter((v, i, a) => i === 0 || Math.abs(v - a[i - 1]) > 1e-9);
}

const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));

/* ---------- 公式まとめ・見分け方 ---------- */
$('#which').innerHTML = `<tr><th>式の形・聞かれていること</th><th>使う公式・考え方</th></tr>${WHICH.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}`;
$('#pitfalls-list').innerHTML = PITFALLS.map((p) => `<li>${p}</li>`).join('');

/* ---------- 図・グラフで確かめる ---------- */
document.querySelectorAll('input[name="lab-mode"]').forEach((el) => el.addEventListener('change', () => {
  const m = $('input[name="lab-mode"]:checked').value;
  $('#lab-circle').hidden = m !== 'circle';
  $('#lab-graph').hidden = m !== 'graph';
  $('#lab-comp').hidden = m !== 'comp';
}));

// 単位円（一般角）
(function createCircle() {
  const svg = $('#unit-circle');
  const slider = $('#theta');
  const O = [230, 210], U = 118;
  const X = (x) => O[0] + x * U, Y = (y) => O[1] - y * U;
  const CHIPS = [-60, 0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 390];
  $('#theta-chips').innerHTML = CHIPS.map((d) => `<button type="button" class="chip" data-d="${d}">${piPlain(d)}</button>`).join('');

  function draw(d) {
    const r = radOf(d), c = Math.cos(r), s = Math.sin(r);
    const base = mod360(d);
    const tn = Math.abs(c) < 1e-9 ? null : s / c;
    // T(1, tanθ) は値を切り詰めずに描き、図の外は切り取る（切り詰めると線の向きが変わる）
    const tInView = tn !== null && Y(tn) > 8 && Y(tn) < 432;
    const ar = 0.22, br = radOf(base);
    const arc = base === 0 ? '' : `<path d="M ${X(ar)} ${Y(0)} A ${ar * U} ${ar * U} 0 ${base > 180 ? 1 : 0} 0 ${X(ar * Math.cos(br))} ${Y(ar * Math.sin(br))}" class="arc"/>`;
    svg.innerHTML = `
      <line x1="30" y1="${Y(0)}" x2="430" y2="${Y(0)}" class="axis"/>
      <line x1="${X(0)}" y1="${Y(1.7)}" x2="${X(0)}" y2="${Y(-1.85)}" class="axis"/>
      <text x="434" y="${Y(0) + 4}">x</text><text x="${X(0) + 6}" y="${Y(1.7) + 10}">y</text>
      <circle cx="${X(0)}" cy="${Y(0)}" r="${U}" class="circle"/>
      <text x="${X(1) + 4}" y="${Y(0) + 16}">1</text><text x="${X(-1) - 18}" y="${Y(0) + 16}">−1</text>
      <defs><clipPath id="uc-clip"><rect x="0" y="0" width="460" height="440"/></clipPath></defs>
      <g clip-path="url(#uc-clip)">
        ${tn !== null ? `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(tn)}" class="tanl" opacity="0.5"/><line x1="${X(1)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(tn)}" class="tanl"/>` : ''}
      </g>
      ${tInView && Math.abs(tn) > 1e-9 ? `<circle cx="${X(1)}" cy="${Y(tn)}" r="5" class="tan-pt"/><text x="${X(1) + 8}" y="${Y(tn) + 4}">T</text>` : ''}
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(0)}" class="cosl"/>
      <line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(s)}" class="sinl"/>
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(s)}" class="radius"/>
      ${arc}
      <circle cx="${X(c)}" cy="${Y(s)}" r="7" class="pt"/>
      <text x="${X(c) + (c >= 0 ? 10 : -10)}" y="${Y(s) + (s >= 0 ? -10 : 20)}" text-anchor="${c >= 0 ? 'start' : 'end'}">P(cosθ, sinθ)</text>
    `;
    const n = Math.round((d - base) / 360);
    $('#theta-text').innerHTML = `${piText(d)}（${d}°）${n !== 0 ? `　＝ ${piText(base)} ${n > 0 ? '+' : '−'} 2π × ${Math.abs(n)}` : ''}`;
    const special = d % 15 === 0 && (base % 30 === 0 || base % 45 === 0);
    for (const [f, v] of [['sin', s], ['cos', c], ['tan', tn]]) {
      const ex = special ? exact(f, d) : null;
      $(`#r-${f}`).innerHTML = v === null ? 'なし' : ex ? rhtml(ex) : '—';
      $(`#d-${f}`).textContent = v === null ? 'x = 0 なので定義されない' : `≈ ${(Math.abs(v) < 1e-12 ? 0 : v).toFixed(4)}`;
    }
    const q = base === 0 || base === 90 || base === 180 || base === 270 ? '点 P が座標軸の上にあります。'
      : base < 90 ? '第1象限：sin・cos・tan はすべて正。'
      : base < 180 ? '第2象限：sin だけが正（cos・tan は負）。'
      : base < 270 ? '第3象限：tan だけが正（sin・cos は負）。'
      : '第4象限：cos だけが正（sin・tan は負）。';
    $('#lab-note').textContent = (n !== 0 ? `θ は ${piPlain(base)} と同じ動径なので、三角関数の値も同じ。` : '') + q
      + (tn !== null && !tInView ? `（tanθ ≈ ${tn.toFixed(2)} なので、点 T(1, tanθ) は図の${tn > 0 ? '上' : '下'}の外にあります）` : '');
  }
  const set = (d) => { slider.value = d; draw(d); };
  slider.addEventListener('input', () => draw(Number(slider.value)));
  $('#theta-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) set(Number(b.dataset.d)); });
  draw(Number(slider.value));
})();

// グラフを描く共通の道具（θ は −π 〜 2π、y は −yMax 〜 yMax）
function plotFrame(svg, yMax) {
  const L = 40, Rr = 450, T = 14, B = 234;
  const X = (t) => L + ((t + Math.PI) / (3 * Math.PI)) * (Rr - L);
  const Y = (y) => T + ((yMax - y) / (2 * yMax)) * (B - T);
  let g = '';
  for (let k = -2; k <= 4; k++) {
    const t = (k * Math.PI) / 2;
    g += `<line x1="${X(t)}" y1="${T}" x2="${X(t)}" y2="${B}" class="grid"/><text x="${X(t)}" y="${B + 16}" text-anchor="middle">${k === 0 ? '0' : piPlain(k * 90)}</text>`;
  }
  for (let y = -Math.floor(yMax); y <= yMax; y++) if (y !== 0) g += `<text x="${L - 6}" y="${Y(y) + 4}" text-anchor="end">${y}</text>`;
  g += `<line x1="${L}" y1="${Y(0)}" x2="${Rr}" y2="${Y(0)}" class="axis"/><line x1="${X(0)}" y1="${T}" x2="${X(0)}" y2="${B}" class="axis"/>`;
  const path = (fn, cls) => {
    let d = '';
    for (let i = 0; i <= 300; i++) {
      const t = -Math.PI + (3 * Math.PI * i) / 300;
      const y = Math.max(-yMax - 1, Math.min(yMax + 1, fn(t)));
      d += `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(y).toFixed(1)} `;
    }
    return `<path d="${d}" class="${cls}"/>`;
  };
  return { X, Y, g, path, set: (inner) => { svg.innerHTML = `<defs><clipPath id="${svg.id}-clip"><rect x="${L}" y="${T}" width="${Rr - L}" height="${B - T}"/></clipPath></defs>${g}<g clip-path="url(#${svg.id}-clip)">${inner}</g>`; } };
}
const fmtNum = (x) => { const r = Math.round(x * 100) / 100; return (r < 0 ? MINUS : '') + Math.abs(r); };

// グラフ（周期・平行移動）
(function createGraph() {
  const ids = ['g-A', 'g-k', 'g-p', 'g-c'];
  function draw() {
    const f = $('input[name="graph-fn"]:checked').value;
    const [A, k, p, c] = ids.map((id) => Number($('#' + id).value));
    const fn = (t) => A * Math.cos(k * (t - radOf(p))) * (f === 'cos') + A * Math.sin(k * (t - radOf(p))) * (f === 'sin') + c;
    const base = (t) => Math.sin(t) * (f === 'sin') + Math.cos(t) * (f === 'cos');
    const fr = plotFrame($('#graph'), 5);
    const hl = [Math.abs(A) + c, -Math.abs(A) + c].map((y) => `<line x1="40" y1="${fr.Y(y)}" x2="450" y2="${fr.Y(y)}" class="hl"/>`).join('');
    fr.set(fr.path(base, 'base') + hl + fr.path(fn, 'curve'));
    const kText = k === 1 ? '' : fmtNum(k);
    const inner = p === 0 ? `${kText}θ` : `${kText ? kText : ''}${kText ? '(' : ''}θ ${p > 0 ? '−' : '+'} ${piPlain(Math.abs(p))}${kText ? ')' : ''}`;
    $('#graph-eqn').textContent = `y = ${A === 1 ? '' : A === -1 ? MINUS : fmtNum(A)}${f}(${inner})${c === 0 ? '' : c > 0 ? ` + ${fmtNum(c)}` : ` − ${fmtNum(-c)}`}`;
    const period = 360 / k;
    $('#graph-facts').innerHTML = A === 0 ? '<b>A = 0 なので、グラフは直線 y = c になります</b>'
      : `<span>周期 <b>${Number.isInteger(period * 2) ? piPlain(period) : (2 * Math.PI / k).toFixed(2)}</b></span><span>最大値 <b>${fmtNum(Math.abs(A) + c)}</b></span><span>最小値 <b>${fmtNum(-Math.abs(A) + c)}</b></span><span>θ 方向の移動 <b>${piPlain(p)}</b></span>`;
  }
  ids.forEach((id) => $('#' + id).addEventListener('input', draw));
  $('#graph-fn').addEventListener('change', draw);
  draw();
})();

// 合成
(function createComp() {
  const S3 = Math.sqrt(3);
  const PRESETS = [['1, 1', 1, 1], ['1, √3', 1, S3], ['√3, 1', S3, 1], ['1, −1', 1, -1], ['√3, −1', S3, -1], ['−1, √3', -1, S3], ['3, 4', 3, 4]];
  $('#comp-presets').innerHTML = PRESETS.map(([t], i) => `<button type="button" class="chip" data-i="${i}">a, b = ${t}</button>`).join('');
  // スライダーは 0.25 刻みなので、√3 などの値と表示用の文字は別に持つ
  let a = 1, b = 1, label = null;
  function draw() {
    const r = Math.hypot(a, b), alpha = Math.atan2(b, a);
    const fr = plotFrame($('#comp-graph'), 4);
    fr.set(fr.path((t) => a * Math.sin(t), 'part s') + fr.path((t) => b * Math.cos(t), 'part c')
      + [r, -r].map((y) => `<line x1="40" y1="${fr.Y(y)}" x2="450" y2="${fr.Y(y)}" class="hl"/>`).join('')
      + fr.path((t) => a * Math.sin(t) + b * Math.cos(t), 'curve'));
    const aDeg = Math.round((alpha * 180) / Math.PI);
    const niceAlpha = Math.abs((alpha * 180) / Math.PI - aDeg) < 1e-6 && aDeg % 15 === 0;
    const r2 = a * a + b * b, niceR = Math.abs(r2 - Math.round(r2)) < 1e-6;
    const rText = r === 0 ? '0' : niceR ? (Number.isInteger(Math.sqrt(Math.round(r2))) ? String(Math.sqrt(Math.round(r2))) : `√${Math.round(r2)}`) : r.toFixed(2);
    const angleText = (deg) => (niceAlpha ? piPlain(deg) : `${deg.toFixed(1)}°`);
    const aText = angleText(niceAlpha ? aDeg : (alpha * 180) / Math.PI);
    const ab = label || `${fmtNum(a)}, ${fmtNum(b)}`;
    // 係数の 1 は書かない（−1 は − だけ）
    const coef = (t) => (t === '1' ? '' : t === MINUS + '1' ? MINUS : t);
    const [aT, bT] = ab.split(', ').map(coef);
    const absAlpha = angleText(Math.abs(niceAlpha ? aDeg : (alpha * 180) / Math.PI));
    $('#comp-eqn').textContent = r === 0 ? 'a = b = 0'
      : `${aT}sinθ ${bT.startsWith(MINUS) ? '− ' + bT.slice(1) : '+ ' + bT}cosθ = ${rText} sin(θ ${alpha < 0 ? '− ' + absAlpha : '+ ' + absAlpha})`;
    $('#comp-facts').innerHTML = `<span>r = √(a² + b²) = <b>${rText}</b></span><span>α = <b>${aText}</b></span><span>最大値 <b>${rText}</b>・最小値 <b>${r === 0 ? '0' : MINUS + rText}</b></span>`;
  }
  ['c-a', 'c-b'].forEach((id) => $('#' + id).addEventListener('input', () => { a = Number($('#c-a').value); b = Number($('#c-b').value); label = null; draw(); }));
  $('#comp-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-i]');
    if (!btn) return;
    [label, a, b] = PRESETS[Number(btn.dataset.i)];
    $('#c-a').value = a; $('#c-b').value = b;
    draw();
  });
  draw();
})();

/* ---------- ドリル ---------- */
$('#drill-topics').innerHTML = Object.entries(TOPICS).map(([k, v]) => `<label class="chip"><input type="checkbox" value="${k}" checked>${v.name}</label>`).join('');
const checkedValues = (sel) => [...document.querySelectorAll(`${sel} input:checked`)].map((el) => el.value);

const drill = (function createDrill() {
  const root = $('#drill-trainer');
  const KEYS = ['7', '8', '9', 'π', '√', '4', '5', '6', '/', '⌫', '1', '2', '3', '−', 'C', '0', '(', ')', ',', '+'];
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
            <input class="ans wide" id="drill-answer" type="text" aria-label="答え" autocapitalize="off" spellcheck="false">
            <span class="unit"></span>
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
    const isChoice = cur.ans.kind === 'choice';
    $('.typed', root).hidden = isChoice;
    $('.choice-list', root).innerHTML = isChoice ? cur.ans.options.map((o, i) => `<button type="button" class="btn choice" data-i="${i}">${o}</button>`).join('') : '';
    $('.unit', root).textContent = cur.unit || '';
    input.placeholder = cur.ans.kind === 'list' ? '例：π/6, 5π/6' : '例：5π/6、√3/2、2';
    $('.hint', root).innerHTML = `<b>ヒント</b>${cur.hint}`;
    for (const el of ['.hint', '.result', '.msg']) $(el, root).hidden = true;
    $('.hint-btn', root).hidden = false;
    $('.preview', root).textContent = '';
    input.value = '';
    input.disabled = false;
    submit.disabled = false;
    root.querySelectorAll('.keypad button').forEach((b) => { b.disabled = false; });
  }

  function preview() {
    const raw = input.value.trim();
    const box = $('.preview', root);
    if (!raw) { box.textContent = ''; return; }
    if (cur.ans.kind === 'list') {
      const vs = parseList(raw);
      box.innerHTML = vs ? `読み取った値：<span class="v">${vs.map((v) => `≈ ${Number(v.toFixed(4))}`).join('、')}</span>` : '「π/6, 5π/6」のようにカンマで区切って入力してください';
    } else {
      const v = parseValue(raw);
      box.innerHTML = v === null ? '式として読めません（例：5π/6、√3/2、2）' : `読み取った値：<span class="v">≈ ${Number(v.toFixed(6))}</span>`;
    }
  }

  function finish(ok, raw) {
    session.all += 1;
    if (ok) { session.ok += 1; session.streak += 1; } else { session.streak = 0; }
    addStat('drill', ok);
    $('.s-ok', root).textContent = session.ok;
    $('.s-all', root).textContent = session.all;
    $('.s-streak', root).textContent = session.streak;
    const a = cur.ans;
    const notRationalized = ok && a.kind === 'num' && raw && /\/\(?r/.test(normalize(raw));
    const result = $('.result', root);
    result.innerHTML = `
      <p class="verdict ${ok ? 'ok' : 'ng'}">${ok ? '○ 正解！' : '× 不正解'}${notRationalized ? '　分母を有理化すると ' + a.html : ''}</p>
      <p class="why"><b>使う公式</b>${cur.why}</p>
      <ol class="sol">${cur.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <p class="final">答え：${a.kind === 'list' ? 'θ = ' : ''}${a.html}${cur.unit || ''}</p>
      <button type="button" class="btn primary next-btn">次の問題へ</button>`;
    result.hidden = false;
    input.disabled = true;
    submit.disabled = true;
    root.querySelectorAll('.keypad button').forEach((b) => { b.disabled = true; });
    $('.hint-btn', root).hidden = true;
    $('.next-btn', result).focus({ preventScroll: true });
  }

  function check() {
    const raw = input.value.trim();
    const a = cur.ans;
    let ok, readable;
    if (a.kind === 'list') {
      const vs = parseList(raw);
      readable = !!vs;
      const want = [...a.vs].sort((x, y) => x - y);
      ok = readable && vs.length === want.length && vs.every((v, i) => near(v, want[i]));
    } else {
      const v = parseValue(raw);
      readable = v !== null;
      ok = readable && near(v, a.v);
    }
    if (!readable) {
      $('.msg', root).textContent = a.kind === 'list' ? '答えを「π/6, 5π/6」のようにカンマで区切って入力してください。' : '答えを「5π/6」「√3/2」のように入力してください。';
      $('.msg', root).hidden = false;
      return;
    }
    $('.msg', root).hidden = true;
    finish(ok, raw);
  }

  $('form', root).addEventListener('submit', (e) => { e.preventDefault(); check(); });
  input.addEventListener('input', preview);
  $('.keypad', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || input.disabled) return;
    const k = b.dataset.k;
    if (k === '⌫') input.value = input.value.slice(0, -1);
    else if (k === 'C') input.value = '';
    else input.value += k === ',' ? ', ' : k;
    preview();
  });
  $('.choice-list', root).addEventListener('click', (e) => {
    const b = e.target.closest('.choice');
    if (!b || b.disabled) return;
    const i = Number(b.dataset.i);
    root.querySelectorAll('.choice-list .choice').forEach((x, j) => {
      x.disabled = true;
      if (j === cur.ans.correct) x.classList.add('correct');
      else if (j === i) x.classList.add('wrong');
    });
    finish(i === cur.ans.correct, '');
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
const VIEWS = ['home', 'guide', 'lab', 'drill'];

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
route();

'use strict';

/* data.js（GENS, TOPICS, 有名角の表、R などの道具）を先に読み込むこと */

const $ = (sel, el = document) => el.querySelector(sel);

/* ---------- 記録（この端末のブラウザに保存） ---------- */
const STORE = 'trig-navi-v1';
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
// 全角や記号のゆれをそろえる（√ は r、マイナスは -）
function normalize(raw) {
  return raw
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−ー－‐]/g, '-').replace(/[／÷]/g, '/').replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/ルート|√/g, 'r').replace(/[×＊]/g, '*').replace(/[°度\s]/g, '');
}

// √・分数・かっこ・マイナスを含む式を数として読む。読めなければ null
function parseValue(raw) {
  const s = normalize(raw);
  if (!s || /[^0-9.r()+\-*/]/.test(s)) return null;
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
      else if (peek() !== undefined && /[0-9.r(]/.test(peek())) v *= unary(); // 2√3 のようなかけ算の省略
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

// 「30, 150」「30°、150°」などを角度の並びとして読む
function parseAngles(raw) {
  const parts = raw
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[°度θ=＝]/g, ' ')
    .split(/[,、，\s]+/).filter(Boolean);
  if (!parts.length || parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null;
  return [...new Set(parts.map(Number))].sort((a, b) => a - b);
}

const ansText = (a, unit = '') => (a.kind === 'deg' ? a.list.map(deg).join('、') : rhtml(a.r) + unit);

/* ---------- 公式まとめ・見分け方 ---------- */
$('#which').innerHTML = `<tr><th>分かっているもの</th><th>使う公式</th></tr>${WHICH.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}`;
$('#def-fig').innerHTML = rightTriFig(R(3), R(4), R(5), ['a', 'b', 'c']);
$('#notation-fig').innerHTML = triFig({ a: 'a', b: 'b', c: 'c', A: 'A', B: 'B', C: 'C' });
$('#pitfalls-list').innerHTML = PITFALLS.map((p) => `<li>${p}</li>`).join('');
$('#value-table').innerHTML = `
  <tr><th>θ</th>${ANGLES.map((d) => `<th>${d}°</th>`).join('')}</tr>
  ${['sin', 'cos', 'tan'].map((f) => `<tr><th>${f}θ</th>${ANGLES.map((d) => {
    const r = TRIG[f][d];
    return `<td class="${r && r.p < 0 ? 'neg' : ''}">${trigText(f, d)}</td>`;
  }).join('')}</tr>`).join('')}`;

/* ---------- 図で確かめる（単位円） ---------- */
(function createLab() {
  const svg = $('#unit-circle');
  const slider = $('#theta');
  const O = [230, 240], U = 130;          // 原点の位置と、長さ1の大きさ
  const X = (x) => O[0] + x * U, Y = (y) => O[1] - y * U;
  const SPECIAL = [0, 30, 45, 60, 90, 120, 135, 150, 180];
  $('#theta-chips').innerHTML = SPECIAL.map((d) => `<button type="button" class="chip" data-d="${d}">${d}°</button>`).join('');

  function draw(t) {
    const r = (t * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const tn = Math.abs(c) < 1e-9 ? null : s / c;
    const mirror = $('#show-mirror').checked;
    const arcR = 0.18, large = t > 180 ? 1 : 0;
    // T(1, tanθ) は動径（鈍角ならその反対向きの延長）と直線 x = 1 の交点。
    // 値を切り詰めると直線の向きが変わってしまうので、正しい値のまま描き、図の外は切り取る
    const H = 470;
    const tInView = tn !== null && Y(tn) > 8 && Y(tn) < H - 8;
    svg.innerHTML = `
      <defs><clipPath id="clip"><rect x="0" y="0" width="460" height="${H}"/></clipPath></defs>
      <line x1="20" y1="${Y(0)}" x2="440" y2="${Y(0)}" class="axis"/>
      <line x1="${X(0)}" y1="${Y(1.25)}" x2="${X(0)}" y2="${H - 10}" class="axis"/>
      <text x="444" y="${Y(0) + 4}">x</text><text x="${X(0) + 6}" y="${Y(1.25) + 10}">y</text>
      <path d="M ${X(-1)} ${Y(0)} A ${U} ${U} 0 0 1 ${X(1)} ${Y(0)}" class="circle"/>
      <text x="${X(1) - 4}" y="${Y(0) + 18}">1</text><text x="${X(-1) - 14}" y="${Y(0) + 18}">−1</text><text x="${X(0) - 16}" y="${Y(0) + 18}">O</text>
      <g clip-path="url(#clip)">
        ${tn !== null ? `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(tn)}" class="tanl" opacity="0.5"/>
        <line x1="${X(1)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(tn)}" class="tanl"/>` : ''}
      </g>
      ${tInView && Math.abs(tn) > 1e-9 ? `<circle cx="${X(1)}" cy="${Y(tn)}" r="5" class="tan-pt"/><text x="${X(1) + 8}" y="${Y(tn) + 4}">T</text>` : ''}
      ${mirror ? `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(-c)}" y2="${Y(s)}" class="mirror"/>
        <line x1="${X(-c)}" y1="${Y(s)}" x2="${X(c)}" y2="${Y(s)}" class="mirror"/>
        <circle cx="${X(-c)}" cy="${Y(s)}" r="5" class="mirror-pt"/>
        <text x="${X(-c) + (c > 0 ? -88 : 8)}" y="${Y(s) - 8}">Q（180°−θ）</text>` : ''}
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(0)}" class="cosl"/>
      <line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(s)}" class="sinl"/>
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(s)}" class="radius"/>
      <path d="M ${X(arcR)} ${Y(0)} A ${arcR * U} ${arcR * U} 0 ${large} 0 ${X(arcR * c)} ${Y(arcR * s)}" class="arc"/>
      <text x="${X(0.26 * Math.cos(r / 2))}" y="${Y(0.26 * Math.sin(r / 2)) + 4}">θ</text>
      <circle cx="${X(c)}" cy="${Y(s)}" r="9" class="handle"/>
      <text x="${X(c) + (c >= 0 ? 12 : -12)}" y="${Y(s) - 12}" text-anchor="${c >= 0 ? 'start' : 'end'}">P(cosθ, sinθ)</text>
    `;
    $('#theta-text').textContent = `${t}°`;
    const special = SPECIAL.includes(t);
    const show = (f, v) => {
      $(`#r-${f}`).innerHTML = special ? trigText(f, t) : '—';
      $(`#d-${f}`).textContent = v === null ? '' : `≈ ${v.toFixed(4)}`;
    };
    show('sin', s); show('cos', c); show('tan', tn);
    if (tn === null) { $('#r-tan').textContent = 'なし'; $('#d-tan').textContent = 'x = 0 なので定義されない'; }
    $('#lab-note').textContent =
      t === 0 || t === 180 ? '点 P が x 軸上にあるので、sinθ = 0。'
      : t === 90 ? '点 P が真上にあるので cosθ = 0。tanθ は（0 で割ることになるので）定義されません。'
      : t < 90 ? '鋭角では P は右上にあるので、sin・cos・tan はすべて正。'
      : '鈍角では P は左上（x < 0）にあるので、cosθ と tanθ は負。sinθ は正のまま。tan は、動径 OP を O の反対側へのばした線と直線 x = 1 の交点で見ます。';
    if (tn !== null && !tInView) $('#lab-note').textContent += `（tanθ ≈ ${tn.toFixed(2)} なので、点 T(1, tanθ) は図の${tn > 0 ? '上' : '下'}の外にあります）`;
    svg.setAttribute('aria-label', `単位円と角θ = ${t}°`);
  }

  function set(t) {
    slider.value = t;
    draw(t);
  }
  slider.addEventListener('input', () => draw(Number(slider.value)));
  $('#show-mirror').addEventListener('change', () => draw(Number(slider.value)));
  $('#theta-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) set(Number(b.dataset.d)); });

  // 点 P をドラッグして角度を変える（有名角の近くでは吸いつく）
  let dragging = false;
  function fromPointer(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    let t = Math.round((Math.atan2(O[1] - p.y, p.x - O[0]) * 180) / Math.PI);
    if (t < 0) t = p.x > O[0] ? 0 : 180;
    const near = SPECIAL.find((d) => Math.abs(d - t) <= 2);
    set(near ?? t);
  }
  svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); fromPointer(e); });
  svg.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
  svg.addEventListener('pointerup', () => { dragging = false; });
  draw(Number(slider.value));
})();

/* ---------- ドリル ---------- */
$('#drill-topics').innerHTML = Object.entries(TOPICS).map(([k, v]) => `<label class="chip"><input type="checkbox" value="${k}" checked>${v.name}</label>`).join('');
const checkedValues = (sel) => [...document.querySelectorAll(`${sel} input:checked`)].map((el) => el.value);

const drill = (function createDrill() {
  const root = $('#drill-trainer');
  const KEYS = ['7', '8', '9', '√', '/', '⌫', '4', '5', '6', '−', '(', 'C', '1', '2', '3', '0', ')', ','];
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
        <form class="answer-row" autocomplete="off">
          <input class="ans wide" id="drill-answer" type="text" aria-label="答え" autocapitalize="off" spellcheck="false">
          <span class="unit"></span>
          <button type="submit" class="btn primary">答え合わせ</button>
        </form>
        <p class="preview" aria-live="polite"></p>
        <div class="keypad">${KEYS.map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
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
  // スマホでは画面のキーボードを出さず、下のボタンで入力する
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
    $('.figbox', root).innerHTML = cur.fig ? cur.fig + (cur.fig.includes('aria-label="三角形ABC"') ? '<p class="fig-note">※ 図の形は正確ではありません</p>' : '') : '';
    $('.unit', root).textContent = cur.unit || (cur.ans.kind === 'deg' ? '°' : '');
    input.placeholder = cur.ans.kind === 'deg' ? '例：30, 150' : '例：√3/2、2√6、−1/2';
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
    if (cur.ans.kind === 'deg') {
      const a = parseAngles(raw);
      box.innerHTML = a ? `読み取った角度：<span class="v">${a.map(deg).join('、')}</span>` : '角度を「30, 150」のように入力してください';
    } else {
      const v = parseValue(raw);
      box.innerHTML = v === null ? '式として読めません（例：√3/2、2√6、−1/2）' : `読み取った値：<span class="v">≈ ${Number(v.toFixed(6))}</span>`;
    }
  }

  function check() {
    const raw = input.value.trim();
    const a = cur.ans;
    let ok, readable;
    if (a.kind === 'deg') {
      const got = parseAngles(raw);
      readable = !!got;
      ok = readable && got.length === a.list.length && got.every((x, i) => Math.abs(x - a.list[i]) < 1e-9);
    } else {
      const v = parseValue(raw);
      readable = v !== null;
      const target = val(a.r);
      ok = readable && Math.abs(v - target) < 1e-6 * Math.max(1, Math.abs(target));
    }
    if (!readable) {
      $('.msg', root).textContent = a.kind === 'deg' ? '角度を「30, 150」のように数字で入力してください。' : '答えを「√3/2」「2√6」「−1/2」のように入力してください。';
      $('.msg', root).hidden = false;
      return;
    }
    $('.msg', root).hidden = true;
    session.all += 1;
    if (ok) { session.ok += 1; session.streak += 1; } else { session.streak = 0; }
    addStat('drill', ok);
    $('.s-ok', root).textContent = session.ok;
    $('.s-all', root).textContent = session.all;
    $('.s-streak', root).textContent = session.streak;

    // 分母に √ が残っている正解には、有理化した形を添える
    const notRationalized = ok && a.kind === 'num' && /\/\(?r/.test(normalize(raw)) && a.r.m !== 1;
    const result = $('.result', root);
    result.innerHTML = `
      <p class="verdict ${ok ? 'ok' : 'ng'}">${ok ? '○ 正解！' : '× 不正解'}${notRationalized ? '　分母を有理化すると ' + rhtml(a.r) : ''}</p>
      <p class="why"><b>使う公式</b>${cur.why}</p>
      <ol class="sol">${cur.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <p class="final">答え：${a.kind === 'deg' ? (cur.q.includes('θ を求めよ') ? 'θ = ' : '') : ''}${ansText(a, cur.unit || '')}</p>
      <button type="button" class="btn primary next-btn">次の問題へ</button>`;
    result.hidden = false;
    input.disabled = true;
    submit.disabled = true;
    root.querySelectorAll('.keypad button').forEach((b) => { b.disabled = true; });
    $('.hint-btn', root).hidden = true;
    $('.next-btn', result).focus({ preventScroll: true });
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

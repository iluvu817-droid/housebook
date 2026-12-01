/* 냉동 집밥 레시피북 — 178가지 냉동 밀키트/밀프렙 */
'use strict';

const LS_CUSTOM = 'ddiane-freezer-custom-v1';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const CAT_EMOJI = { meat: '🥩', soup: '🍲', bowl: '🍱', fish: '🐟', side: '🥢', sauce: '🥫', baby: '👶' };
const CAT_COLOR = { meat: '#C8452C', soup: '#1F6E8C', bowl: '#8A6C1F', fish: '#146B66', side: '#586B3C', sauce: '#9A3A62', baby: '#6B4E9E' };
/* 인쇄 표지 앞면 사진 (PDF 표지와 같은 6장) */
const COVER_PHOTOS = ['goguma-broccoli', 'kimchi-bokkeumbap', 'garlic-shrimp', 'boneless-dakgalbi', 'yubu-jorim', 'kabocha-soup'];
const COVER_TIPS = [
  '조리한 요리는 완전히 식힌 뒤 한 끼 분량으로 소분해 얼립니다.',
  '해동은 전날 냉장 해동이 기본, 급하면 전자레인지로 데운 뒤 바로 조리합니다.',
  '국·찌개는 국물까지 얼려야 맛이 살고, 2~4주 안에 먹는 게 좋습니다.',
  '이번 달 제철 재료는 초록 배지로, 원문 레시피는 QR로 바로 열 수 있습니다.',
];

const state = {
  q: '',
  cat: 'all',
  seasonal: false,
  month: new Date().getMonth() + 1,
  data: { categories: [], recipes: [] },
  custom: [],
  openId: null,
};

/* ---------- 유틸 ---------- */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');

function seasonMonths(label) {
  const m = /^(\d{1,2})(?:\s*[~\-]\s*(\d{1,2}))?\s*월?$/.exec(String(label).trim());
  if (!m) return [];
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  const out = [];
  if (a <= b) { for (let i = a; i <= b; i++) out.push(i); }
  else { for (let i = a; i <= 12; i++) out.push(i); for (let i = 1; i <= b; i++) out.push(i); }
  return out;
}
const isSeasonalNow = (ing, month) => !!ing.season && seasonMonths(ing.season).includes(month);
const seasonalOf = (r) => (r.ingredients || []).filter((i) => isSeasonalNow(i, state.month));

function all() {
  return [...state.data.recipes, ...state.custom];
}
function byId(id) {
  return all().find((r) => r.id === id) || null;
}
function catOf(r) {
  return state.data.categories.find((c) => c.id === r.category) || { label: '기타', emoji: '🍽️', id: r.category };
}

/* ---------- 필터 ---------- */
function matches(r) {
  if (state.cat !== 'all' && r.category !== state.cat) return false;
  if (state.seasonal && seasonalOf(r).length === 0) return false;
  const q = norm(state.q);
  if (!q) return true;
  const hay = [
    r.title, r.subtitle, catOf(r).label, r.freeze, r.thaw, r.servings,
    ...(r.ingredients || []).map((i) => i.name + ' ' + (i.amount || '') + ' ' + (i.season || '')),
    ...(r.steps || []), ...(r.tips || []), ...(r.uses || []), r.source && r.source.channel,
  ].map(norm).join('|');
  return q.split('|').every((part) => hay.includes(part));
}

/* ---------- 렌더 ---------- */
function renderChips() {
  const wrap = $('#cats');
  const cats = [{ id: 'all', label: '전체', emoji: '❄️' }, ...state.data.categories];
  wrap.innerHTML = cats.map((c) => `
    <button class="chip ${state.cat === c.id ? 'active' : ''}" data-cat="${esc(c.id)}"
            aria-selected="${state.cat === c.id}">${c.emoji ? c.emoji + ' ' : ''}${esc(c.label)}</button>`).join('');
  $$('#cats .chip').forEach((b) => b.addEventListener('click', () => {
    state.cat = b.dataset.cat;
    renderChips();
    renderGrid();
  }));
}

function mediaFor(r, cls = 'card-media') {
  if (r.image) {
    return `<div class="${cls}"><img src="${esc(r.image)}" alt="${esc(r.title)}" loading="lazy"
              onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'fallback',textContent:'${CAT_EMOJI[r.category] || '🍽️'}'}))"></div>`;
  }
  const local = r.custom ? '' : `./assets/img/${esc(r.id)}.jpg`;
  if (local) {
    return `<div class="${cls}"><img src="${local}" alt="${esc(r.title)}" loading="lazy"
              onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'fallback',textContent:'${CAT_EMOJI[r.category] || '🍽️'}'}))"></div>`;
  }
  return `<div class="${cls}"><div class="fallback">${CAT_EMOJI[r.category] || '🍽️'}</div></div>`;
}

function renderGrid() {
  const list = all().filter(matches);
  const q = norm(state.q);
  const rank = (r) => {
    if (!q) return 0;
    if (norm(r.title).includes(q)) return 0;
    if (norm(r.subtitle).includes(q)) return 1;
    if ((r.ingredients || []).some((i) => norm(i.name).includes(q))) return 2;
    return 3;
  };
  list.sort((a, b) => rank(a) - rank(b));
  const grid = $('#grid');
  $('#count').textContent = `${list.length}개 레시피`;
  if (!list.length) {
    grid.innerHTML = `<div class="empty"><b>찾는 레시피가 없어요</b>
      다른 재료로 검색하거나 필터를 풀어 보세요.</div>`;
    return;
  }
  grid.innerHTML = list.map((r) => {
    const cat = catOf(r);
    const seasons = seasonalOf(r);
    return `<button class="card ${r.custom ? 'is-custom' : ''}" data-id="${esc(r.id)}" aria-label="${esc(r.title)} 상세 보기">
      ${mediaFor(r)}
      <div class="card-badges">
        <span class="badge">${esc(cat.label)}</span>
        ${r.kids ? '<span class="badge kids">아이랑 같이</span>' : ''}
        ${r.custom ? '<span class="badge mine">내 레시피</span>' : ''}
      </div>
      <div class="card-body">
        <h2>${esc(r.title)}</h2>
        <p class="sub">${esc(r.subtitle || '')}</p>
        <div class="meta">
          ${r.freeze ? `<span class="m-freeze">❄ ${esc(r.freeze)}</span>` : ''}
          ${r.thaw ? `<span class="m-thaw">♨ ${esc(r.thaw)}</span>` : ''}
        </div>
        ${seasons.length ? `<div class="season-row">${seasons.slice(0, 3).map((i) =>
          `<span class="season-chip">${esc(i.name)} ${esc(i.season)} 제철</span>`).join('')}</div>` : ''}
      </div>
    </button>`;
  }).join('');
  $$('#grid .card').forEach((el) => el.addEventListener('click', () => openDetail(el.dataset.id)));
}

/* ---------- 상세 ---------- */
function openDetail(id) {
  const r = byId(id);
  if (!r) return;
  state.openId = id;
  const cat = catOf(r);
  const ings = (r.ingredients || []).map((i) => `<li>
      <span class="n">${esc(i.name)}</span>
      ${i.season ? `<span class="season">${esc(i.season)} 제철</span>` : ''}
      <span class="dots"></span><span class="a">${esc(i.amount || '')}</span>
    </li>`).join('');
  const steps = (r.steps || []).map((s) => `<li>${esc(s)}</li>`).join('');
  const tips = (r.tips || []).map((t) => `<p>${esc(t)}</p>`).join('');
  const hasQR = !r.custom && !r.image;
  const srcUrl = r.source && r.source.url;

  $('#sheetBody').innerHTML = `
    <div class="hero">
      ${r.image
        ? `<img src="${esc(r.image)}" alt="${esc(r.title)}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'fallback',textContent:'${CAT_EMOJI[r.category] || '🍽️'}'}))">`
        : (r.custom
          ? `<div class="fallback">${CAT_EMOJI[r.category] || '🍽️'}</div>`
          : `<img src="./assets/img/${esc(r.id)}.jpg" alt="${esc(r.title)}">`)}
      <div class="hero-shade">
        <h2 id="mTitle">${esc(r.title)}</h2>
        <p>${esc(r.subtitle || '')}</p>
      </div>
    </div>
    <div class="sheet-body">
      <div class="tags">
        <span class="tag">${cat.emoji || ''} ${esc(cat.label)}</span>
        ${r.kids ? '<span class="tag kids">👶 아이랑 같이</span>' : ''}
        ${r.custom ? '<span class="tag">내가 추가한 레시피</span>' : ''}
      </div>
      <div class="facts">
        <div class="fact freeze"><b>냉동 보관</b><span>${esc((r.freeze || '-').replace(/^냉동\s*/, ''))}</span></div>
        <div class="fact thaw"><b>해동 방법</b><span>${esc(r.thaw || '-')}</span></div>
      </div>
      ${(r.uses || []).length ? `<div class="uses"><b>활용 요리</b><span>${r.uses.map(esc).join(' · ')}</span></div>` : ''}
      <h3>재료 <em>${esc(r.servings || '')}</em></h3>
      <ul class="ing">${ings || '<li>재료를 적어 두지 않았어요</li>'}</ul>
      <h3>만들기</h3>
      <ol class="steps">${steps || '<li>조리 순서가 없어요</li>'}</ol>
      ${tips ? `<div class="tipbox"><b>꿀팁</b>${tips}</div>` : ''}
      <div class="source">
        ${srcUrl ? `<a class="btn primary" href="${esc(srcUrl)}" target="_blank" rel="noopener">원문 레시피 열기 ↗</a>` : ''}
        ${r.source && r.source.photo ? `<a class="btn" href="${esc(r.source.photo)}" target="_blank" rel="noopener">사진 더 보기 ↗</a>` : ''}
        ${hasQR ? '<button class="btn" id="qrToggle">QR 보기</button>' : ''}
      </div>
      ${hasQR ? `<div class="qr-box" id="qrBox" hidden>
          <img src="./assets/qr/${esc(r.id)}.png" alt="원문 링크 QR 코드" width="150" height="150">
          <p>휴대폰 카메라로 찍으면 원문 레시피로 이동해요.</p>
        </div>` : ''}
      ${r.custom ? `<div class="owner-actions">
          <button class="btn ghost" id="editBtn">수정</button>
          <button class="btn danger" id="delBtn">삭제</button>
        </div>` : ''}
    </div>`;

  const modal = $('#modal');
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  $('.sheet-scroll', modal).scrollTop = 0;

  const qrBtn = $('#qrToggle');
  if (qrBtn) qrBtn.addEventListener('click', () => {
    const box = $('#qrBox');
    box.hidden = !box.hidden;
    qrBtn.textContent = box.hidden ? 'QR 보기' : 'QR 닫기';
  });
  if (r.custom) {
    $('#editBtn').addEventListener('click', () => { closeModal(); openForm(r); });
    $('#delBtn').addEventListener('click', () => {
      if (!confirm(`"${r.title}"을(를) 삭제할까요?`)) return;
      state.custom = state.custom.filter((x) => x.id !== r.id);
      saveCustom(); closeModal(); renderGrid();
    });
  }
}

function closeModal() {
  $('#modal').hidden = true;
  document.body.style.overflow = '';
  state.openId = null;
}

/* ---------- 내 레시피 ---------- */
function loadCustom() {
  try {
    const raw = localStorage.getItem(LS_CUSTOM);
    state.custom = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(state.custom)) state.custom = [];
  } catch (e) { state.custom = []; }
}
function saveCustom() {
  try { localStorage.setItem(LS_CUSTOM, JSON.stringify(state.custom)); } catch (e) { alert('저장 공간이 부족해 저장하지 못했어요.'); }
}

function parseIngredients(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    let season = null;
    const m = /\(([^)]*?월[^)]*)\)/.exec(line);
    if (m) {
      season = m[1].replace(/제철/g, '').trim();
      line = line.replace(m[0], '').trim();
    }
    const mm = /^(.*?)\s+([\d./]+.*)$/.exec(line);
    return mm ? { name: mm[1].trim(), amount: mm[2].trim(), season } : { name: line, amount: '', season };
  });
}

function openForm(r = null) {
  const form = $('#recipeForm');
  form.reset();
  $('#fTitle').textContent = r ? '레시피 수정' : '내 레시피 추가';
  form.dataset.editId = r ? r.id : '';
  if (r) {
    form.title.value = r.title || '';
    form.category.value = r.category || 'meat';
    form.freeze.value = r.freeze || '';
    form.thaw.value = r.thaw || '';
    form.servings.value = r.servings || '';
    form.ingredients.value = (r.ingredients || []).map((i) =>
      i.name + (i.amount ? ' ' + i.amount : '') + (i.season ? ` (${i.season})` : '')).join('\n');
    form.steps.value = (r.steps || []).join('\n');
    form.tips.value = (r.tips || []).join('\n');
    form.url.value = (r.source && r.source.url) || '';
    form.image.value = r.image || '';
    form.kids.checked = !!r.kids;
  }
  $('#formModal').hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeForm() {
  $('#formModal').hidden = true;
  document.body.style.overflow = state.openId ? 'hidden' : '';
}

function submitForm(e) {
  e.preventDefault();
  const f = e.target;
  const editId = f.dataset.editId;
  const url = f.url.value.trim();
  const rec = {
    id: editId || 'c-' + Date.now().toString(36),
    custom: true,
    title: f.title.value.trim().slice(0, 40),
    category: f.category.value,
    kids: f.kids.checked,
    freeze: f.freeze.value.trim(),
    thaw: f.thaw.value.trim(),
    servings: f.servings.value.trim(),
    ingredients: parseIngredients(f.ingredients.value),
    steps: f.steps.value.split('\n').map((s) => s.trim()).filter(Boolean),
    tips: f.tips.value.split('\n').map((s) => s.trim()).filter(Boolean),
    image: f.image.value.trim(),
    source: url ? { url, channel: '내가 저장한 링크', platform: '링크' } : null,
    subtitle: '내가 추가한 레시피',
  };
  if (editId) {
    state.custom = state.custom.map((x) => (x.id === editId ? { ...x, ...rec } : x));
  } else {
    state.custom.unshift(rec);
  }
  saveCustom();
  closeForm();
  renderGrid();
  openDetail(rec.id);
}

/* ---------- 인쇄 (A4 가로 · A5 × 2) ---------- */
/* 표지 1장: 오른쪽 A5 = 앞표지, 왼쪽 A5 = 목차·뒤표지 (A4 반 접어 쓰는 구조) */
function coverSheet() {
  const recs = state.data.recipes || [];
  const cats = state.data.categories || [];
  if (!recs.length) return '';
  const groups = cats.map((c) => {
    const items = recs.map((r, i) => ({ r, n: i + 1 })).filter((x) => x.r.category === c.id);
    if (!items.length) return '';
    return `<div class="cv-group" style="--ac:${CAT_COLOR[c.id] || '#586B3C'}">
      <h4><i></i>${esc(c.label)}<span>${items.length}</span></h4>
      <ul>${items.map((x) => `<li><b>${String(x.n).padStart(2, '0')}</b>${esc(x.r.title)}</li>`).join('')}</ul>
    </div>`;
  }).join('');
  return `<div class="print-sheet cover">
    <div class="cover-pane back">
      <p class="cv-kicker">냉동 집밥 레시피북</p>
      <h2 class="cv-title">목차</h2>
      <p class="cv-meta">${recs.length}가지 · 카테고리별</p>
      <div class="cv-line"></div>
      <div class="cv-index">${groups}</div>
      <div class="cv-tips">
        <b>냉동 보관 · 해동 기본 팁</b>
        ${COVER_TIPS.map((t) => `<p>${esc(t)}</p>`).join('')}
      </div>
      <p class="cv-foot">냉동 집밥 레시피북 · A4 반 접어 쓰는 A5 레시피북</p>
    </div>
    <div class="cover-pane front">
      <div class="cv-grid">${COVER_PHOTOS.map((id) => `<img src="./assets/img/${id}.jpg" alt="">`).join('')}</div>
      <div class="cv-front-text">
        <h1>냉동&nbsp;집밥<br>레시피북</h1>
        <p class="cv-sub">${recs.length}가지 밀프랩 &amp; 아이반찬</p>
        <div class="cv-rule"></div>
        <p class="cv-desc">주말에 만들어 두고, 꺼내서 데우기만 하면 되는 한 끼</p>
        <div class="cv-chips"><span class="c1">제철 재료 표시</span><span class="c2">원문 QR ${recs.length}개</span><span class="c3">보관·해동 팁</span></div>
      </div>
    </div>
  </div>`;
}

function buildPrint() {
  const list = all().filter(matches);
  const pages = [];
  for (let i = 0; i < list.length; i += 2) pages.push(list.slice(i, i + 2));
  $('#printRoot').innerHTML = coverSheet() + pages.map((pair) => `<div class="print-sheet">${pair.map((r) => {
    const cat = catOf(r);
    const img = r.image || (!r.custom ? `./assets/img/${r.id}.jpg` : '');
    return `<section class="print-card">
      <div class="p-media">
        ${img ? `<img src="${esc(img)}" alt="">` : ''}
        <div class="p-shade"></div>
        <div class="p-title">
          <span class="cat">${esc(cat.label)}</span>
          <h2>${esc(r.title)}</h2>
          <p>${esc(r.subtitle || '')}</p>
        </div>
      </div>
      <div class="p-body">
        <div class="p-facts">
          <div class="p-fact freeze"><b>냉동 보관</b><span>${esc((r.freeze || '-').replace(/^냉동\s*/, ''))}</span></div>
          <div class="p-fact thaw"><b>해동 방법</b><span>${esc(r.thaw || '-')}</span></div>
        </div>
        ${(r.uses || []).length ? `<div class="p-uses"><b>활용 요리</b><span>${r.uses.map(esc).join(' · ')}</span></div>` : ''}
        <div class="p-cols">
          <div class="p-ing"><h3>재료 ${esc(r.servings || '')}</h3><ul>${(r.ingredients || []).map((i) =>
            `<li>${esc(i.name)}${i.season ? `<span class="s">(${esc(i.season)} 제철)</span>` : ''}<span class="d"></span><span>${esc(i.amount || '')}</span></li>`).join('')}</ul></div>
          <div class="p-steps"><h3>만들기</h3><ol>${(r.steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
        </div>
        ${(r.tips || []).length ? `<div class="p-tip"><b>꿀팁</b>${r.tips.map((t) => `<span>${esc(t)}</span>`).join('<br>')}</div>` : ''}
        <div class="p-foot">
          ${(r.custom || r.image) ? '' : `<img src="./assets/qr/${esc(r.id)}.png" alt="QR">`}
          <div class="p-src">
            <span class="plat">${esc(r.source ? r.source.platform : '내 레시피')}</span>
            <span class="name">${esc(r.source ? r.source.channel : '직접 추가')}</span>
            <span class="note">QR 찍으면 원문 레시피로</span>
          </div>
        </div>
      </div>
    </section>`;
  }).join('')}</div>`).join('');
}

function doPrint() {
  buildPrint();
  // 표지·카드 사진이 다 그려진 뒤에 인쇄 창을 연다 (이미지가 늦어도 1.5초에 반드시 연다)
  let fired = false;
  const fire = () => { if (!fired) { fired = true; window.print(); } };
  const imgs = $$('#printRoot img');
  let pending = imgs.length;
  if (!pending) { setTimeout(fire, 120); return; }
  const done = () => { if (--pending <= 0) setTimeout(fire, 80); };
  imgs.forEach((im) => {
    if (im.complete && im.naturalWidth) { done(); return; }
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', done, { once: true });
  });
  setTimeout(fire, 1500);
}

/* ---------- 인쇄 메뉴 (iOS 홈 화면 앱 대응) ---------- */
const PDF_URL = () => new URL('./assets/pdf/freezer-recipes-a5x2.pdf', location.href).href;
const isStandalone = () => !!(window.navigator.standalone ||
  (window.matchMedia && matchMedia('(display-mode: standalone)').matches));

function openPrintMenu() {
  const m = $('#printModal');
  if (!m) { doPrint(); return; }
  m.hidden = false;
  document.body.style.overflow = 'hidden';
  const copy = $('#copyPdfUrl');
  if (copy) copy.textContent = '🔗 PDF 주소 복사';
}

function closePrintMenu() {
  const m = $('#printModal');
  if (!m) return;
  m.hidden = true;
  if ($('#modal').hidden && $('#formModal').hidden) document.body.style.overflow = '';
}

function copyPdfUrl() {
  const btn = $('#copyPdfUrl');
  const url = PDF_URL();
  const ok = () => { if (btn) btn.textContent = '✅ 주소를 복사했습니다 — 사파리 주소창에 붙여넣기'; };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(ok).catch(() => { window.prompt('이 주소를 복사해 사파리에 붙여넣어 주세요', url); });
  } else {
    window.prompt('이 주소를 복사해 사파리에 붙여넣어 주세요', url);
  }
}

/* ---------- 시작 ---------- */
function bind() {
  $('#q').addEventListener('input', (e) => {
    state.q = e.target.value;
    $('#clearQ').hidden = !state.q;
    renderGrid();
  });
  $('#clearQ').addEventListener('click', () => {
    state.q = '';
    $('#q').value = '';
    $('#clearQ').hidden = true;
    renderGrid();
    $('#q').focus();
  });
  $('#seasonal').addEventListener('click', (e) => {
    state.seasonal = !state.seasonal;
    e.currentTarget.classList.toggle('on', state.seasonal);
    e.currentTarget.setAttribute('aria-pressed', String(state.seasonal));
    renderGrid();
  });
  $('#addBtn').addEventListener('click', () => openForm());
  // 🖨️ 를 누르면 먼저 인쇄 메뉴(아이폰·홈 화면 앱에서도 동작)를 띄운다
  $('#printBtn').addEventListener('click', openPrintMenu);
  $$('[data-close-print]').forEach((el) => el.addEventListener('click', closePrintMenu));
  $('#webPrint').addEventListener('click', () => { closePrintMenu(); setTimeout(doPrint, 60); });
  $('#copyPdfUrl').addEventListener('click', copyPdfUrl);
  const pdfLink = $('#pdfOpen');
  if (pdfLink) pdfLink.addEventListener('click', () => setTimeout(closePrintMenu, 30));
  $('#recipeForm').addEventListener('submit', submitForm);
  $$('[data-close]').forEach((el) => el.addEventListener('click', closeModal));
  $$('[data-close-form]').forEach((el) => el.addEventListener('click', closeForm));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#printModal').hidden) closePrintMenu();
    else if (!$('#formModal').hidden) closeForm();
    else if (!$('#modal').hidden) closeModal();
  });
  window.addEventListener('beforeprint', () => {
    if (!$('#printRoot').innerHTML) buildPrint();
  });
}

async function init() {
  $('#monLabel').textContent = String(state.month);
  bind();
  loadCustom();
  try {
    const res = await fetch('./data/recipes.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    state.data = await res.json();
  } catch (err) {
    $('#grid').innerHTML = `<div class="empty"><b>레시피를 불러오지 못했어요</b>
      인터넷 연결을 확인한 뒤 새로고침해 주세요.</div>`;
    console.error('recipes load failed', err);
    return;
  }
  $('#subline').textContent = `꺼내서 데우기만 하면 되는 ${state.data.recipes.length}가지`;
  const sel = $('#fCat');
  if (sel) sel.innerHTML = state.data.categories.map((c) =>
    `<option value="${esc(c.id)}">${c.emoji ? c.emoji + ' ' : ''}${esc(c.label)}</option>`).join('');
  renderChips();
  renderGrid();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

init();

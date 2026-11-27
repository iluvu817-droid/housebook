/**
 * =============================================================================
 *  우리집 가계부 — Google Apps Script 웹앱
 *  대상 스프레드시트: 이 스크립트를 붙여 넣은 시트를 그대로 씁니다
 * =============================================================================
 *
 *  [설치]
 *  1. 구글시트를 열고  확장 프로그램 → Apps Script
 *  2. 이 파일 내용을 전부 붙여 넣고 저장(Ctrl+S)
 *  3. 오른쪽 위  배포 → 새 배포 → 유형 '웹 앱'
 *       - 실행 계정 : 나
 *       - 액세스 권한 : 모든 사용자  (링크를 아는 사람)
 *  4. 배포 후 나오는 '웹 앱 URL'(.../exec)을 가계부 앱의
 *     더보기 → 구글시트 연결 칸에 붙여 넣는다.
 *  5. 처음 호출 때 권한 승인 창이 뜨면 허용.
 *
 *  [탭] 거래내역 / 고정지출 / 예산설정 / 계좌카드
 *  없으면 자동으로 만들고 머리글을 넣는다. (setup() 을 직접 실행해도 된다)
 *
 *  [API]
 *   GET  .../exec                      → {ok:true, data:{txs,fixed,settings,accounts}}
 *   GET  .../exec?callback=cb          → JSONP (cb({...}))
 *   GET  .../exec?action=ping          → {ok:true, ping:true}
 *   POST .../exec  (Content-Type: text/plain;charset=utf-8, JSON 본문)
 *     {action:'add_tx', tx:{...}}
 *     {action:'update_tx', tx:{...}}
 *     {action:'delete_tx', id:'...'}
 *     {action:'bulk_add_tx', txs:[{...}, ...]}
 *     {action:'save_fixed', fixed:{...}}
 *     {action:'delete_fixed', id:'...'}
 *     {action:'record_fixed', id:'...', ym:'2026-11', amount:14900}
 *     {action:'save_settings', settings:{key:value, ...}}
 *     {action:'save_account', account:{...}}
 *     {action:'delete_account', id:'...'}
 *   모든 변경 요청은 처리 후 최신 전체 데이터를 함께 돌려준다.
 * =============================================================================
 */

var SPREADSHEET_ID = ''; // 다른 시트를 쓰려면 그 시트 ID를 넣으세요. 비워두면 이 스크립트가 붙은 시트를 씁니다.

var SHEETS = {
  거래내역: ['id', 'date', 'type', 'merchant', 'amount', 'category', 'subcategory', 'payment', 'owner', 'memo', 'created_at'],
  고정지출: ['id', 'name', 'amount', 'day', 'payment', 'category', 'subcategory', 'owner', 'active', 'last_recorded_ym'],
  예산설정: ['key', 'value'],
  계좌카드: ['id', 'name', 'type', 'owner', 'target_amount', 'note']
};

/* ------------------------------- 웹 진입점 ------------------------------- */
function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    if (params.action === 'ping') {
      return out_({ ok: true, ping: true, time: new Date().toISOString() }, params.callback);
    }
    var data = readAll_();
    return out_({ ok: true, data: data }, params.callback);
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message ? err.message : err) }, e && e.parameter && e.parameter.callback);
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var action = body.action;
    var result = handle_(action, body);
    var data = readAll_();
    return out_({ ok: true, action: action, result: result, data: data });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignore) {}
  }
}

function out_(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------- 액션 처리 ------------------------------- */
function handle_(action, body) {
  switch (action) {
    case 'add_tx': {
      var tx = normalizeTx_(body.tx || body);
      appendObj_('거래내역', tx);
      return { id: tx.id };
    }
    case 'update_tx': {
      var u = normalizeTx_(body.tx || body);
      return { updated: upsert_('거래내역', u.id, u) };
    }
    case 'delete_tx': {
      return { deleted: deleteById_('거래내역', body.id || (body.tx && body.tx.id)) };
    }
    case 'bulk_add_tx': {
      var list = (body.txs || []).map(normalizeTx_);
      if (list.length) appendObjs_('거래내역', list);
      return { added: list.length };
    }
    case 'save_fixed': {
      var f = normalizeFixed_(body.fixed || body);
      return { saved: upsert_('고정지출', f.id, f) };
    }
    case 'delete_fixed': {
      return { deleted: deleteById_('고정지출', body.id || (body.fixed && body.fixed.id)) };
    }
    case 'record_fixed': {
      return recordFixed_(body);
    }
    case 'save_settings': {
      var s = body.settings || {};
      Object.keys(s).forEach(function (k) {
        upsert_('예산설정', k, { key: k, value: s[k] }, 'key');
      });
      return { saved: Object.keys(s).length };
    }
    case 'save_account': {
      var a = normalizeAccount_(body.account || body);
      return { saved: upsert_('계좌카드', a.id, a) };
    }
    case 'delete_account': {
      return { deleted: deleteById_('계좌카드', body.id || (body.account && body.account.id)) };
    }
    case 'reset_all': {
      clearAll_();
      return { reset: true };
    }
    default:
      throw new Error('알 수 없는 action: ' + action);
  }
}

/** 고정지출 → 이번 달 지출로 한 번만 기록 */
function recordFixed_(body) {
  var ym = body.ym || (body.date ? String(body.date).slice(0, 7) : Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM'));
  var rows = readRows_('고정지출');
  var target = null;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id) === String(body.id)) {
      target = rows[i];
      break;
    }
  }
  if (!target) throw new Error('고정지출을 찾지 못했어요: ' + body.id);
  if (String(target.last_recorded_ym) === ym) {
    return { skipped: true, reason: '이미 기록됨' };
  }
  var day = Number(target.day) || 1;
  var lastDay = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
  if (day > lastDay) day = lastDay;
  var date = body.date || ym + '-' + ('0' + day).slice(-2);
  var amount = body.amount != null ? Number(body.amount) : Number(target.amount);
  var tx = normalizeTx_({
    date: date,
    type: 'expense',
    merchant: target.name,
    amount: amount,
    category: target.category,
    subcategory: target.subcategory,
    payment: body.payment || target.payment,
    owner: target.owner,
    memo: '고정지출',
    created_at: new Date().toISOString()
  });
  appendObj_('거래내역', tx);
  target.last_recorded_ym = ym;
  upsert_('고정지출', target.id, target);
  return { recorded: tx.id, amount: amount, date: date };
}

/* ------------------------------- 시트 유틸 ------------------------------- */
function book_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheets_() {
  var ss = book_();
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    var headers = SHEETS[name];
    var first = sh.getRange(1, 1, 1, headers.length).getValues()[0];
    var empty = first.join('') === '';
    if (empty) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    } else if (sh.getLastColumn() < headers.length) {
      // 빠진 머리글 채우기
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  });
}

function sheet_(name) {
  ensureSheets_();
  return book_().getSheetByName(name);
}

function headers_(sh) {
  var last = Math.max(sh.getLastColumn(), 1);
  return sh.getRange(1, 1, 1, last).getValues()[0].map(function (h) {
    return String(h).trim();
  });
}

function readRows_(name) {
  var sh = sheet_(name);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var heads = headers_(sh);
  var values = sh.getRange(2, 1, last - 1, heads.length).getValues();
  var out = [];
  for (var r = 0; r < values.length; r++) {
    var row = values[r];
    var obj = {};
    var empty = true;
    for (var c = 0; c < heads.length; c++) {
      if (!heads[c]) continue;
      obj[heads[c]] = row[c];
      if (row[c] !== '' && row[c] !== null) empty = false;
    }
    if (!empty) {
      obj.__row = r + 2;
      out.push(obj);
    }
  }
  return out;
}

function readAll_() {
  var txRows = readRows_('거래내역');
  var fixedRows = readRows_('고정지출');
  var setRows = readRows_('예산설정');
  var accRows = readRows_('계좌카드');

  var settings = {};
  setRows.forEach(function (r) {
    if (r.key !== '' && r.key != null) settings[String(r.key)] = String(r.value == null ? '' : r.value);
  });

  return {
    txs: txRows.map(cleanTx_),
    fixed: fixedRows.map(cleanFixed_),
    settings: settings,
    accounts: accRows.map(cleanAccount_)
  };
}

function cleanTx_(r) {
  return {
    id: str_(r.id),
    date: dateStr_(r.date),
    type: str_(r.type) || 'expense',
    merchant: str_(r.merchant),
    amount: Number(r.amount) || 0,
    category: str_(r.category),
    subcategory: str_(r.subcategory),
    payment: str_(r.payment),
    owner: str_(r.owner) || '공동',
    memo: str_(r.memo),
    created_at: r.created_at ? String(r.created_at) : ''
  };
}
function cleanFixed_(r) {
  return {
    id: str_(r.id),
    name: str_(r.name),
    amount: Number(r.amount) || 0,
    day: Number(r.day) || 1,
    payment: str_(r.payment),
    category: str_(r.category),
    subcategory: str_(r.subcategory),
    owner: str_(r.owner) || '공동',
    active: !(r.active === false || String(r.active).toUpperCase() === 'FALSE' || r.active === 0 || r.active === '0'),
    last_recorded_ym: str_(r.last_recorded_ym)
  };
}
function cleanAccount_(r) {
  return {
    id: str_(r.id),
    name: str_(r.name),
    type: str_(r.type) || '카드',
    owner: str_(r.owner) || '공동',
    target_amount: Number(r.target_amount) || 0,
    note: str_(r.note)
  };
}

function appendObj_(name, obj) {
  appendObjs_(name, [obj]);
}
function appendObjs_(name, objs) {
  var sh = sheet_(name);
  var heads = headers_(sh);
  var rows = objs.map(function (o) {
    return heads.map(function (h) {
      var v = o[h];
      return v === undefined || v === null ? '' : v;
    });
  });
  if (!rows.length) return;
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, heads.length).setValues(rows);
}

/** id(또는 keyName) 로 찾아 있으면 덮어쓰고, 없으면 추가. true=수정 */
function upsert_(name, id, obj, keyName) {
  var key = keyName || 'id';
  var sh = sheet_(name);
  var heads = headers_(sh);
  var rows = readRows_(name);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][key]) === String(id)) {
      var values = heads.map(function (h) {
        var v = obj[h];
        return v === undefined || v === null ? '' : v;
      });
      sh.getRange(rows[i].__row, 1, 1, heads.length).setValues([values]);
      return true;
    }
  }
  appendObj_(name, obj);
  return false;
}

function deleteById_(name, id) {
  if (!id) return false;
  var sh = sheet_(name);
  var rows = readRows_(name);
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i].id) === String(id)) {
      sh.deleteRow(rows[i].__row);
      return true;
    }
  }
  return false;
}

function clearAll_() {
  ['거래내역', '고정지출', '계좌카드'].forEach(function (name) {
    var sh = sheet_(name);
    if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
  });
  var s = sheet_('예산설정');
  if (s.getLastRow() > 1) s.deleteRows(2, s.getLastRow() - 1);
}

/* ------------------------------- 정규화 ------------------------------- */
function normalizeTx_(t) {
  var date = dateStr_(t.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return {
    id: str_(t.id) || newId_('tx'),
    date: date,
    type: str_(t.type) === 'income' ? 'income' : 'expense',
    merchant: str_(t.merchant || t.name),
    amount: Math.abs(Number(t.amount) || 0),
    category: str_(t.category) || '기타',
    subcategory: str_(t.subcategory),
    payment: str_(t.payment),
    owner: str_(t.owner) || '공동',
    memo: str_(t.memo),
    created_at: t.created_at ? String(t.created_at) : new Date().toISOString()
  };
}
function normalizeFixed_(f) {
  return {
    id: str_(f.id) || newId_('fx'),
    name: str_(f.name) || '고정지출',
    amount: Math.abs(Number(f.amount) || 0),
    day: Math.min(31, Math.max(1, Number(f.day) || 1)),
    payment: str_(f.payment),
    category: str_(f.category) || '기타',
    subcategory: str_(f.subcategory),
    owner: str_(f.owner) || '공동',
    active: f.active === false || String(f.active).toUpperCase() === 'FALSE' ? false : true,
    last_recorded_ym: str_(f.last_recorded_ym)
  };
}
function normalizeAccount_(a) {
  var type = str_(a.type);
  if (['카드', '계좌', '페이'].indexOf(type) < 0) type = '카드';
  return {
    id: str_(a.id) || newId_('ac'),
    name: str_(a.name) || '계좌',
    type: type,
    owner: str_(a.owner) || '공동',
    target_amount: Math.abs(Number(a.target_amount) || 0),
    note: str_(a.note)
  };
}
function str_(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}
function dateStr_(v) {
  if (!v) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  var s = String(v).trim();
  var m = /^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/.exec(s);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  return s;
}
function newId_(p) {
  return p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ------------------------------- 관리용 ------------------------------- */
/** 편집기에서 한 번 실행: 시트 4개와 머리글 준비 + 기본 설정값 */
function setup() {
  ensureSheets_();
  var defaults = {
    wife_name: '언이',
    husband_name: '호야',
    monthly_budget: '4000000',
    wife_share: '2000000',
    husband_share: '2000000',
    'budget:식비': '900000',
    'budget:주거비': '2320000',
    'budget:생활용품비': '300000'
  };
  var rows = readRows_('예산설정');
  var have = {};
  rows.forEach(function (r) {
    have[String(r.key)] = true;
  });
  Object.keys(defaults).forEach(function (k) {
    if (!have[k]) upsert_('예산설정', k, { key: k, value: defaults[k] }, 'key');
  });
  return '준비 완료 · 탭: ' + Object.keys(SHEETS).join(', ');
}

/** 편집기에서 실행: 웹앱 URL 미리 보기용 (배포 후 주소는 배포 화면에서 확인) */
function info() {
  var ss = book_();
  return {
    name: ss.getName(),
    url: ss.getUrl(),
    sheets: Object.keys(SHEETS).map(function (n) {
      var sh = ss.getSheetByName(n);
      return n + ': ' + (sh ? sh.getLastRow() - 1 : 0) + '행';
    })
  };
}

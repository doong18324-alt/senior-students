/**
 * 시니어운동처방학과 학생 관리 → Google Sheets 저장 스크립트
 * 1) 학교 구글 계정으로 새 스프레드시트를 만들고 확장 프로그램 > Apps Script에 이 코드를 붙여 넣고 저장합니다.
 * 2) 스프레드시트를 새로고침하면 상단에 [학생관리] 메뉴가 생깁니다. [관리자 비밀번호 설정]을 누릅니다.
 * 3) 배포 > 새 배포 > 웹 앱, 실행: 나, 액세스: 모든 사용자 로 배포하고 나온 URL을 config.js의 API_URL에 넣습니다.
 * 시트는 공유하지 마세요. 입력 링크로는 제출만 되고, 목록은 관리자 비밀번호가 맞을 때만 내보냅니다.
 */
const SECTIONS = ['applicant', 'student', 'alumni', 'counsel'];
const ADMIN_ONLY = ['counsel'];
const COLS = ['id', 'section', 'name', 'year', 'status', 'phone', 'via', 'seen', 'from', 'created', 'updated', 'data'];
const YEAR = { applicant: 'year', student: 'entry', alumni: 'grad', counsel: 'year' };
const STATUS = { applicant: 'status', student: 'status', alumni: 'work', counsel: 'status' };

function onOpen() {
  SpreadsheetApp.getUi().createMenu('학생관리').addItem('관리자 비밀번호 설정', 'setPassword').addItem('조교 비밀번호 설정', 'setStaffPassword').addToUi();
}

function init() { sheet('records'); sheet('settings'); }

function setPassword() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('관리자 비밀번호', '10자 이상, 영문·숫자·기호를 섞어 정하세요.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const pw = r.getResponseText();
  if (pw.length < 10) { ui.alert('10자 이상으로 정하세요.'); return; }
  const salt = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperties({ PW_SALT: salt, PW_HASH: hash(pw, salt) });
  sheet('records'); sheet('settings');
  ui.alert('설정했습니다.');
}

function setStaffPassword() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('조교 비밀번호', '관리자 비밀번호와 다르게, 10자 이상으로 정하세요. 조교는 삭제를 할 수 없습니다.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const pw = r.getResponseText();
  if (pw.length < 10) { ui.alert('10자 이상으로 정하세요.'); return; }
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty('PW_HASH') && hash(pw, p.getProperty('PW_SALT')) === p.getProperty('PW_HASH')) { ui.alert('관리자 비밀번호와 다르게 정하세요.'); return; }
  const salt = Utilities.getUuid();
  p.setProperties({ STAFF_SALT: salt, STAFF_HASH: hash(pw, salt) });
  ui.alert('설정했습니다.');
}

function hash(pw, salt) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + pw, Utilities.Charset.UTF_8));
}

function checkPw(pw) {
  const cache = CacheService.getScriptCache(), fails = Number(cache.get('fails') || 0);
  if (fails >= 10) throw new Error('비밀번호를 여러 번 틀려 10분간 잠겼습니다.');
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('PW_HASH')) throw new Error('관리자 비밀번호가 아직 설정되지 않았습니다.');
  const s = String(pw || '');
  if (hash(s, p.getProperty('PW_SALT')) === p.getProperty('PW_HASH')) return 'admin';
  if (p.getProperty('STAFF_HASH') && hash(s, p.getProperty('STAFF_SALT')) === p.getProperty('STAFF_HASH')) return 'staff';
  cache.put('fails', String(fails + 1), 600);
  throw new Error('비밀번호가 맞지 않습니다.');
}

function sheet(name) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(name === 'records' ? COLS : ['key', 'value']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function doGet() { return out({ ok: true, app: 'senior-students' }); }

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.action === 'submit') return out(submit(p));
    const member = campus(p);
    if (member) return out(member);
    const role = checkPw(p.pw);
    if (p.action === 'login') return out({ ok: true, role: role });
    const desk = campusAdmin(p, role);
    if (desk) return out(desk);
    if (role !== 'admin') {
      const touches = [].concat(p.record || [], p.records || []).some(r => r && ADMIN_ONLY.indexOf(r.section) >= 0);
      if (touches) return out({ ok: false, error: '상담 기록은 관리자만 다룰 수 있습니다.' });
    }
    if (p.action === 'list') return out({ ok: true, records: readAll().filter(r => role === 'admin' || ADMIN_ONLY.indexOf(r.section) < 0), templates: getSetting('templates'), work: getSetting('worklist') || [] });
    if (p.action === 'worklist') return out({ ok: true, work: getSetting('worklist') || [] });
    if (p.action === 'work') return out(withLock(() => workOp(p.op, p.item || {}, role)));
    if (p.action === 'save') return out(withLock(() => saveRec(p.record)));
    if (p.action === 'bulk') return out(withLock(() => bulkSave(p.records || [])));
    if (p.action === 'move') return out(withLock(() => { const r = saveRec(p.record); if (!r.ok) return r; return delRec(p.oldId); }));
    if (p.action === 'del' && role !== 'admin') return out({ ok: false, error: '삭제는 관리자만 할 수 있습니다.' });
    if (p.action === 'del') return out(withLock(() => delRec(p.id)));
    if (p.action === 'templates') return out(withLock(() => { setSetting('templates', p.templates); return { ok: true }; }));
    return out({ ok: false, error: '알 수 없는 요청' });
  } catch (err) {
    return out({ ok: false, error: String(err.message || err) });
  }
}

// 조교 업무 목록: 항목 하나씩 서버에서 고쳐 넣어, 두 사람이 동시에 고쳐도 서로 덮어쓰지 않는다
function workOp(op, it, role) {
  const list = getSetting('worklist') || [];
  const i = list.findIndex(x => x.id === it.id);
  const clean = o => ({ title: String(o.title || '').slice(0, 200), due: String(o.due || '').slice(0, 10), memo: String(o.memo || '').slice(0, 1000) });
  if (op === 'add') {
    if (!clean(it).title.trim()) return { ok: false, error: '업무 내용을 적어 주세요.' };
    list.push(Object.assign({ id: Utilities.getUuid(), done: false, doneAt: 0, doneBy: '', created: Date.now(), by: role }, clean(it)));
  } else if (i < 0) {
    return { ok: false, error: '없는 업무입니다. 새로고침해 주세요.' };
  } else if (op === 'edit') {
    Object.assign(list[i], clean(it));
  } else if (op === 'done') {
    list[i].done = !!it.done; list[i].doneAt = it.done ? Date.now() : 0; list[i].doneBy = it.done ? role : '';
  } else if (op === 'del') {
    if (role !== 'admin') return { ok: false, error: '삭제는 관리자만 할 수 있습니다.' };
    list.splice(i, 1);
  } else {
    return { ok: false, error: '알 수 없는 요청' };
  }
  setSetting('worklist', list);
  return { ok: true, work: list };
}

function submit(p) {
  if (SECTIONS.indexOf(p.section) < 0) return { ok: false, error: '잘못된 섹션' };
  const s = JSON.stringify(p.data || {});
  if (s.length > 8000) return { ok: false, error: '입력 내용이 너무 깁니다.' };
  return withLock(() => saveRec({ id: Utilities.getUuid(), section: p.section, data: p.data, via: 'form', seen: false }));
}

function row(r) {
  const d = r.data || {};
  return [r.id, r.section, d.name || '', d[YEAR[r.section]] || '', d[STATUS[r.section]] || '', d.phone || '', r.via || '', !!r.seen, r.from || '', r.created || Date.now(), Date.now(), JSON.stringify(d)];
}

function saveRec(r) {
  if (!r || !r.id || SECTIONS.indexOf(r.section) < 0) return { ok: false, error: '잘못된 기록' };
  const sh = sheet('records'), ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(x => x[0]);
  const i = ids.indexOf(r.id);
  if (i > 0) {
    const old = sh.getRange(i + 1, 1, 1, COLS.length).getValues()[0];
    r.created = old[COLS.indexOf('created')];
    sh.getRange(i + 1, 1, 1, COLS.length).setValues([row(r)]);
  } else {
    sh.appendRow(row(r));
  }
  return { ok: true };
}

function bulkSave(list) {
  const sh = sheet('records'), n = sh.getLastRow();
  const ids = n < 2 ? [] : sh.getRange(2, 1, n - 1, 1).getValues().map(x => x[0]);
  const created = n < 2 ? [] : sh.getRange(2, COLS.indexOf('created') + 1, n - 1, 1).getValues().map(x => x[0]);
  const add = [];
  list.forEach(r => {
    if (!r || !r.id || SECTIONS.indexOf(r.section) < 0) return;
    const i = ids.indexOf(r.id);
    if (i >= 0) { r.created = created[i]; sh.getRange(i + 2, 1, 1, COLS.length).setValues([row(r)]); }
    else add.push(row(r));
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, COLS.length).setValues(add);
  return { ok: true, n: list.length };
}

function delRec(id) {
  const sh = sheet('records'), ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(x => x[0]);
  const i = ids.indexOf(id);
  if (i > 0) sh.deleteRow(i + 1);
  return { ok: true };
}

function readAll() {
  const sh = sheet('records'), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, COLS.length).getValues().map(v => {
    const o = {}; COLS.forEach((c, i) => { o[c] = v[i]; });
    let data = {}; try { data = JSON.parse(o.data || '{}'); } catch (e) {}
    return { id: o.id, section: o.section, via: o.via, seen: o.seen === true || o.seen === 'TRUE', from: o.from, created: o.created, updated: o.updated, data: data };
  });
}

function getSetting(k) {
  const sh = sheet('settings'), n = sh.getLastRow();
  if (n < 2) return null;
  const v = sh.getRange(2, 1, n - 1, 2).getValues().find(x => x[0] === k);
  return v ? JSON.parse(v[1]) : null;
}

function setSetting(k, val) {
  const sh = sheet('settings'), n = sh.getLastRow();
  const keys = n < 2 ? [] : sh.getRange(2, 1, n - 1, 1).getValues().map(x => x[0]);
  const i = keys.indexOf(k);
  if (i >= 0) sh.getRange(i + 2, 2).setValue(JSON.stringify(val));
  else sh.appendRow([k, JSON.stringify(val)]);
}

function withLock(fn) {
  const l = LockService.getScriptLock();
  l.waitLock(20000);
  try { return fn(); } finally { l.releaseLock(); }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

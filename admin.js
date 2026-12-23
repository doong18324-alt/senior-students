'use strict';
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IDLE_MS = 15 * 60 * 1000;
const S = { role: null, pw: null, recs: [], tpls: null, work: [], wview: 'todo', wedit: null, wmon: null, wsel: null, tab: 'applicant', year: 'all', status: 'all', q: '', folder: 'all', open: null };
let idle;

const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200); };
const formLink = k => new URL('form.html?s=' + k, location.href).href;
async function copy(text, msg = '복사했습니다.') {
  try { await navigator.clipboard.writeText(text); }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast(msg);
}
async function api(action, p = {}) {
  const r = await SAStore.call(action, { ...p, pw: S.pw });
  if (!r.ok) throw new Error(r.error || '처리하지 못했습니다.');
  return r;
}
function lock(msg) { S.pw = null; S.recs = []; clearTimeout(idle); loginView(msg); }
function poke() { clearTimeout(idle); if (S.pw) idle = setTimeout(() => lock('15분 동안 사용하지 않아 잠갔습니다.'), IDLE_MS); }
['click', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, poke, { passive: true }));

function loginView(msg = '') {
  app.innerHTML = `<div class="lock"><h1>학생 관리</h1><p class="muted">${esc(SA.DEPT)}</p>
    <div class="card">${SAStore.demo ? '<div class="demo">시험 모드입니다. 비밀번호는 senior1460 입니다. 실제 개인정보는 입력하지 마세요.</div>' : ''}
      <label class="field"><span>관리자 또는 조교 비밀번호</span><input class="input" type="password" id="pw" autocomplete="current-password"></label>
      <div class="err" id="err">${esc(msg)}</div><button class="btn block" id="go">열기</button></div></div>`;
  const go = async () => {
    $('#go').disabled = true; $('#err').textContent = '';
    S.pw = $('#pw').value;
    try { S.role = (await api('login')).role || 'admin'; await load(); if (S.role === 'staff') S.tab = 'work'; poke(); main(); }
    catch (e) { S.pw = null; $('#err').textContent = e.message; $('#go').disabled = false; }
  };
  $('#go').onclick = go; $('#pw').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#pw').focus();
}
async function load() { const r = await api('list'); S.recs = r.records || []; S.tpls = normTpl(r.templates); S.work = r.work || []; }
function normTpl(t) {
  if (t && t.items) {
    SA.TEMPLATES.forEach(x => { if (!t.items.some(y => y.id === x.id)) t.items.push({ ...x }); if (x.folder && !t.folders.includes(x.folder)) t.folders.push(x.folder); });
    return t;
  }
  const items = structuredClone(Array.isArray(t) ? t : SA.TEMPLATES).map(x => ({ folder: '기타', ...x }));
  return { folders: [...new Set([...SA.FOLDERS, ...items.map(x => x.folder)])], items };
}

const sec = () => SA.SECTIONS[S.tab];
const fieldOf = (s, k) => s.fields.find(f => f.k === k);
function rows() {
  const s = sec(), q = S.q.trim().toLowerCase();
  return S.recs.filter(r => r.section === S.tab)
    .filter(r => S.year === 'all' || String(r.data[s.yearKey]) === S.year)
    .filter(r => S.status === 'all' || r.data[s.statusKey] === S.status)
    .filter(r => !q || Object.values(r.data).some(v => String(v).toLowerCase().includes(q)))
    .sort((a, b) => (b.data[s.yearKey] || 0) - (a.data[s.yearKey] || 0) || String(a.data.name).localeCompare(String(b.data.name), 'ko'));
}
const badge = (s, k, v) => k === s.statusKey || fieldOf(s, k)?.type === 'select' && ['status', 'kosaf', 'work'].includes(k) ? `<span class="badge b-${esc(v)}">${esc(v || '-')}</span>` : esc(v || '-');

function header() {
  const n = k => S.recs.filter(r => r.section === k && r.via === 'form' && !r.seen).length;
  return `<header><div><b>학생 관리</b><div class="muted">${esc(SA.DEPT)}</div></div>
    <div class="row">${S.role === 'staff' ? '<span class="badge" style="align-self:center">조교</span>' : ''}${SA.SHEET_URL && S.role !== 'staff' ? `<a class="btn ghost sm" href="${SA.SHEET_URL}" target="_blank" rel="noopener" style="text-decoration:none">시트 열기</a>` : ''}<a class="btn ghost sm" href="campus/" style="text-decoration:none">학과 앱</a><button class="btn ghost sm" id="rf">새로고침</button><button class="btn ghost sm" id="lk">잠금</button></div></header>
    ${SAStore.demo ? '<div class="demo">시험 모드: 이 기기 브라우저에만 저장됩니다. 실제 개인정보는 구글 시트 연결 뒤에 입력하세요.</div>' : ''}
    <div class="tabs"><button data-t="work" class="${S.tab === 'work' ? 'on' : ''}">업무${openWork().length ? `<span class="new">${openWork().length}</span>` : ''}</button>${Object.entries(SA.SECTIONS).filter(([, s]) => !(s.adminOnly && S.role === 'staff')).map(([k, s]) => `<button data-t="${k}" class="${S.tab === k ? 'on' : ''}">${s.title}${n(k) ? `<span class="new">${n(k)}</span>` : ''}</button>`).join('')}<button data-t="tpl" class="${S.tab === 'tpl' ? 'on' : ''}">안내 문구</button><button data-t="phone" class="${S.tab === 'phone' ? 'on' : ''}">전화번호</button></div>`;
}
function bindHeader() {
  $('#lk').onclick = () => lock();
  $('#rf').onclick = async () => { try { await load(); toast('새로 불러왔습니다.'); main(); } catch (e) { toast(e.message); } };
  app.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { Object.assign(S, { tab: b.dataset.t, year: 'all', status: 'all', q: '' }); main(); });
}

function main() { clearInterval(wTimer); S.tab === 'tpl' ? tplView() : S.tab === 'work' ? workView() : S.tab === 'phone' ? phoneView() : listView(); }

// 부서별 전화번호: phonebook.js 데이터를 검색. 띄어쓰기는 무시하고, 소속 이름에 걸리면 그 소속 전체가 나온다
let pq = '', pcat = '전체';
function phoneView() {
  const PB = window.PHONEBOOK || [], cats = ['전체', '주요', '부서', '학과', '기타', '팩스'];
  app.innerHTML = header() + `<div class="card">
      <input class="input" id="pq" type="search" placeholder="부서·학과·직책·이름·내선 검색 (예: 산학, 입학처장, 김현중, 598)" value="${esc(pq)}" autocomplete="off">
      <div class="row" style="margin-top:10px">${cats.map(c => `<button class="btn sm ${pcat === c ? '' : 'ghost'}" data-pc="${c}">${c}</button>`).join('')}</div></div>
    <div id="pres"></div>
    <p class="note">내선 번호입니다. 대표전화 (062)958-7500. 부서별 전화번호 PDF(2026년 12월에 받은 판)를 옮긴 것이라 인사이동이 있으면 고쳐야 합니다.</p>`;
  bindHeader();
  const norm = t => String(t).replace(/\s+/g, '').toLowerCase();
  const draw = () => {
    const toks = pq.trim().split(/\s+/).filter(Boolean).map(norm);
    const hit = PB.filter(([c, sec, t, n, k]) => (pcat === '전체' || c === pcat) && toks.every(q => norm(`${sec}|${t}|${n}|${k}`).includes(q)));
    const groups = {}; hit.forEach(r => (groups[r[1]] = groups[r[1]] || []).push(r));
    const re = toks.length ? new RegExp(`(${pq.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi') : null;
    const hl = v => re ? String(v).split(re).map((x, i) => i % 2 ? `<mark>${esc(x)}</mark>` : esc(x)).join('') : esc(v);
    $('#pres').classList.toggle('multi', Object.keys(groups).length > 1);
    $('#pres').innerHTML = `<div class="note" style="margin:0 0 8px 4px">${hit.length}건${pq.trim() ? ` · "${esc(pq.trim())}"` : ''}</div>` + (Object.entries(groups).map(([sec, list]) => `<div class="card pcard"><div class="row" style="margin-bottom:6px"><b class="grow">${hl(sec)}</b><span class="badge">${list[0][0]}</span></div>
      <table class="ptab"><tbody>${list.map(([c, , t, n, k]) => `<tr style="cursor:default"><td>${hl(t)}</td><td>${hl(n)}</td><td class="pk">${/^\(/.test(k) ? `<a href="tel:${k.replace(/[^0-9]/g, '')}">${esc(k)}</a>` : hl(k)}</td></tr>`).join('')}</tbody></table></div>`).join('') || '<div class="card muted" style="text-align:center;padding:24px">찾는 번호가 없습니다. 띄어쓰기 없이 일부만 넣어 보세요.</div>');
  };
  draw();
  $('#pq').oninput = e => { pq = e.target.value; draw(); };
  app.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => { pcat = b.dataset.pc; phoneView(); $('#pq').focus(); });
}

function listView() {
  const s = sec(), rs = rows(), all = S.recs.filter(r => r.section === S.tab);
  const ys = [...new Set(all.map(r => r.data[s.yearKey]).filter(Boolean))].sort((a, b) => b - a);
  const so = fieldOf(s, s.statusKey).opts, st = [...so, ...new Set(all.map(r => r.data[s.statusKey]).filter(v => v && !so.includes(v)))], cnt = v => rs.filter(r => r.data[s.statusKey] === v).length;
  const top = st.filter(v => cnt(v)).slice(0, 3);
  app.innerHTML = header() + `
    <div class="stats"><div class="stat"><div class="k">${S.year === 'all' ? '전체' : S.year + '년'}</div><div class="v">${rs.length}<small>명</small></div></div>
      ${[0, 1, 2].map(i => top[i] ? `<div class="stat"><div class="k">${esc(top[i])}</div><div class="v">${cnt(top[i])}<small>명</small></div></div>` : `<div class="stat"><div class="k">-</div><div class="v">-</div></div>`).join('')}</div>
    <div class="card">
      <div class="row" style="margin-bottom:12px">
        <select class="input" id="fy" style="width:auto"><option value="all">전체 ${fieldOf(s, s.yearKey).label}</option>${ys.map(y => `<option ${String(y) === S.year ? 'selected' : ''}>${y}</option>`).join('')}</select>
        <select class="input" id="fs" style="width:auto"><option value="all">전체 ${fieldOf(s, s.statusKey).label}</option>${st.map(v => `<option ${v === S.status ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
        <input class="input grow" id="q" placeholder="이름, 연락처, 메모 검색" value="${esc(S.q)}" style="min-width:150px">
      </div>
      <div class="row" style="margin-bottom:12px"><button class="btn" id="add">${s.title} 추가</button><button class="btn ghost" id="link">입력 링크 복사</button><button class="btn ghost" id="csv">엑셀 받기</button><button class="btn ghost" id="imp">엑셀 불러오기</button><button class="btn ghost" id="tplx">입력 양식 받기</button><input type="file" id="impf" accept=".xlsx,.xls,.csv" hidden></div>
      <div class="tw"><table><thead><tr>${s.list.map(k => `<th>${esc(fieldOf(s, k).label)}</th>`).join('')}</tr></thead>
      <tbody>${rs.map(r => `<tr data-id="${r.id}">${s.list.map(k => `<td>${badge(s, k, r.data[k])}${k === 'name' && r.via === 'form' && !r.seen ? '<span class="new">새</span>' : ''}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${s.list.length}" class="muted" style="padding:28px">등록된 ${s.title}이 없습니다.</td></tr>`}</tbody></table></div>
    </div>
    <p class="note">입력 링크: ${esc(formLink(S.tab))}<br>링크를 받은 사람은 자기 정보만 입력할 수 있고, 목록은 관리자 비밀번호로만 볼 수 있습니다.</p>`;
  bindHeader();
  $('#fy').onchange = e => { S.year = e.target.value; listView(); };
  $('#fs').onchange = e => { S.status = e.target.value; listView(); };
  $('#q').oninput = e => { S.q = e.target.value; const p = e.target.selectionStart; listView(); const q = $('#q'); q.focus(); q.setSelectionRange(p, p); };
  $('#add').onclick = () => detail();
  $('#link').onclick = () => copy(formLink(S.tab), `${s.title} 입력 링크를 복사했습니다.`);
  $('#csv').onclick = () => {
    const ws = XLSX.utils.aoa_to_sheet([s.fields.map(f => f.label), ...rs.map(r => s.fields.map(f => r.data[f.k] ?? ''))]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, s.title);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `${s.title}_${S.year === 'all' ? '전체' : S.year}_${new Date().toISOString().slice(0, 10)}.xlsx`; a.click();
  };
  $('#imp').onclick = () => $('#impf').click();
  $('#impf').onchange = e => readSheet(e.target.files[0]);
  $('#tplx').onclick = () => {
    const ws = XLSX.utils.aoa_to_sheet([s.fields.map(f => f.label)]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, s.title);
    const guide = [['항목', '선택지'], ...s.fields.filter(f => f.type === 'select').map(f => [f.label, f.opts.join(', ')]), [], ['안내', '선택지와 다른 표현(예: 계약직, 미취업, 대학원)도 불러올 때 같은 선택지로 맞춰 넣습니다. 맞는 선택지가 없으면 적은 그대로 저장합니다.']];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(guide), '선택지 안내');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = `${s.title}_입력양식.xlsx`; a.click();
  };
  app.querySelectorAll('tbody tr[data-id]').forEach(tr => tr.onclick = () => detail(S.recs.find(r => r.id === tr.dataset.id)));
}

// 엑셀 불러오기: 첫 행의 제목을 항목 이름과 맞춰 넣는다
const ALIAS = { 이름: 'name', 성명: 'name', 학생명: 'name', 전화번호: 'phone', 휴대폰: 'phone', 핸드폰: 'phone', 휴대전화: 'phone', 연락처: 'phone', 생일: 'birth', 생년월일: 'birth', 메일: 'email', 이메일: 'email', 전형: 'track', 희망전형: 'track', 구분: 'round', 모집구분: 'round', 차수: 'round', 비고: 'memo', 메모: 'memo', 관리메모: 'memo', 상태: '@status', 연도: '@year', 년도: '@year' };
// 졸업생 현재 상태: 엑셀에 다른 표현으로 적어도 같은 선택지로 맞춘다. 맞는 것이 없으면 적힌 그대로 저장한다
const WORK = [
  [/희망(하지)?않|희망안|희망없|비희망|미희망|구직(하지)?않|구직의사없|가사|육아|출산|비경제/, '취업 희망 없음'],
  [/군입대|입대|군복무|병역|군인|전역예정/, '군 복무'],
  [/프리랜서|개인레슨|1인강사/, '프리랜서'],
  [/계약|임시|비정규|아르바이트|알바|파트타임|시간제|단기|인턴|일용|촉탁|기간제/, '임시·계약직'],
  [/창업|개업|자영업|사업자/, '창업'],
  [/진학|대학원|편입|학사학위|전공심화|유학/, '진학'],
  [/미취업|구직|취준|취업준비|실업|무직/, '구직 중'],
  [/취업|재직|정규|근무|직장|입사|취직/, '취업'],
  [/기타|모름|미확인|연락두절|확인불가/, '기타'],
];
const norm = t => String(t ?? '').replace(/[\s·.*()\-_/]/g, '').toLowerCase();
function cellVal(f, v) {
  if (v === null || v === undefined || v === '') return '';
  if (v instanceof Date) { const d = new Date(v.getTime() - v.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 10); }
  let s = String(v).trim();
  if (f.type === 'number') { const n = parseInt(s.replace(/[^0-9]/g, ''), 10); return Number.isFinite(n) ? n : ''; }
  if (f.type === 'date') {
    const m = s.match(/^(\d{2,4})[.\-/년\s]*(\d{1,2})[.\-/월\s]*(\d{1,2})/);
    if (m) { let y = m[1]; if (y.length === 2) y = (Number(y) > 30 ? '19' : '20') + y; return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; }
    if (/^\d{6}$/.test(s)) { const y = Number(s.slice(0, 2)) > 30 ? '19' : '20'; return `${y}${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4, 6)}`; }
    return s;
  }
  if (f.type === 'tel') { const d = s.replace(/[^0-9]/g, ''); if (/^0?10\d{8}$/.test(d)) { const x = d.startsWith('0') ? d : '0' + d; return `${x.slice(0, 3)}-${x.slice(3, 7)}-${x.slice(7)}`; } return s; }
  if (f.k === 'work') { const t = s.replace(/[\s·.()\-_/,]/g, ''); const hit = WORK.find(([re]) => re.test(t)); return hit ? hit[1] : s; }
  if (f.k === 'round') { const t = s.replace(/\s/g, ''); return { 수시1: '수시1차', 수시1차: '수시1차', 수시2: '수시2차', 수시2차: '수시2차', 정시: '정시', 추가: '추가모집', 추가모집: '추가모집' }[t] || s; }
  if (f.type === 'select') { const t = norm(s), o = f.opts.find(x => norm(x) === t); return o || s; }
  return s;
}
async function readSheet(file) {
  if (!file) return;
  const s = sec();
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
    const hi = rows.findIndex(r => r.filter(x => String(x).trim()).length >= 2);
    if (hi < 0) throw new Error('제목 행을 찾지 못했습니다.');
    const head = rows[hi], map = [], unknown = [];
    head.forEach((h, i) => {
      const n = norm(h); if (!n) return;
      let f = s.fields.find(x => norm(x.label) === n || x.k === n);
      if (!f && ALIAS[n]) { const k = ALIAS[n] === '@status' ? s.statusKey : ALIAS[n] === '@year' ? s.yearKey : ALIAS[n]; f = s.fields.find(x => x.k === k); }
      if (f && !map.some(m => m.f === f)) map.push({ i, f }); else unknown.push(String(h).trim());
    });
    const items = [], skipped = [];
    rows.slice(hi + 1).forEach((r, ri) => {
      if (!r.some(x => String(x).trim())) return;
      const d = {}; map.forEach(({ i, f }) => { const v = cellVal(f, r[i]); if (v !== '') d[f.k] = v; });
      s.fields.forEach(f => { if (f.def && !d[f.k]) d[f.k] = f.def; });
      if (s.yearKey && !d[s.yearKey] && S.year !== 'all') d[s.yearKey] = Number(S.year);
      const miss = s.fields.filter(f => f.req && !d[f.k]).map(f => f.label);
      if (miss.length) { skipped.push(`${hi + ri + 2}행(${miss.join(', ')} 없음)`); return; }
      const hit = x => (d.sid && x.data.sid && String(x.data.sid) === String(d.sid)) || (x.data.name === d.name && x.data.phone && x.data.phone === d.phone);
      const dup = items.find(hit);
      if (dup) { Object.assign(dup.data, d); return; }
      const same = S.recs.find(x => x.section === S.tab && hit(x));
      items.push(same ? { id: same.id, section: S.tab, data: { ...same.data, ...d }, via: same.via, seen: true, upd: true } : { id: crypto.randomUUID(), section: S.tab, data: d, via: 'import', seen: true });
    });
    importView(file.name, map, unknown, items, skipped);
  } catch (e) { toast('읽지 못했습니다: ' + e.message); }
}
function importView(name, map, unknown, items, skipped) {
  const s = sec(), add = items.filter(x => !x.upd).length, upd = items.length - add, cols = map.map(m => m.f);
  app.innerHTML = header() + `<div class="card"><div class="row" style="margin-bottom:10px"><h2 style="margin:0" class="grow">${s.title} 엑셀 불러오기</h2><button class="btn ghost sm" id="back">취소</button></div>
    <p class="note">파일: ${esc(name)}<br>맞춘 열: ${cols.map(f => esc(f.label)).join(', ') || '없음'}${unknown.length ? `<br>무시한 열: ${unknown.map(esc).join(', ')}` : ''}</p>
    <div class="stats"><div class="stat"><div class="k">새로 추가</div><div class="v">${add}<small>명</small></div></div><div class="stat"><div class="k">기존 정보 갱신</div><div class="v">${upd}<small>명</small></div></div><div class="stat"><div class="k">제외</div><div class="v">${skipped.length}<small>행</small></div></div><div class="stat"><div class="k">합계</div><div class="v">${items.length}<small>명</small></div></div></div>
    ${skipped.length ? `<p class="note" style="color:var(--r)">필수 항목이 비어 제외: ${skipped.slice(0, 20).map(esc).join(', ')}${skipped.length > 20 ? ` 외 ${skipped.length - 20}행` : ''}</p>` : ''}
    <div class="tw" style="max-height:50vh;overflow:auto"><table><thead><tr><th></th>${cols.map(f => `<th>${esc(f.label)}</th>`).join('')}</tr></thead>
    <tbody>${items.slice(0, 200).map(x => `<tr><td>${x.upd ? '<span class="badge">갱신</span>' : '<span class="badge b-합격">추가</span>'}</td>${cols.map(f => `<td>${esc(x.data[f.k] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${items.length > 200 ? `<p class="note">미리보기는 200명까지만 보입니다.</p>` : ''}
    <div class="err" id="err"></div><div class="row"><button class="btn" id="go" ${items.length ? '' : 'disabled'}>${items.length}명 저장</button></div>
    <p class="note">같은 학번, 또는 같은 이름과 연락처가 이미 있으면 새로 만들지 않고 그 사람 정보를 갱신합니다.</p></div>`;
  bindHeader();
  $('#back').onclick = listView;
  $('#go').onclick = async () => {
    const b = $('#go'); b.disabled = true;
    try {
      for (let i = 0; i < items.length; i += 200) { b.textContent = `저장 중 ${Math.min(i + 200, items.length)}/${items.length}`; await api('bulk', { records: items.slice(i, i + 200).map(({ upd, ...r }) => r) }); }
      await load(); toast(`${items.length}명을 저장했습니다.`); listView();
    } catch (e) { $('#err').textContent = e.message; b.disabled = false; b.textContent = '다시 저장'; }
  };
}

function input(f, v) {
  const val = esc(v ?? ''), id = 'f_' + f.k;
  if (f.type === 'select') { const opts = v && !f.opts.includes(v) ? [...f.opts, v] : f.opts; return `<select class="input" id="${id}" onchange="this.nextElementSibling.hidden=this.value!=='__own';if(!this.nextElementSibling.hidden)this.nextElementSibling.focus()"><option value="">선택</option>${opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}<option value="__own">직접 입력</option></select><input class="input" id="${id}_own" placeholder="${esc(f.label)} 직접 입력" style="margin-top:6px" hidden>`; }
  if (f.type === 'textarea') return `<textarea class="input" id="${id}">${val}</textarea>`;
  return `<input class="input" id="${id}" type="${f.type || 'text'}" value="${val}">`;
}
const NEXT = { applicant: 'student', student: 'alumni' };

function detail(rec, preset) {
  const s = sec(), d = rec ? rec.data : Object.fromEntries(s.fields.filter(f => f.def).map(f => [f.k, f.def]));
  if (!rec && s.yearKey) d[s.yearKey] = S.year !== 'all' ? Number(S.year) : new Date().getFullYear();
  if (!rec && preset) Object.assign(d, preset);
  const nx = NEXT[S.tab];
  app.innerHTML = header() + `
    <div class="card"><div class="row" style="margin-bottom:12px"><h2 style="margin:0" class="grow">${rec ? esc(d.name) : s.title + ' 추가'}</h2><button class="btn ghost sm" id="back">목록</button></div>
      ${rec && rec.via === 'form' ? `<p class="note" style="margin-top:-4px">입력 링크로 제출됨 · 동의 ${esc(String(d.consentAt || '').slice(0, 10))}</p>` : ''}
      <div class="form">${s.fields.map(f => `<label class="field ${f.full ? 'full' : ''}"><span>${esc(f.label)}${f.req ? ' <i>*</i>' : ''}${f.admin ? ' · 관리' : ''}</span>${input(f, d[f.k])}</label>`).join('')}</div>
      <div class="err" id="err"></div>
      <div class="row"><button class="btn" id="sv">저장</button>${rec && nx ? `<button class="btn ghost" id="mv">${SA.SECTIONS[nx].title}으로 이동</button>` : ''}${rec && S.role !== 'staff' ? '<button class="btn red" id="del">삭제</button>' : ''}</div></div>
    ${rec && S.tab === 'student' && S.role !== 'staff' ? counselPanel(d) : ''}
    ${S.tab === 'counsel' ? studentPanel(d) : ''}
    ${rec ? `<div class="card"><h2>안내 문구 보내기</h2><div class="row"><select class="input grow" id="tp">${S.tpls.folders.map(f => `<optgroup label="${esc(f)}">${S.tpls.items.filter(t => t.folder === f).map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</optgroup>`).join('')}</select><button class="btn ghost" id="tc">이름 넣어 복사</button></div>
      <p class="note">${d.phone ? '연락처 ' + esc(d.phone) + ' · ' : ''}복사한 뒤 문자나 카카오톡에 붙여 넣으세요.</p></div>` : ''}`;
  bindHeader();
  $('#back').onclick = listView;
  const collect = () => { const o = { ...d }; for (const f of s.fields) { let v = $('#f_' + f.k).value.trim(); if (v === '__own') v = $('#f_' + f.k + '_own').value.trim(); if (f.type === 'number' && v) v = Number(v); o[f.k] = v; } return o; };
  $('#sv').onclick = async () => {
    const o = collect(), miss = s.fields.filter(f => f.req && !o[f.k]).map(f => f.label);
    if (miss.length) { $('#err').textContent = miss.join(', ') + ' 항목을 입력하세요.'; return; }
    $('#sv').disabled = true;
    try { await api('save', { record: { id: rec?.id || crypto.randomUUID(), section: S.tab, data: o, via: rec?.via || 'admin', seen: true } }); await load(); toast('저장했습니다.'); listView(); }
    catch (e) { $('#err').textContent = e.message; $('#sv').disabled = false; }
  };
  if (rec && !rec.seen) api('save', { record: { ...rec, seen: true } }).then(() => { rec.seen = true; }).catch(() => {});
  if (rec && nx) $('#mv').onclick = async () => {
    const t = SA.SECTIONS[nx], o = collect(), nd = {};
    t.fields.forEach(f => { if (o[f.k] !== undefined && f.k !== t.statusKey) nd[f.k] = o[f.k]; else if (f.def) nd[f.k] = f.def; });
    if (nx === 'student') nd.entry = nd.entry || o.year || new Date().getFullYear();
    if (nx === 'alumni') nd.grad = nd.grad || new Date().getFullYear();
    try {
      await api('move', { record: { id: crypto.randomUUID(), section: nx, data: nd, via: 'admin', seen: true, from: rec.id }, oldId: rec.id }); await load();
      Object.assign(S, { tab: nx, year: 'all', status: 'all', q: '' }); toast(`${t.title}으로 옮겼습니다. 빈 항목을 채워 주세요.`);
      detail(S.recs.filter(r => r.section === nx).find(r => r.from === rec.id));
    } catch (e) { $('#err').textContent = e.message; }
  };
  if (rec && $('#del')) {
    let armed = false;
    $('#del').onclick = async () => {
      if (!armed) { armed = true; $('#del').textContent = '한 번 더 누르면 삭제'; setTimeout(() => { armed = false; const b = $('#del'); if (b) b.textContent = '삭제'; }, 3000); return; }
      try { await api('del', { id: rec.id }); await load(); toast('삭제했습니다.'); listView(); } catch (e) { $('#err').textContent = e.message; }
    };
  }
  app.querySelectorAll('[data-cid]').forEach(el => el.onclick = () => { S.tab = 'counsel'; detail(S.recs.find(r => r.id === el.dataset.cid)); });
  if ($('#cadd')) $('#cadd').onclick = () => { S.tab = 'counsel'; detail(null, { sid: d.sid, name: d.name, grade: d.grade, phone: d.phone, status: '예정' }); };
  if ($('#sgo')) $('#sgo').onclick = () => { const st = studentOf(d); if (st) { S.tab = 'student'; detail(st); } };
  if (rec) {
    $('#tc').onclick = () => { const t = S.tpls.items.find(x => x.id === $('#tp').value); if (!t) return; copy(fill(t.body, d, t.link || S.tab), '문구를 복사했습니다.'); };
  }
}
const fill = (body, d, k) => body.replaceAll('{이름}', d.name || '').replaceAll('{링크}', formLink(k));
const studentOf = d => S.recs.find(r => r.section === 'student' && ((d.sid && String(r.data.sid) === String(d.sid)) || (!d.sid && r.data.name === d.name)));
function counselPanel(d) {
  const list = S.recs.filter(r => r.section === 'counsel' && ((d.sid && String(r.data.sid) === String(d.sid)) || (!d.sid && r.data.name === d.name)))
    .sort((a, b) => String(b.data.cdate || b.created).localeCompare(String(a.data.cdate || a.created)));
  return `<div class="card"><div class="row" style="margin-bottom:10px"><h2 style="margin:0" class="grow">상담 기록 ${list.length}건</h2><button class="btn ghost sm" id="cadd">상담 기록 추가</button></div>
    ${list.map(r => `<div data-cid="${r.id}" style="cursor:pointer;padding:10px 0;border-top:1px solid var(--line)"><div class="row"><b>${esc(r.data.cdate || '상담일 미정')}</b><span class="badge b-${esc(r.data.status)}">${esc(r.data.status || '-')}</span><span class="muted">${esc(r.data.topic || '')}</span></div>
      <div class="note" style="margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.data.note || r.data.want || r.data.hard || '')}</div></div>`).join('') || '<p class="note">아직 상담 기록이 없습니다.</p>'}</div>`;
}
function studentPanel(d) {
  const st = studentOf(d);
  if (!st) return '';
  const x = st.data;
  return `<div class="card"><div class="row" style="margin-bottom:6px"><h2 style="margin:0" class="grow">재학생 정보</h2><button class="btn ghost sm" id="sgo">재학생 화면</button></div>
    <p class="note">${esc(x.entry || '')}년 입학 · ${esc(x.grade || '-')}학년 · ${esc(x.status || '-')} · 국가장학금 ${esc(x.kosaf || '-')}${x.job ? ' · ' + esc(x.job) : ''}${x.cert ? '<br>보유 자격증: ' + esc(x.cert) : ''}${x.memo ? '<br>관리 메모: ' + esc(x.memo) : ''}</p></div>`;
}

function tplView() {
  const T = S.tpls, cur = S.folder, list = T.items.filter(t => cur === 'all' || t.folder === cur);
  const cnt = f => T.items.filter(t => t.folder === f).length;
  app.innerHTML = header() + `
    <div class="card"><div class="row">
      <div class="tabs grow" style="margin:0"><button data-f="all" class="${cur === 'all' ? 'on' : ''}">전체 ${T.items.length}</button>${T.folders.map(f => `<button data-f="${esc(f)}" class="${cur === f ? 'on' : ''}">${esc(f)} ${cnt(f)}</button>`).join('')}</div>
      <button class="btn ghost sm" id="nf">+ 폴더</button></div>
      ${cur !== 'all' ? `<div class="row" style="margin-top:10px"><button class="btn ghost sm" id="rn">폴더 이름 바꾸기</button><button class="btn red sm" id="df">폴더 삭제</button></div>` : ''}
    </div>
    <div class="row" style="margin-bottom:12px"><button class="btn" id="ad">+ 문구 추가</button><span class="grow"></span><span class="note">{이름}은 받는 사람 이름, {링크}는 입력 링크로 바뀝니다.</span></div>
    ${list.map(t => S.open === t.id ? `<div class="card tpl">
        <div class="form"><label class="field"><span>제목</span><input class="input" id="e_title" value="${esc(t.title)}"></label>
        <label class="field"><span>폴더</span><select class="input" id="e_folder">${T.folders.map(f => `<option ${f === t.folder ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
        <label class="field full"><span>내용</span><textarea class="input" id="e_body">${esc(t.body)}</textarea></label></div>
        <div class="row" style="margin-top:10px"><button class="btn" id="es">저장</button><button class="btn ghost" id="ec">복사</button><button class="btn ghost" id="ex">닫기</button><span class="grow"></span><button class="btn red sm" id="ed">삭제</button></div></div>`
      : `<div class="card" data-open="${t.id}" style="cursor:pointer;padding:16px 20px"><div class="row"><span class="badge">${esc(t.folder)}</span><b class="grow">${esc(t.title)}</b><button class="btn ghost sm" data-copy="${t.id}">복사</button></div>
        <div class="note" style="margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.body.split('\n').filter(Boolean).slice(1, 2).join(' ') || t.body)}</div></div>`).join('')
      || `<div class="card muted" style="text-align:center;padding:30px">이 폴더에 저장된 문구가 없습니다. [+ 문구 추가]를 눌러 넣어 두세요.</div>`}`;
  bindHeader();
  const persist = async msg => { try { await api('templates', { templates: S.tpls }); toast(msg); } catch (e) { toast(e.message); } };
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.folder = b.dataset.f; S.open = null; tplView(); });
  app.querySelectorAll('[data-open]').forEach(c => c.onclick = () => { S.open = c.dataset.open; tplView(); });
  app.querySelectorAll('[data-copy]').forEach(b => b.onclick = e => { e.stopPropagation(); { const t = T.items.find(t => t.id === b.dataset.copy); copy(t.body.replaceAll('{링크}', formLink(t.link || 'student'))); } });
  $('#nf').onclick = async () => {
    const n = (prompt('새 폴더 이름') || '').trim(); if (!n) return;
    if (T.folders.includes(n)) { toast('같은 이름의 폴더가 있습니다.'); return; }
    T.folders.push(n); S.folder = n; tplView(); await persist('폴더를 만들었습니다.');
  };
  if (cur !== 'all') {
    $('#rn').onclick = async () => {
      const n = (prompt('폴더 새 이름', cur) || '').trim(); if (!n || n === cur) return;
      if (T.folders.includes(n)) { toast('같은 이름의 폴더가 있습니다.'); return; }
      T.folders[T.folders.indexOf(cur)] = n; T.items.forEach(t => { if (t.folder === cur) t.folder = n; }); S.folder = n; tplView(); await persist('폴더 이름을 바꿨습니다.');
    };
    $('#df').onclick = async () => {
      if (cnt(cur)) { toast('폴더 안의 문구를 먼저 옮기거나 지워 주세요.'); return; }
      T.folders = T.folders.filter(f => f !== cur); S.folder = 'all'; tplView(); await persist('폴더를 지웠습니다.');
    };
  }
  $('#ad').onclick = () => {
    const f = cur !== 'all' ? cur : (T.folders[0] || '기타'); if (!T.folders.includes(f)) T.folders.push(f);
    const t = { id: 't' + Date.now(), folder: f, title: '새 문구', body: '[광주보건대 시니어운동처방학과] {이름}님, ' };
    T.items.unshift(t); S.open = t.id; tplView(); $('#e_title').select();
  };
  const t = T.items.find(x => x.id === S.open);
  if (t && $('#es')) {
    $('#es').onclick = async () => { Object.assign(t, { title: $('#e_title').value.trim() || '제목 없음', folder: $('#e_folder').value, body: $('#e_body').value }); S.open = null; tplView(); await persist('문구를 저장했습니다.'); };
    $('#ec').onclick = () => copy($('#e_body').value.replaceAll('{링크}', formLink('student')));
    $('#ex').onclick = () => { S.open = null; tplView(); };
    let armed = false;
    $('#ed').onclick = async () => {
      if (!armed) { armed = true; $('#ed').textContent = '한 번 더 누르면 삭제'; return; }
      T.items = T.items.filter(x => x.id !== t.id); S.open = null; tplView(); await persist('문구를 지웠습니다.');
    };
  }
}

// 업무 목록(조교용, 관리자도 봄): 완료 체크 후 1분 동안은 목록에 남아 되돌릴 수 있고, 그 뒤 완료 목록으로 옮겨진다
const DONE_HOLD = 60 * 1000;
let wTimer, wSync = 0;
const openWork = () => S.work.filter(w => !w.done || Date.now() - w.doneAt < DONE_HOLD);
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
function dday(due) {
  if (!due) return '<span class="muted">기한 없음</span>';
  const n = Math.round((new Date(due + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5);
  const c = n < 0 ? 'b-불합격' : n <= 2 ? 'b-상담' : '';
  return `<span class="badge ${c}">${n < 0 ? `${-n}일 지남` : n === 0 ? '오늘까지' : `D-${n}`}</span> <span class="muted">${due.slice(5).replace('-', '.')}</span>`;
}
const when = t => { const d = new Date(t); return `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const who = r => r === 'staff' ? '조교' : r === 'admin' ? '관리자' : '';
async function workOp(op, item, msg) {
  try { const r = await api('work', { op, item }); S.work = r.work || S.work; if (msg) toast(msg); }
  catch (e) { toast(e.message); }
  workView();
}

// 달력: 기한이 있는 업무를 날짜 칸에 모두 보여 준다(할 일·완료 모두)
function calView() {
  const t = today(); if (!S.wmon) S.wmon = t.slice(0, 7);
  const [y, m] = S.wmon.split('-').map(Number), first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
  const pad = n => String(n).padStart(2, '0'), byDay = {};
  S.work.filter(w => w.due && w.due.startsWith(S.wmon)).forEach(w => (byDay[w.due] = byDay[w.due] || []).push(w));
  const noDue = S.work.filter(w => !w.due && !w.done).length;
  let cells = '';
  for (let i = 0; i < first.getDay(); i++) cells += '<div class="cday off"></div>';
  for (let d = 1; d <= days; d++) {
    const k = `${S.wmon}-${pad(d)}`, list = (byDay[k] || []).sort((a, b) => a.done - b.done), wd = (first.getDay() + d - 1) % 7;
    cells += `<div class="cday ${k === t ? 'today' : ''} ${k === S.wsel ? 'sel' : ''} ${wd === 0 ? 'sun' : wd === 6 ? 'sat' : ''}" data-cday="${k}"><div class="cn">${d}</div>
      ${list.slice(0, 3).map(w => `<div class="cev ${w.done ? 'done' : k < t ? 'late' : ''}" data-cev="${w.id}" title="${esc(w.title)}">${esc(w.title)}</div>`).join('')}
      ${list.length > 3 ? `<div class="cmore">+${list.length - 3}</div>` : ''}</div>`;
  }
  const sel = S.wsel ? S.work.filter(w => w.due === S.wsel).sort((a, b) => a.done - b.done) : [];
  return `<div class="card cal"><div class="row" style="margin-bottom:10px"><button class="btn ghost sm" data-cm="-1">‹</button>
      <b class="grow" style="text-align:center;font-size:16px">${y}년 ${m}월</b><button class="btn ghost sm" data-cm="1">›</button></div>
    ${S.wmon !== t.slice(0, 7) ? '<div style="text-align:center;margin:-4px 0 8px"><button class="btn ghost sm" data-cm="0">이번 달</button></div>' : ''}
    <div class="cgrid">${'일월화수목금토'.split('').map((d, i) => `<div class="chd ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${d}</div>`).join('')}${cells}</div>
    ${S.wsel ? `<div class="csel"><div class="row"><b class="grow">${S.wsel.slice(5).replace('-', '월 ')}일</b><button class="btn ghost sm" data-cclose>닫기</button></div>
      ${sel.map(w => `<div class="note" style="margin-top:6px">${w.done ? '✓ ' : ''}<span data-cev="${w.id}" style="cursor:pointer;${w.done ? 'text-decoration:line-through' : 'color:var(--ink)'}">${esc(w.title)}</span></div>`).join('') || '<div class="note" style="margin-top:6px">이 날 기한인 업무가 없습니다.</div>'}
      ${S.wview === 'todo' ? '<div class="note" style="margin-top:6px">새 업무를 입력하면 이 날짜가 기한으로 들어갑니다.</div>' : ''}</div>` : ''}
    <p class="note" style="margin:10px 0 0">날짜를 누르면 그날 업무를 보고, 그 날짜로 새 업무를 넣을 수 있습니다.${noDue ? ` 기한 없는 할 일 ${noDue}건은 달력에 나오지 않습니다.` : ''}</p></div>`;
}

function workView() {
  clearInterval(wTimer);
  const now = Date.now(), todo = openWork().sort((a, b) => (a.done - b.done) || ((a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : a.created - b.created));
  const done = S.work.filter(w => w.done && now - w.doneAt >= DONE_HOLD).sort((a, b) => b.doneAt - a.doneAt);
  const late = todo.filter(w => !w.done && w.due && w.due < today()).length;
  const item = w => {
    if (S.wedit === w.id) return `<div class="witem"><div class="form grow">
      <label class="field full"><span>업무</span><input class="input" id="we_t" value="${esc(w.title)}"></label>
      <label class="field"><span>기한</span><input class="input" type="date" id="we_d" value="${esc(w.due)}"></label>
      <label class="field"><span>메모</span><input class="input" id="we_m" value="${esc(w.memo)}"></label></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" id="we_s">저장</button><button class="btn ghost sm" id="we_x">닫기</button><span class="grow"></span>${S.role === 'admin' ? `<button class="btn red sm" data-wdel="${w.id}">삭제</button>` : ''}</div></div>`;
    const left = w.done ? Math.max(0, Math.ceil((DONE_HOLD - (now - w.doneAt)) / 1000)) : 0;
    return `<div class="witem ${w.done ? 'wdone' : ''}"><label class="wchk"><input type="checkbox" data-wck="${w.id}" ${w.done ? 'checked' : ''}></label>
      <div class="grow" data-wed="${w.id}" style="cursor:pointer"><div class="wt">${esc(w.title)}</div>
      <div class="note">${w.done ? `${left}초 뒤 완료 목록으로 옮겨집니다. 잘못 눌렀으면 체크를 다시 눌러 되돌리세요.` : `${dday(w.due)}${w.memo ? ` · ${esc(w.memo)}` : ''}`}</div></div></div>`;
  };
  app.innerHTML = header() + `
    <div class="stats"><div class="stat"><div class="k">할 일</div><div class="v">${todo.filter(w => !w.done).length}<small>건</small></div></div>
      <div class="stat"><div class="k">기한 지남</div><div class="v" style="${late ? 'color:var(--r)' : ''}">${late}<small>건</small></div></div>
      <div class="stat"><div class="k">오늘까지</div><div class="v">${todo.filter(w => !w.done && w.due === today()).length}<small>건</small></div></div>
      <div class="stat"><div class="k">완료</div><div class="v">${done.length}<small>건</small></div></div></div>
    <div class="tabs"><button data-wv="todo" class="${S.wview === 'todo' ? 'on' : ''}">할 일</button><button data-wv="done" class="${S.wview === 'done' ? 'on' : ''}">완료된 업무 ${done.length}</button></div>
    <div class="wsplit"><div class="wmain">
    ${S.wview === 'todo' ? `<div class="card"><div class="row">
        <input class="input grow" id="wn_t" placeholder="새 업무 (예: 국가장학금 미신청자 연락)" style="min-width:200px">
        <input class="input" type="date" id="wn_d" style="width:auto"><button class="btn" id="wn_a">추가</button></div>
        <input class="input" id="wn_m" placeholder="메모 (선택)" style="margin-top:8px"></div>
      <div class="card">${todo.map(item).join('') || '<div class="muted" style="text-align:center;padding:24px">남은 업무가 없습니다.</div>'}</div>
      <p class="note">체크하면 1분 동안 이 목록에 남아 있다가 [완료된 업무]로 옮겨집니다. 업무를 누르면 내용·기한을 고칠 수 있습니다.</p>`
    : `<div class="card"><div class="tw"><table><thead><tr><th>업무</th><th>기한</th><th>완료</th><th>처리</th><th></th></tr></thead><tbody>
        ${done.map(w => `<tr style="cursor:default"><td style="text-align:left;white-space:normal">${esc(w.title)}${w.memo ? `<div class="note">${esc(w.memo)}</div>` : ''}</td><td>${esc(w.due || '-')}</td><td>${when(w.doneAt)}</td><td>${who(w.doneBy)}</td>
        <td><button class="btn ghost sm" data-wback="${w.id}">되돌리기</button>${S.role === 'admin' ? ` <button class="btn red sm" data-wdel="${w.id}">삭제</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="padding:24px">완료된 업무가 없습니다.</td></tr>'}
      </tbody></table></div></div>`}
    </div><div class="wside">${calView()}</div></div>`;
  bindHeader();
  if (S.wsel && $('#wn_d') && !$('#wn_d').value) $('#wn_d').value = S.wsel;
  app.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => {
    const n = +b.dataset.cm; if (!n) S.wmon = today().slice(0, 7);
    else { const [y, m] = S.wmon.split('-').map(Number), d = new Date(y, m - 1 + n, 1); S.wmon = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }
    workView();
  });
  app.querySelectorAll('[data-cday]').forEach(c => c.onclick = e => { if (e.target.closest('[data-cev]')) return; S.wsel = S.wsel === c.dataset.cday ? null : c.dataset.cday; workView(); });
  app.querySelectorAll('[data-cev]').forEach(c => c.onclick = () => {
    const w = S.work.find(x => x.id === c.dataset.cev); if (!w) return;
    const gone = w.done && Date.now() - w.doneAt >= DONE_HOLD;
    S.wview = gone ? 'done' : 'todo'; S.wedit = gone ? null : w.id; S.wsel = w.due || null; workView();
  });
  $('[data-cclose]') && ($('[data-cclose]').onclick = () => { S.wsel = null; workView(); });
  app.querySelectorAll('[data-wv]').forEach(b => b.onclick = () => { S.wview = b.dataset.wv; S.wedit = null; workView(); });
  if ($('#wn_a')) {
    const add = () => { const t = $('#wn_t').value.trim(); if (!t) { $('#wn_t').focus(); return; } workOp('add', { title: t, due: $('#wn_d').value, memo: $('#wn_m').value.trim() }, '업무를 추가했습니다.'); };
    $('#wn_a').onclick = add; $('#wn_t').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) add(); };
  }
  app.querySelectorAll('[data-wck]').forEach(c => c.onchange = () => {
    const w = S.work.find(x => x.id === c.dataset.wck); w.done = c.checked; w.doneAt = c.checked ? Date.now() : 0; workView();
    workOp('done', { id: w.id, done: c.checked });
  });
  app.querySelectorAll('[data-wed]').forEach(d => d.onclick = () => { S.wedit = d.dataset.wed; workView(); });
  app.querySelectorAll('[data-wback]').forEach(b => b.onclick = () => workOp('done', { id: b.dataset.wback, done: false }, '할 일로 되돌렸습니다.'));
  app.querySelectorAll('[data-wdel]').forEach(b => { let armed = false; b.onclick = () => { if (!armed) { armed = true; b.textContent = '한 번 더'; return; } S.wedit = null; workOp('del', { id: b.dataset.wdel }, '삭제했습니다.'); }; });
  if ($('#we_s')) {
    $('#we_s').onclick = () => { const id = S.wedit; S.wedit = null; workOp('edit', { id, title: $('#we_t').value, due: $('#we_d').value, memo: $('#we_m').value }, '저장했습니다.'); };
    $('#we_x').onclick = () => { S.wedit = null; workView(); };
  }
  // 1초마다 남은 시간을 고치고, 30초마다 서버에서 다시 받아 다른 사람이 고친 것도 보이게 한다
  wTimer = setInterval(async () => {
    if (S.tab !== 'work' || !S.pw || S.wedit || document.activeElement?.closest?.('.card input')) return;
    if (Date.now() - wSync > 30000) { wSync = Date.now(); try { S.work = (await api('worklist')).work || S.work; } catch {} }
    if (S.work.some(w => w.done && Date.now() - w.doneAt < DONE_HOLD + 1500) || Date.now() - wSync < 1200) workView();
  }, 1000);
}

loginView();

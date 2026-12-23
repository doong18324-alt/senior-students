/**
 * 시니어운동처방학과 앱(campus) 서버. Code.gs와 같은 프로젝트에 둡니다.
 * 학생관리 명단(records)의 재학생·졸업생만 가입할 수 있습니다.
 *  - 생년월일이 명단과 맞으면 바로 가입
 *  - 명단에 생년월일이 없거나, 본인이 입력 링크로 낸 기록이면 학과 승인 뒤 이용
 */
const M_COLS = ['rid', 'name', 'section', 'salt', 'hash', 'ok', 'created', 'last', 'tokens'];
const P_COLS = ['id', 'kind', 'aud', 'created', 'updated', 'by', 'data'];
const A_COLS = ['post', 'rid', 'type', 'at'];
const KINDS = ['news', 'event', 'film', 'faq', 'ask'];
const AUDS = ['all', 'member', 'student', 'g1', 'g2', 'alumni'];
const OUT_STATUS = ['제적', '자퇴'];
const TOKEN_DAYS = 60;

function tab_(name, cols) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(cols); sh.setFrozenRows(1); }
  return sh;
}
function rows_(name, cols) {
  const sh = tab_(name, cols), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, cols.length).getValues().map((v, i) => { const o = { _r: i + 2 }; cols.forEach((c, k) => { o[c] = v[k]; }); return o; });
}
function put_(name, cols, o) {
  const v = cols.map(c => o[c] === undefined ? '' : o[c]);
  const sh = tab_(name, cols);
  if (o._r) sh.getRange(o._r, 1, 1, cols.length).setValues([v]); else sh.appendRow(v);
}
function json_(s, d) { try { return JSON.parse(s); } catch (e) { return d; } }
function tel_(s) { const d = String(s === undefined || s === null ? '' : s).replace(/\D/g, ''); return /^1\d{8,9}$/.test(d) ? '0' + d : d; }
function name_(s) { return String(s || '').replace(/\s/g, ''); }
function ymd_(s) {
  if (s instanceof Date) return Utilities.formatDate(s, 'Asia/Seoul', 'yyyyMMdd');
  const m = String(s || '').match(/(\d{4})\D*(\d{1,2})\D+(\d{1,2})/) || String(s || '').match(/^(\d{4})(\d{2})(\d{2})/);
  return m ? m[1] + ('0' + m[2]).slice(-2) + ('0' + m[3]).slice(-2) : '';
}
function hex_(s) {
  return 'h' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function slow_(pw, salt) { let h = salt + pw; for (let i = 0; i < 200; i++) h = hex_(h + salt); return h; }

function gate_(key, max) {
  const c = CacheService.getScriptCache(), n = Number(c.get(key) || 0);
  if (n >= max) throw new Error('여러 번 맞지 않아 10분 동안 잠겼습니다. 잠시 뒤 다시 해 주세요.');
  return () => c.put(key, String(n + 1), 600);
}

function roster_() {
  return readAll().filter(r => (r.section === 'student' && OUT_STATUS.indexOf(r.data.status) < 0) || r.section === 'alumni');
}
function inAud_(aud, r) {
  if (aud === 'all' || aud === 'member') return true;
  if (aud === 'alumni') return r.section === 'alumni';
  if (r.section !== 'student') return false;
  return aud === 'student' || aud === 'g' + String(r.data.grade || '');
}
function posts_() {
  return rows_('posts', P_COLS).map(p => ({ id: p.id, kind: p.kind, aud: p.aud, created: Number(p.created), updated: Number(p.updated), data: json_(p.data, {}) }));
}

// 로그인 전이거나 회원이 부르는 요청. 해당 없으면 null
function campus(p) {
  const f = { pub: pub_, msignup: signup_, mlogin: login_, mfeed: feed_, mact: act_, mask: ask_, mcounsel: counsel_, mprofile: profile_, mout: logout_ }[p.action];
  return f ? f(p) : null;
}

function pub_() {
  return { ok: true, posts: posts_().filter(x => x.aud === 'all' && x.kind !== 'ask').map(x => ({ id: x.id, kind: x.kind, created: x.created, data: x.data })) };
}

function find_(p) {
  const t = tel_(p.phone);
  if (t.length < 10) return null;
  return roster_().filter(r => tel_(r.data.phone) === t);
}

function signup_(p) {
  const t = tel_(p.phone), miss = gate_('su' + t, 6), missAll = gate_('suAll', 80);
  const pw = String(p.pass || '');
  if (pw.length < 8 || pw.length > 100) return { ok: false, error: '비밀번호는 8자 이상으로 정해 주세요.' };
  const r = (find_(p) || []).find(x => name_(x.data.name) === name_(p.name));
  const no = () => { miss(); missAll(); return { ok: false, error: '학과 명단에서 확인되지 않습니다. 이름과 휴대폰 번호를 다시 확인하거나 학과로 연락해 주세요.' }; };
  if (!r) return no();
  const birth = ymd_(r.data.birth);
  if (birth && birth !== ymd_(p.birth)) return no();
  const ok = !!birth && r.via !== 'form';
  return withLock(() => {
    if (rows_('members', M_COLS).some(m => m.rid === r.id)) return { ok: false, error: '이미 가입하셨습니다. 로그인해 주세요. 비밀번호를 잊으셨으면 학과에서 초기화해 드립니다.' };
    const salt = Utilities.getUuid(), m = { rid: r.id, name: r.data.name, section: r.section, salt: salt, hash: slow_(pw, salt), ok: ok, created: Date.now(), last: Date.now(), tokens: '[]' };
    if (!ok) { put_('members', M_COLS, m); return { ok: true, wait: true }; }
    const token = grant_(m);
    put_('members', M_COLS, m);
    return { ok: true, token: token };
  });
}

function grant_(m) {
  const token = Utilities.getUuid() + Utilities.getUuid();
  const list = json_(m.tokens, []).filter(x => x[1] > Date.now()).slice(-3);
  list.push([hex_(token), Date.now() + TOKEN_DAYS * 864e5]);
  m.tokens = JSON.stringify(list); m.last = Date.now();
  return token;
}

function login_(p) {
  const miss = gate_('li' + tel_(p.phone), 8);
  const ids = (find_(p) || []).map(r => r.id);
  const m = rows_('members', M_COLS).find(x => ids.indexOf(x.rid) >= 0 && slow_(String(p.pass || ''), x.salt) === x.hash);
  if (!m) { miss(); return { ok: false, error: '휴대폰 번호나 비밀번호가 맞지 않습니다.' }; }
  if (!yes_(m.ok)) return { ok: false, wait: true, error: '학과에서 확인하고 있습니다. 승인되면 바로 쓰실 수 있습니다.' };
  return withLock(() => {
    const cur = rows_('members', M_COLS).find(x => x.rid === m.rid);
    if (!cur) return { ok: false, error: '다시 가입해 주세요.' };
    const token = grant_(cur); put_('members', M_COLS, cur);
    return { ok: true, token: token };
  });
}
function yes_(v) { return v === true || v === 'TRUE' || v === 'true'; }

function who_(p) {
  const h = hex_(String(p.token || ''));
  const m = p.token && rows_('members', M_COLS).find(x => json_(x.tokens, []).some(t => t[0] === h && t[1] > Date.now()));
  const r = m && yes_(m.ok) && roster_().find(x => x.id === m.rid);
  if (!r) { const e = new Error('다시 로그인해 주세요.'); e.auth = true; throw e; }
  return { m: m, r: r };
}
function auth_(p, fn) { try { return fn(who_(p)); } catch (e) { if (e.auth) return { ok: false, auth: true, error: e.message }; throw e; } }

const MY = { student: ['email', 'job', 'cert'], alumni: ['email', 'work', 'org', 'role', 'cert'] };

function feed_(p) {
  return auth_(p, w => {
    const r = w.r, acts = rows_('acts', A_COLS), likes = {}, tries = {}, mine = {};
    acts.forEach(a => { if (a.type === 'like') likes[a.post] = (likes[a.post] || 0) + 1; if (a.rid === r.id) (mine[a.post] = mine[a.post] || []).push(a.type); });
    const me = { name: r.data.name, section: r.section, grade: r.data.grade || '', grad: r.data.grad || '', phone: tel_(r.data.phone), kosaf: r.section === 'student' ? (r.data.kosaf || '미확인') : '' };
    MY[r.section].forEach(k => { me[k] = r.data[k] || ''; });
    const posts = posts_().filter(x => x.kind === 'ask' ? x.data.rid === r.id : inAud_(x.aud, r))
      .map(x => { const d = Object.assign({}, x.data); delete d.rid; delete d.name; return { id: x.id, kind: x.kind, created: x.created, data: d }; });
    return { ok: true, me: me, posts: posts, likes: likes, mine: mine };
  });
}

function act_(p) {
  return auth_(p, w => withLock(() => {
    if (['ack', 'like'].indexOf(p.type) < 0) return { ok: false, error: '잘못된 요청' };
    const post = posts_().find(x => x.id === p.post);
    if (!post || post.kind === 'ask' || !inAud_(post.aud, w.r)) return { ok: false, error: '없는 글입니다.' };
    const all = rows_('acts', A_COLS), hit = all.find(a => a.post === p.post && a.rid === w.r.id && a.type === p.type);
    if (p.on && !hit) put_('acts', A_COLS, { post: p.post, rid: w.r.id, type: p.type, at: Date.now() });
    if (!p.on && hit) tab_('acts', A_COLS).deleteRow(hit._r);
    const n = all.filter(a => a.post === p.post && a.type === p.type).length + (p.on && !hit ? 1 : 0) - (!p.on && hit ? 1 : 0);
    return { ok: true, n: n };
  }));
}

function ask_(p) {
  return auth_(p, w => {
    const q = String(p.q || '').trim();
    if (!q || q.length > 1000) return { ok: false, error: '질문은 1,000자 안으로 적어 주세요.' };
    const add = gate_('ask' + w.r.id, 10); add();
    return withLock(() => {
      const o = { id: Utilities.getUuid(), kind: 'ask', aud: 'none', created: Date.now(), updated: Date.now(), by: 'member', data: JSON.stringify({ q: q, a: '', rid: w.r.id, name: w.r.data.name }) };
      put_('posts', P_COLS, o);
      return { ok: true, post: { id: o.id, kind: 'ask', created: o.created, data: { q: q, a: '' } } };
    });
  });
}

// 상담 접수: 학생관리의 상담 탭(관리자만 열람)에 '신청'으로 들어간다
function counsel_(p) {
  return auth_(p, w => {
    const cut = (k, n) => String(p[k] || '').trim().slice(0, n), topic = cut('topic', 30);
    if (!topic) return { ok: false, error: '상담할 내용을 하나 골라 주세요.' };
    const add = gate_('cs' + w.r.id, 5); add();
    const d = w.r.data, year = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd').slice(0, 4));
    return withLock(() => saveRec({ id: Utilities.getUuid(), section: 'counsel', via: 'form', seen: false, from: w.r.id,
      data: { year: year, sid: d.sid || '', name: d.name, grade: d.grade || '', phone: tel_(d.phone), topic: topic, when: cut('when', 30), want: cut('want', 1000), status: '신청' } }));
  });
}

function profile_(p) {
  return auth_(p, w => withLock(() => {
    const r = readAll().find(x => x.id === w.r.id), d = p.data || {};
    MY[r.section].forEach(k => { if (d[k] !== undefined) r.data[k] = String(d[k]).trim().slice(0, 200); });
    return saveRec(r);
  }));
}

function logout_(p) {
  return auth_(p, w => withLock(() => {
    const m = rows_('members', M_COLS).find(x => x.rid === w.r.id), h = hex_(String(p.token));
    m.tokens = JSON.stringify(json_(m.tokens, []).filter(t => t[0] !== h)); put_('members', M_COLS, m);
    return { ok: true };
  }));
}

// 관리자·조교 요청. 해당 없으면 null
const FIELDS = {
  news: { title: 100, body: 3000, cat: 20, due: 10, link: 500, linkText: 30 },
  event: { title: 100, date: 10, time: 20, place: 100, memo: 500 },
  film: { title: 100, date: 10, url: 500, cover: 20, desc: 500, len: 20 },
  faq: { title: 200, body: 2000, cat: 20 },
};
function campusAdmin(p, role) {
  if (p.action === 'plist') {
    const ros = roster_();
    return { ok: true, role: role, posts: posts_(), acts: rows_('acts', A_COLS).map(a => [a.post, a.rid, a.type, Number(a.at)]),
      members: rows_('members', M_COLS).map(m => ({ rid: m.rid, ok: yes_(m.ok), last: Number(m.last), created: Number(m.created) })),
      roster: ros.map(r => ({ id: r.id, name: r.data.name, section: r.section, grade: String(r.data.grade || ''), phone: tel_(r.data.phone), birth: !!ymd_(r.data.birth), via: r.via })) };
  }
  if (p.action === 'psave') return withLock(() => psave_(p.post || {}, role));
  if (p.action === 'panswer') return withLock(() => {
    const x = rows_('posts', P_COLS).find(o => o.id === p.id && o.kind === 'ask');
    if (!x) return { ok: false, error: '없는 질문입니다.' };
    const d = json_(x.data, {}); d.a = String(p.a || '').trim().slice(0, 2000); d.at = Date.now();
    x.data = JSON.stringify(d); x.updated = Date.now(); put_('posts', P_COLS, x);
    return { ok: true };
  });
  if (p.action === 'pmember') return withLock(() => {
    const m = rows_('members', M_COLS).find(x => x.rid === p.rid);
    if (!m) return { ok: false, error: '가입 기록이 없습니다.' };
    if (p.op === 'approve') { m.ok = true; put_('members', M_COLS, m); }
    else if (p.op === 'reset') tab_('members', M_COLS).deleteRow(m._r);
    else return { ok: false, error: '알 수 없는 요청' };
    return { ok: true };
  });
  if (p.action === 'pdel') {
    if (role !== 'admin') return { ok: false, error: '삭제는 관리자만 할 수 있습니다.' };
    return withLock(() => {
      const x = rows_('posts', P_COLS).find(o => o.id === p.id);
      if (x) tab_('posts', P_COLS).deleteRow(x._r);
      rows_('acts', A_COLS).filter(a => a.post === p.id).map(a => a._r).sort((a, b) => b - a).forEach(n => tab_('acts', A_COLS).deleteRow(n));
      return { ok: true };
    });
  }
  return null;
}
function psave_(o, role) {
  const f = FIELDS[o.kind];
  if (!f || AUDS.indexOf(o.aud) < 0) return { ok: false, error: '잘못된 글' };
  const d = {}; Object.keys(f).forEach(k => { d[k] = String((o.data || {})[k] || '').trim().slice(0, f[k]); });
  if (!d.title) return { ok: false, error: '제목을 적어 주세요.' };
  if (o.kind === 'event' && !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return { ok: false, error: '날짜를 정해 주세요.' };
  if ((d.link && !/^https:\/\//.test(d.link)) || (d.url && !/^https:\/\//.test(d.url))) return { ok: false, error: '주소는 https:// 로 시작해야 합니다.' };
  if (o.kind === 'film' && !d.url) return { ok: false, error: '영상 주소를 넣어 주세요.' };
  const old = o.id && rows_('posts', P_COLS).find(x => x.id === o.id);
  if (o.id && !old) return { ok: false, error: '이미 지워진 글입니다.' };
  put_('posts', P_COLS, { _r: old ? old._r : 0, id: old ? old.id : Utilities.getUuid(), kind: o.kind, aud: o.aud, created: old ? old.created : Date.now(), updated: Date.now(), by: role, data: JSON.stringify(d) });
  return { ok: true };
}

'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const app = $('#app'), sheetEl = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = s => esc(s).replace(/https:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/0\d{1,2}-\d{3,4}-\d{4}|1\d{3}-\d{4}/g, t => `<a href="tel:${t.replace(/-/g, '')}">${t}</a>`);
const ICON = { home: 'M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19ZM9.500 20.500v-6h5v6', cal: 'M5.500 5.500h13A1.500 1.500 0 0 1 20 7v11.500a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500V7a1.500 1.500 0 0 1 1.500-1.500ZM4 10h16M8.500 3.500v4M15.500 3.500v4', film: 'M5 5.500h14A1.500 1.500 0 0 1 20.500 7v10a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 17V7A1.500 1.500 0 0 1 5 5.500ZM10.300 9.200v5.600l4.700-2.800Z', find: 'M10.800 4.500a6.300 6.300 0 1 1 0 12.600 6.300 6.300 0 0 1 0-12.600ZM15.400 15.400l4.600 4.600', x: 'M6.500 6.500l11 11M17.500 6.500l-11 11', play: 'M9 6.500l8.500 5.500L9 17.500Z', heart: 'M12 19.500S4.500 14.800 4.500 9.300A4 4 0 0 1 12 7.300a4 4 0 0 1 7.500 2C19.500 14.800 12 19.500 12 19.500Z', check: 'M5.500 12.500l4.300 4.300 8.700-9.300', down: 'M7 10l5 5 5-5', left: 'M14 7l-5 5 5 5', right: 'M10 7l5 5-5 5', tel: 'M7.500 4.500l2.300 4-1.800 1.800a12 12 0 0 0 5.700 5.700l1.800-1.800 4 2.300-.700 2.500a1.500 1.500 0 0 1-1.500 1A14.500 14.500 0 0 1 4 6.700a1.500 1.500 0 0 1 1-1.500Z', user: 'M12 4.500a3.800 3.800 0 1 1 0 7.600 3.800 3.800 0 0 1 0-7.600ZM4.800 20c.8-3.800 3.600-5.600 7.200-5.600s6.400 1.800 7.200 5.600', news: 'M5 5.500h14v13H5ZM8.500 9.500h7M8.500 12.500h7M8.500 15.500h4', ask: 'M5 5.500h14v10.500h-7l-4.500 3.500V16H5Z', out: 'M13 5H6v14h7M10.500 12H20M16.500 8.500L20 12l-3.500 3.500' };
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const DEMO = new URLSearchParams(location.search).has('demo');
const mem = { get: k => { try { return localStorage.getItem('campus.' + k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('campus.' + k) : localStorage.setItem('campus.' + k, v); } catch {} } };
const S = { tab: 'home', me: null, posts: [], likes: {}, mine: {}, token: DEMO ? null : mem.get('token'), pw: null, role: null, d: null, dtab: 'news', q: '', mon: null, sel: null, view: false };

/* ---------- 공통 ---------- */
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2400); };
const W = '일월화수목금토';
const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, today = () => iso(new Date());
const D = s => new Date(s + 'T00:00:00');
const md = s => { const d = D(s); return `${d.getMonth() + 1}월 ${d.getDate()}일`; }, mdw = s => `${md(s)} ${W[D(s).getDay()]}요일`;
const left = s => { const n = Math.round((D(s) - D(today())) / 864e5); return n < 0 ? '마감' : n === 0 ? '오늘까지' : n === 1 ? '내일까지' : n <= 7 ? `${n}일 남음` : `${md(s)}까지`; };
async function copy(t, m = '복사했습니다') { try { await navigator.clipboard.writeText(t); } catch { const e = document.createElement('textarea'); e.value = t; document.body.append(e); e.select(); document.execCommand('copy'); e.remove(); } toast(m); }
// 서버(Apps Script) 새 버전을 배포한 뒤 true로 바꿉니다. 그 전에는 서버를 부르지 않습니다.
const SERVER_READY = false;
let gas;
async function call(action, p = {}) {
  if (DEMO) { gas = gas || await loadDemo(); await new Promise(r => setTimeout(r, 120)); return gas.call({ action, ...p }); }
  if (!SERVER_READY) throw new Error('아직 준비 중입니다. 곧 열겠습니다.');
  let r; try { r = await fetch(SA.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...p }) }); } catch { throw new Error('인터넷 연결을 확인해 주세요.'); }
  if (!r.ok) throw new Error('잠시 뒤 다시 해 주세요.');
  return r.json();
}
async function api(action, p = {}) {
  const r = await call(action, { ...(S.pw ? { pw: S.pw } : { token: S.token }), ...p });
  if (r.auth) { signOut(); throw new Error(r.error); }
  if (!r.ok) throw Object.assign(new Error(r.error || '처리하지 못했습니다.'), r);
  return r;
}
function loadDemo() { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'demo.js?v=1'; s.onload = () => window.startDemo().then(ok, no); s.onerror = no; document.head.append(s); }); }

let back;
function sheet(html, name) {
  if (!sheetEl.innerHTML) back = document.activeElement;
  sheetEl.innerHTML = `<div class="dim"><div class="sh" role="dialog" aria-modal="true" aria-label="${esc(name || '')}"><div class="x"><button data-a="close" aria-label="닫기">${ic('x')}</button></div>${html}</div></div>`;
  document.body.classList.add('locked');
  const f = $('.sh input:not([type=date]),.sh textarea') && matchMedia('(min-width:900px)').matches ? $('.sh input,.sh textarea') : $('.sh [data-a=close]'); f && f.focus({ preventScroll: true });
}
function shut() { sheetEl.innerHTML = ''; document.body.classList.remove('locked'); back && back.focus && back.focus({ preventScroll: true }); }
const busy = async (b, fn) => { const e = $('.sh .err'); if (e) e.textContent = ''; b.disabled = true; try { await fn(); } catch (x) { if (e && e.isConnected) e.textContent = x.message; else toast(x.message); } b.disabled = false; };
const val = k => ($('#f_' + k) || {}).value?.trim() ?? '';

/* ---------- 영상 ---------- */
const yt = u => (String(u).match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/) || [])[1];
const gd = u => (String(u).match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{20,})/) || [])[1];
const cover = d => `<span class="cv">${d.cover === 'sea' ? Scene.sea() : d.cover === 'party' ? Scene.party() : yt(d.url) ? `<img alt="" src="https://i.ytimg.com/vi/${yt(d.url)}/hqdefault.jpg">` : Scene.party()}</span>`;
const filmCard = p => `<button class="film" data-a="film" data-id="${p.id}">${cover(p.data)}<span class="tx"><div><h3>${esc(p.data.title)}</h3><p>${[p.data.date && `${D(p.data.date).getFullYear()}년 ${D(p.data.date).getMonth() + 1}월`, p.data.len && esc(p.data.len), `좋아요 ${S.likes[p.id] || 0}`].filter(Boolean).join(' · ')}</p></div><span class="pl">${ic('play')}</span></span></button>`;
function filmSheet(p) {
  const d = p.data, src = yt(d.url) ? `https://www.youtube-nocookie.com/embed/${yt(d.url)}?rel=0&playsinline=1` : gd(d.url) ? `https://drive.google.com/file/d/${gd(d.url)}/preview` : '';
  sheet(`<div class="vid">${DEMO && !src.includes('youtube') ? cover(d).replace('class="cv"', 'class="cv" style="position:absolute;inset:0"') : src ? `<iframe src="${src}" title="${esc(d.title)}" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : ''}</div>
    <h2 style="margin-top:20px">${esc(d.title)}</h2><p class="sub">${d.date ? mdw(d.date) : ''}</p>${d.desc ? `<p class="pre">${link(d.desc)}</p>` : ''}
    <div style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap"><button class="pill soft heart ${has(p, 'like') ? 'on' : ''}" data-a="like" data-id="${p.id}" aria-pressed="${has(p, 'like')}">${ic('heart')}<span>좋아요 ${S.likes[p.id] || 0}</span></button>${src ? '' : `<a class="pill" href="${esc(d.url)}" target="_blank" rel="noopener">영상 열기</a>`}</div>`, d.title);
}
const has = (p, t) => (S.mine[p.id] || []).includes(t);
const of = k => S.posts.filter(p => p.kind === k).sort((a, b) => b.created - a.created);

/* ---------- 둘러보기 ---------- */
async function guest() {
  document.title = '시니어운동처방학과';
  const form = new URL('../form.html?s=applicant', location.href).href;
  app.innerHTML = `<header class="gnav glass"><span>시니어운동처방학과</span><button class="pill s" data-a="login">로그인</button></header>
  <main><section class="story"><div class="stage">${Scene.html()}
    <div class="say d"><h1>낮에는<br>일하고</h1><p>광주보건대학교 시니어운동처방학과</p></div>
    <div class="say n"><h1>저녁에는<br>대학생</h1><p>일을 그만두지 않고 다니는 2년</p><a class="pill white" href="${form}">입학 상담 남기기</a></div>
    <div class="clock" aria-hidden="true">오후 12:00</div></div></section>
  <div class="wrap"><p class="lead"><span>수업은 저녁에 합니다.</span> <span>같은 반 대부분이 직장인입니다.</span> <span>늦게 시작했다는 말은 여기서 하지 않습니다.</span></p>
    <div class="tiles">
      <div class="tile w"><div class="num">25<small>%</small></div><div><h3>졸업까지 등록금 장학</h3><p>만학도·성인재직자 특별전형으로 입학하신 분이 받습니다.</p></div></div>
      <div class="tile night" id="nt">${Scene.html()}<h3>해가 지면<br>강의실 불이 켜집니다</h3></div>
      <div class="tile hf"><h3>사회복지사 자격 과정</h3><p>원하는 분은 학과 공부와 함께 따로 신청해서 준비합니다.</p></div>
      <div class="tile hf blue"><h3>졸업하고도 이어집니다</h3><p>시니어헬스케어리더스를 통해 어르신을 만나는 강사 활동으로 이어집니다.</p></div>
    </div><div id="pub"></div>
    <section class="join"><h2>먼저 물어보셔도 됩니다</h2><p>이름과 연락처를 남기시면 학과에서 연락드립니다.</p><a class="pill" href="${form}">입학 상담 남기기</a><p style="margin:20px 0 0">전화 <a href="tel:${DEPT_TEL.replace(/-/g, '')}">${DEPT_TEL}</a></p></section></div></main>
  <footer>광주보건대학교 시니어운동처방학과, <a href="tel:${DEPT_TEL.replace(/-/g, '')}">${DEPT_TEL}</a><br>소식, 영상, 질문은 학과 명단에 있는 재학생과 졸업생만 볼 수 있습니다.</footer>`;
  const st = $('.stage'), day = $('.say.d'), ngt = $('.say.n'), ck = $('.clock'), still = matchMedia('(prefers-reduced-motion:reduce)');
  Scene.set($('#nt'), 21);
  let tick = 0;
  const draw = () => { tick = 0; const s = $('.story'); if (!s) return removeEventListener('scroll', req);
    const t = still.matches ? 1 : Math.max(0, Math.min(1, scrollY / (s.offsetHeight - innerHeight || 1))), h = 12.5 + Math.min(1, t * 1.12) * 8;
    Scene.set(st, h); const a = Math.max(0, 1 - t * 3), b = Math.max(0, Math.min(1, (t - .5) * 3.4));
    day.style.opacity = a; day.style.transform = `translateY(${-t * 90}px)`; ngt.style.opacity = b; ngt.style.transform = `translateY(${(1 - b) * 44}px)`; ngt.style.visibility = b < .05 ? 'hidden' : '';
    const m = Math.floor(h * 4) * 15, H = Math.floor(m / 60); ck.textContent = `오후 ${H > 12 ? H - 12 : H}:${pad(m % 60)}`; };
  const req = () => { tick = tick || requestAnimationFrame(draw); };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); draw();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('on')), { rootMargin: '0px 0px -22% 0px' }); $$('.lead span').forEach(x => io.observe(x));
  try { const r = await call('pub'), n = (r.posts || []); if (n.length && $('#pub')) { S.posts = n; const nw = n.filter(p => p.kind === 'news' || p.kind === 'event'), fl = n.filter(p => p.kind === 'film');
    $('#pub').innerHTML = (nw.length ? `<h2 class="h" style="margin-top:70px">학과 소식</h2><div class="card rows">${nw.map(p => `<button class="row" data-a="open" data-id="${p.id}"><span class="t"><b>${esc(p.data.title)}</b></span><span class="e">${p.data.date || p.data.due ? md(p.data.date || p.data.due) : ''}</span></button>`).join('')}</div>` : '') + (fl.length ? `<h2 class="h" style="margin-top:50px">학과 영상</h2><div class="films">${fl.map(filmCard).join('')}</div>` : ''); } } catch {}
}
function loginSheet(mode = 'in', msg = '') {
  const m = mode === 'in' || mode === 'up';
  sheet(`<h2>${mode === 'up' ? '처음 오셨군요' : '로그인'}</h2><div class="seg"><button class="${m ? 'on' : ''}" data-a="lm" data-m="in">재학생·졸업생</button><button class="${m ? '' : 'on'}" data-a="lm" data-m="st">조교·교수님</button></div>
  <form data-f="${mode}">${mode === 'st' ? `<label class="fld"><span>학생관리 비밀번호</span><input id="f_pw" type="password" autocomplete="current-password"></label>` : `
    ${mode === 'up' ? `<p class="sub" style="margin-top:14px">학과 명단에 있는 분인지 확인한 뒤 비밀번호를 정합니다.</p><label class="fld"><span>이름</span><input id="f_name" autocomplete="name"></label>` : ''}
    <label class="fld"><span>휴대폰 번호</span><input id="f_phone" type="tel" inputmode="numeric" autocomplete="username" placeholder="010-0000-0000"></label>
    ${mode === 'up' ? `<label class="fld"><span>생년월일</span><input id="f_birth" inputmode="numeric" placeholder="예: 19700305" maxlength="10"></label>` : ''}
    <label class="fld"><span>${mode === 'up' ? '새 비밀번호 (8자 이상)' : '비밀번호'}</span><input id="f_pass" type="password" autocomplete="${mode === 'up' ? 'new' : 'current'}-password"></label>`}
    <p class="err" role="alert">${esc(msg)}</p><button class="pill wide">${mode === 'up' ? '시작하기' : '로그인'}</button></form>
  ${mode === 'in' ? `<button class="pill soft wide" style="margin-top:10px" data-a="lm" data-m="up">처음이에요</button><p class="sub sm" style="margin-top:16px;text-align:center">비밀번호를 잊으셨으면 학과로 전화해 주세요.<br><a href="tel:${DEPT_TEL.replace(/-/g, '')}">${DEPT_TEL}</a></p>` : mode === 'up' ? `<button class="pill soft wide" style="margin-top:10px" data-a="lm" data-m="in">이미 쓰고 있어요</button>` : ''}`, '로그인');
}
function signOut() { S.token = S.pw = S.me = S.d = S.role = null; S.view = false; S.posts = []; S.likes = {}; S.mine = {}; mem.set('token'); mem.set('feed'); shut(); scrollTo(0, 0); guest(); }

/* ---------- 회원 화면 ---------- */
function take(r) { Object.assign(S, { me: r.me, posts: r.posts, likes: r.likes, mine: r.mine }); }
async function enter() {
  const c = !DEMO && mem.get('feed'); if (c) try { take(JSON.parse(c)); draw(); } catch {}
  const r = await api('mfeed'); take(r); if (!DEMO) mem.set('feed', JSON.stringify({ me: r.me, posts: r.posts, likes: r.likes, mine: r.mine }));
  if (!sheetEl.innerHTML || !c) draw();
}
const todo = () => of('news').filter(p => !has(p, 'ack') && (!p.data.due || p.data.due >= today())).sort((a, b) => (a.data.due || '9') < (b.data.due || '9') ? -1 : 1);
const dates = () => [...of('event').map(p => ({ p, date: p.data.date, sub: [p.data.time, p.data.place].filter(Boolean).join(', ') })), ...of('news').filter(p => p.data.due).map(p => ({ p, date: p.data.due, sub: '마감', due: true }))].sort((a, b) => a.date < b.date ? -1 : 1);
const dayRow = x => `<button class="row" data-a="open" data-id="${x.p.id}"><span class="day"><b>${D(x.date).getDate()}</b><span>${W[D(x.date).getDay()]}요일</span></span><span class="t"><b>${esc(x.p.data.title)}</b><span class="sub sm">${esc(x.sub)}</span></span></button>`;
const hdr = t => `<div class="top"><h1>${t}</h1>${ava()}</div>`;
const ava = () => `<button class="ava" data-a="me" aria-label="내 정보">${esc((S.me.name || '').slice(-2))}</button>`;
function draw() {
  document.title = '우리 학과'; const n = todo().length;
  const V = { home, cal: calV, film: filmV, find: findV }[S.tab]();
  app.innerHTML = V + `<nav class="dock glass" aria-label="주 메뉴">${[['home', '홈'], ['cal', '일정'], ['film', '영상'], ['find', '찾기']].map(([k, t]) => `<button data-a="tab" data-k="${k}" class="${S.tab === k ? 'on' : ''}" ${S.tab === k ? 'aria-current="page"' : ''}>${ic(k)}${t}${k === 'home' && n ? `<i aria-label="확인할 소식 ${n}개">${n}</i>` : ''}</button>`).join('')}</nav>${S.view ? '<button class="pill s" data-a="unview" style="position:fixed;z-index:41;right:14px;top:14px">관리로 돌아가기</button>' : ''}`;
  if (S.tab === 'home') Scene.set($('.hero'), sceneHour(), 340);
}
const sceneHour = () => { const h = new URLSearchParams(location.search).get('h'); return h ? +h : Scene.now(); };
function home() {
  const t = todo(), d = dates().filter(x => x.date >= today() && !(x.due && t.includes(x.p))).slice(0, 3), f = of('film')[0], old = of('news').filter(p => !t.includes(p)).slice(0, 4), h = sceneHour();
  const hi = h < 5 || h >= 22 ? '늦은 시간까지 고생하셨습니다' : h < 11 ? '좋은 아침입니다' : h < 17 ? '반갑습니다' : '오늘도 고생하셨습니다';
  return `<header class="hero">${Scene.html()}<div class="in"><div class="bar"><span>시니어운동처방학과</span>${ava()}</div><h1>${esc(S.me.name)} 님,<br>${t.length ? `확인할 소식 ${t.length}개` : '모두 확인하셨습니다'}</h1><p style="margin-top:10px;font-weight:500">${hi}</p></div></header>
  <main class="page lift"><div class="cols"><div id="todo">${t.map(p => newsCard(p)).join('<div style="height:14px"></div>') || `<div class="card empty"><b>새 소식이 없습니다</b>학과에서 소식을 올리면 여기에 나타납니다.</div>`}</div>
  <div>${d.length ? `<h2 class="h">다가오는 일정<button data-a="tab" data-k="cal">모두 보기</button></h2><div class="card rows">${d.map(dayRow).join('')}</div>` : ''}${f ? `<h2 class="h">새 영상</h2>${filmCard(f)}` : ''}${old.length ? `<h2 class="h">지난 소식</h2><div class="card rows">${old.map(p => `<button class="row" data-a="open" data-id="${p.id}"><span class="t"><b>${esc(p.data.title)}</b></span><span class="e">${has(p, 'ack') ? '확인함' : '마감'}</span></button>`).join('')}</div>` : ''}</div></div></main>`;
}
const newsCard = p => `<article class="card news" data-n="${p.id}"><div class="m"><span>${esc(p.data.cat || '소식')}</span>${p.data.due ? `<b>${left(p.data.due)}</b>` : `<span>${md(iso(new Date(p.created)))}</span>`}</div><h3>${esc(p.data.title)}</h3><p class="b">${esc(p.data.body)}</p><div class="act"><button class="pill soft" data-a="open" data-id="${p.id}">자세히</button><button class="pill" data-a="ack" data-id="${p.id}">확인했습니다</button></div></article>`;
function openSheet(p) {
  const d = p.data;
  if (p.kind === 'film') return filmSheet(p);
  if (p.kind === 'event') return sheet(`<p class="sub">${mdw(d.date)}${d.time ? ', ' + esc(d.time) : ''}</p><h2>${esc(d.title)}</h2>${d.place ? `<p class="pre">${esc(d.place)}</p>` : ''}${d.memo ? `<p class="pre">${link(d.memo)}</p>` : ''}<button class="pill wide" style="margin-top:24px" data-a="ics" data-id="${p.id}">휴대폰 달력에 넣기</button>`, d.title);
  sheet(`<p class="sub">${esc(d.cat || '소식')}${d.due ? `, ${mdw(d.due)}까지` : ''}</p><h2>${esc(d.title)}</h2><p class="pre">${link(d.body)}</p>${d.link ? `<a class="pill soft wide" style="margin-top:22px" href="${esc(d.link)}" target="_blank" rel="noopener">${esc(d.linkText || '바로 가기')}</a>` : ''}${S.me ? (has(p, 'ack') ? `<button class="pill ok wide" style="margin-top:10px" disabled>${ic('check')}확인하셨습니다</button>` : `<button class="pill wide" style="margin-top:10px" data-a="ack" data-id="${p.id}">확인했습니다</button>`) : ''}${d.due ? `<button class="pill soft wide" style="margin-top:10px" data-a="ics" data-id="${p.id}">마감일을 달력에 넣기</button>` : ''}`, d.title);
}
function calV() {
  const all = dates(), m = S.mon || (S.mon = today().slice(0, 7)), [y, mo] = m.split('-').map(Number), first = new Date(y, mo - 1, 1).getDay(), n = new Date(y, mo, 0).getDate();
  const list = S.sel ? all.filter(x => x.date === S.sel) : all.filter(x => x.date >= (m === today().slice(0, 7) ? today() : m + '-01'));
  const by = {}; list.forEach(x => (by[x.date.slice(0, 7)] = by[x.date.slice(0, 7)] || []).push(x));
  return `<main class="page">${hdr('일정')}<div class="cols"><div class="card cal"><div class="hd"><button data-a="mon" data-n="-1" aria-label="지난달">${ic('left')}</button><b>${y}년 ${mo}월</b><button data-a="mon" data-n="1" aria-label="다음 달">${ic('right')}</button></div><div class="g7">${[...W].map(w => `<span>${w}</span>`).join('')}${'<i></i>'.repeat(first)}${Array.from({ length: n }, (_, i) => { const k = `${m}-${pad(i + 1)}`, c = all.filter(x => x.date === k).length; return `<button data-a="day" data-k="${k}" class="${k === today() ? 'now' : ''} ${S.sel === k ? 'on' : ''}" aria-label="${md(k)}${c ? `, 일정 ${c}개` : ''}">${i + 1}${c ? '<em></em>' : ''}</button>`; }).join('')}</div></div>
  <div>${S.sel ? `<h2 class="h">${mdw(S.sel)}<button data-a="day" data-k="${S.sel}">모두 보기</button></h2>` : ''}${Object.keys(by).map(k => `${S.sel ? '' : `<h2 class="h">${+k.slice(5)}월</h2>`}<div class="card rows">${by[k].map(dayRow).join('')}</div>`).join('') || `<div class="card empty"><b>일정이 없습니다</b>${S.sel ? '다른 날을 눌러 보세요.' : '학과 일정이 올라오면 여기에 나타납니다.'}</div>`}</div></div></main>`;
}
const filmV = () => `<main class="page">${hdr('영상')}${of('film').length ? `<div class="films">${of('film').sort((a, b) => (b.data.date || '') < (a.data.date || '') ? -1 : 1).map(filmCard).join('')}</div>` : `<div class="card empty"><b>아직 영상이 없습니다</b>졸업여행, 송년의 밤 같은 학과 영상이 올라옵니다.</div>`}</main>`;
function findV() { return `<main class="page">${hdr('찾기')}<div class="find">${ic('find')}<input id="q" type="search" placeholder="장학금, 증명서, 부서 이름" aria-label="찾기" value="${esc(S.q)}" autocomplete="off"></div><div id="res">${results()}</div></main>`; }
const flat = s => String(s).replace(/\s/g, '').toLowerCase();
const faqs = () => [...of('faq').map(p => [p.data.cat, p.data.title, p.data.body]), ...window.FAQ];
const faqRow = f => `<details><summary>${esc(f[1])}${ic('down')}</summary><p class="pre">${link(f[2])}</p></details>`;
const telOf = k => /^\d{3}$/.test(k) ? '062-958-7' + k : k.replace(/[()]/g, m => m === ')' ? '-' : '');
function results() {
  const q = flat(S.q), ph = r => { const t = telOf(r[4]); return `<div class="row"><span class="t"><b>${esc(r[3] || r[2])}</b><span class="sub sm">${esc([r[1], r[3] && r[2]].filter(Boolean).join(', '))}<br>${esc(t)}${r[0] === '팩스' ? ' (팩스)' : ''}</span></span>${r[0] === '팩스' ? '' : `<a class="call" href="tel:${t.replace(/\D/g, '')}" aria-label="${esc((r[3] || r[2]) + '에게 전화')}">${ic('tel')}</a>`}</div>`; };
  const asks = of('ask');
  if (!q) return `<h2 class="h">자주 묻는 것</h2><div class="card rows">${faqs().slice(0, 12).map(faqRow).join('')}</div>${asks.length ? `<h2 class="h">내 질문</h2><div class="card rows">${asks.map(p => `<details><summary>${esc(p.data.q)}<span class="e sub sm" style="flex:none">${p.data.a ? '답변 있음' : '기다리는 중'}</span></summary><p class="pre">${p.data.a ? link(p.data.a) : '학과에서 확인하고 답해 드립니다.'}</p></details>`).join('')}</div>` : ''}<div style="margin-top:22px"><button class="pill wide" data-a="ask">학과에 질문하기</button><button class="pill soft wide" style="margin-top:10px" data-a="counsel">상담 신청하기</button><a class="pill soft wide" style="margin-top:10px" href="tel:${DEPT_TEL.replace(/-/g, '')}">${ic('tel')}학과에 전화하기 ${DEPT_TEL}</a></div>`;
  const a = faqs().filter(f => flat(f.join('')).includes(q)), b = [...of('news'), ...of('event'), ...of('film')].filter(p => flat(Object.values(p.data).join('')).includes(q)), c = PHONEBOOK.filter(r => flat(r.join('')).includes(q));
  return (a.length ? `<h2 class="h">답</h2><div class="card rows">${a.map(faqRow).join('')}</div>` : '') + (b.length ? `<h2 class="h">소식·일정·영상</h2><div class="card rows">${b.map(p => `<button class="row" data-a="open" data-id="${p.id}"><span class="t"><b>${esc(p.data.title)}</b></span></button>`).join('')}</div>` : '') + (c.length ? `<h2 class="h">전화번호</h2><div class="card rows">${c.slice(0, 30).map(ph).join('')}</div>${c.length > 30 ? `<p class="sub sm" style="margin:10px 4px">${c.length}건 중 30건입니다. 더 자세히 적어 보세요.</p>` : ''}` : '') + (a.length + b.length + c.length ? '' : `<div class="card empty" style="margin-top:20px"><b>찾는 내용이 없습니다</b>학과에 바로 물어보세요.</div>`) + `<div style="margin-top:22px"><button class="pill ${a.length + b.length + c.length ? 'soft' : ''} wide" data-a="ask">학과에 질문하기</button><button class="pill soft wide" style="margin-top:10px" data-a="counsel">상담 신청하기</button><a class="pill soft wide" style="margin-top:10px" href="tel:${DEPT_TEL.replace(/-/g, '')}">${ic('tel')}학과에 전화하기 ${DEPT_TEL}</a></div>`;
}
function meSheet() {
  const m = S.me, st = m.section === 'student', big = mem.get('big') === '1';
  sheet(`<h2>${esc(m.name)} 님</h2><p class="sub">${st ? `${esc(m.grade)}학년 재학` : `${esc(m.grad)}년 졸업`}, ${esc(m.phone.replace(/(\d{3})(\d+)(\d{4})/, '$1-$2-$3'))}</p>
  ${st ? `<div class="card" style="background:var(--card2);margin-top:18px;display:flex;justify-content:space-between;gap:12px"><span>국가장학금</span><b>${esc({ 미확인: '학과 확인 전', 미신청: '아직 신청 안 함', 신청: '신청함', 수혜: '받고 있음' }[m.kosaf] || m.kosaf)}</b></div>` : ''}
  <form data-f="me">${(st ? [['email', '이메일'], ['job', '직업·근무처'], ['cert', '보유 자격증']] : [['work', '현재 상태'], ['org', '근무처·진학처'], ['role', '하는 일'], ['cert', '취득 자격증'], ['email', '이메일']]).map(([k, t]) => `<label class="fld"><span>${t}</span>${k === 'work' ? `<select id="f_work">${['', ...SA.SECTIONS.alumni.fields.find(f => f.k === 'work').opts].map(o => `<option ${o === m.work ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input id="f_${k}" value="${esc(m[k])}">`}</label>`).join('')}<p class="err" role="alert"></p><button class="pill wide">저장</button></form>
  <button class="pill soft wide" style="margin-top:10px" data-a="big" aria-pressed="${big}">${big ? '글자 보통으로' : '글자 크게'}</button><button class="pill soft wide" style="margin-top:10px" data-a="out">${S.view ? '관리로 돌아가기' : '로그아웃'}</button><p class="sub sm" style="margin-top:16px;text-align:center">휴대폰 번호가 바뀌면 학과로 알려 주세요. <a href="tel:${DEPT_TEL.replace(/-/g, '')}">${DEPT_TEL}</a></p>`, '내 정보');
}
function ics(p) {
  const d = p.data, s = d.date || d.due, n = iso(new Date(D(s).getTime() + 864e5 + 36e5)), e = x => String(x || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GHU Senior//KO', 'BEGIN:VEVENT', `UID:${p.id}@ghu-senior`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${s.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${n.replace(/-/g, '')}`, `SUMMARY:${e(d.title + (d.due ? ' 마감' : ''))}`, `DESCRIPTION:${e([d.time, d.memo || d.body].filter(Boolean).join('\n'))}`, `LOCATION:${e(d.place)}`, 'BEGIN:VALARM', 'TRIGGER:-PT15H', 'ACTION:DISPLAY', 'DESCRIPTION:알림', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar;charset=utf-8' })); a.download = d.title.replace(/[\\/:*?"<>|]/g, '') + '.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}

/* ---------- 관리 화면 ---------- */
const AUD = { member: '재학생·졸업생 모두', student: '재학생', g1: '1학년', g2: '2학년', alumni: '졸업생', all: '누구나 (둘러보기 포함)' };
async function desk() { const r = await api('plist'); S.d = r; S.role = r.role; S.posts = r.posts; S.likes = {}; r.acts.forEach(a => { if (a[2] === 'like') S.likes[a[0]] = (S.likes[a[0]] || 0) + 1; }); deskDraw(); }
const target = aud => S.d.roster.filter(r => aud === 'all' || aud === 'member' || (aud === 'alumni' ? r.section === 'alumni' : r.section === 'student' && (aud === 'student' || aud === 'g' + r.grade)));
const readers = id => new Set(S.d.acts.filter(a => a[0] === id && a[2] === 'ack').map(a => a[1]));
function deskDraw() {
  document.title = '학과 관리'; const d = S.d, wait = d.members.filter(m => !m.ok), asks = of('ask'), un = asks.filter(p => !p.data.a);
  const add = { news: '새 소식', event: '새 일정', film: '새 영상', faq: '새 답' }[S.dtab], T = { news: '소식', event: '일정', film: '영상', ask: '질문', faq: '자주 묻는 답', mem: '회원' };
  const more = p => `<button class="pill soft s" data-a="edit" data-id="${p.id}">고치기</button>`;
  const none = (t, s) => `<div class="card empty"><b>${t}</b>${s}</div>`;
  const V = {
    news: () => of('news').map(p => { const t = target(p.aud), r = readers(p.id), n = t.filter(x => r.has(x.id)).length; return `<div class="row"><span class="t"><b>${esc(p.data.title)}</b><span class="sub sm">${esc([p.data.cat, AUD[p.aud], p.data.due && md(p.data.due) + '까지'].filter(Boolean).join(', '))}</span></span><span class="read sm"><b>${t.length}명 중 ${n}명 확인</b><div class="p"><div style="width:${t.length ? n * 100 / t.length : 0}%"></div></div></span><button class="pill soft s" data-a="who" data-id="${p.id}">안 본 사람</button>${more(p)}</div>`; }),
    event: () => of('event').sort((a, b) => a.data.date < b.data.date ? 1 : -1).map(p => `<div class="row"><span class="day"><b>${D(p.data.date).getDate()}</b><span>${D(p.data.date).getMonth() + 1}월</span></span><span class="t"><b>${esc(p.data.title)}</b><span class="sub sm">${esc([p.data.time, p.data.place, AUD[p.aud]].filter(Boolean).join(', '))}</span></span>${more(p)}</div>`),
    film: () => of('film').map(p => `<div class="row"><span class="t"><b>${esc(p.data.title)}</b><span class="sub sm">${AUD[p.aud]}, 좋아요 ${S.likes[p.id] || 0}</span></span><button class="pill soft s" data-a="film" data-id="${p.id}">보기</button>${more(p)}</div>`),
    ask: () => [...un, ...asks.filter(p => p.data.a)].map(p => `<div class="row"><span class="t"><b>${esc(p.data.q)}</b><span class="sub sm">${esc(p.data.name)}, ${md(iso(new Date(p.created)))}${p.data.a ? ', 답함' : ''}</span></span><button class="pill ${p.data.a ? 'soft' : ''} s" data-a="reply" data-id="${p.id}">${p.data.a ? '답 고치기' : '답하기'}</button></div>`),
    faq: () => of('faq').map(p => `<div class="row"><span class="t"><b>${esc(p.data.title)}</b></span>${more(p)}</div>`),
    mem: () => { const by = Object.fromEntries(d.members.map(m => [m.rid, m])); return [...d.roster].sort((a, b) => ((by[b.id] && !by[b.id].ok) || 0) - ((by[a.id] && !by[a.id].ok) || 0) || a.section.localeCompare(b.section) * -1 || a.grade.localeCompare(b.grade) || a.name.localeCompare(b.name)).map(r => { const m = by[r.id]; return `<div class="row"><span class="t"><b>${esc(r.name)}</b><span class="sub sm">${r.section === 'student' ? esc(r.grade) + '학년' : '졸업생'}${m && !m.ok ? `, 승인 대기${r.via === 'form' ? '(본인이 입력 링크로 낸 기록)' : '(명단에 생년월일 없음)'}` : ''}</span></span><span class="e">${!m ? '가입 전' : m.ok ? '이용 중' : ''}</span>${m && !m.ok ? `<button class="pill s" data-a="mem" data-op="approve" data-id="${r.id}">승인</button>` : ''}${m ? `<button class="pill soft s" data-a="mem" data-op="reset" data-id="${r.id}">${m.ok ? '비밀번호 초기화' : '거절'}</button>` : ''}</div>`; }); },
  }[S.dtab]();
  const E = { news: ['첫 소식을 올려 보세요', '올리면 학생 홈에 바로 나타나고, 누가 확인했는지 여기서 보입니다.'], event: ['일정이 없습니다', '학생 달력에 바로 나타납니다.'], film: ['영상이 없습니다', '유튜브에 "일부 공개"로 올린 뒤 주소를 붙여 넣으세요.'], ask: ['들어온 질문이 없습니다', '학생이 질문하면 여기에 쌓입니다.'], faq: ['따로 올린 답이 없습니다', `증명서, 장학금 등 기본 답 ${window.FAQ.length}개는 이미 학생 화면에 나옵니다.`], mem: ['명단이 비어 있습니다', '학생관리에서 재학생이나 졸업생을 먼저 넣어 주세요.'] }[S.dtab];
  app.innerHTML = `<div class="desk"><nav class="side" aria-label="관리 메뉴"><b>학과 관리</b>${[['news', 'news'], ['event', 'cal'], ['film', 'film'], ['ask', 'ask'], ['faq', 'find'], ['mem', 'user']].map(([k, i]) => `<button data-a="dtab" data-k="${k}" class="${S.dtab === k ? 'on' : ''}">${ic(i)}${T[k]}${k === 'ask' && un.length ? `<i>${un.length}</i>` : k === 'mem' && wait.length ? `<i>${wait.length}</i>` : ''}</button>`).join('')}<hr><button data-a="view">${ic('home')}학생 화면 보기</button><a href="../">${ic('right')}학생관리 열기</a><button data-a="out">${ic('out')}로그아웃</button></nav>
  <main class="main"><div class="top"><h1>${T[S.dtab]}</h1>${add ? `<button class="pill" data-a="new">${add}</button>` : S.dtab === 'mem' ? `<button class="pill" data-a="invite">가입 안내 문구 복사</button>` : ''}</div>${V.length ? `<div class="card rows">${V.join('')}</div>` : none(...E)}</main></div>`;
}
function editor(kind, p) {
  const d = p?.data || {}, L = { news: '소식', event: '일정', film: '영상', faq: '자주 묻는 답' }[kind], f = (k, t, o = {}) => `<label class="fld"><span>${t}</span>${o.area ? `<textarea id="f_${k}" placeholder="${o.ph || ''}">${esc(d[k])}</textarea>` : `<input id="f_${k}" type="${o.type || 'text'}" value="${esc(d[k])}" placeholder="${o.ph || ''}">`}</label>`;
  const aud = p?.aud || 'member';
  sheet(`<h2>${p ? L + ' 고치기' : '새 ' + (kind === 'faq' ? '답' : L)}</h2><form data-f="post" data-kind="${kind}" data-id="${p?.id || ''}">${kind === 'film' && !p ? `<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button type="button" class="pill soft s" data-a="fill" data-k="sea">후쿠오카 졸업여행</button><button type="button" class="pill soft s" data-a="fill" data-k="party">제3회 송년의 밤</button></div>` : ''}
  ${f('title', kind === 'faq' ? '질문' : '제목')}${{ news: () => f('body', '내용', { area: 1 }) + `<div class="two">${f('cat', '구분', { ph: '장학, 학사, 행사' })}${f('due', '마감일 (있으면)', { type: 'date' })}</div>` + f('link', '연결 주소 (있으면)', { ph: 'https://' }) + f('linkText', '주소 버튼 이름', { ph: '예: 신청하러 가기' }), event: () => `<div class="two">${f('date', '날짜', { type: 'date' })}${f('time', '시간', { ph: '저녁 7시' })}</div>` + f('place', '장소') + f('memo', '메모', { area: 1 }), film: () => f('url', '영상 주소', { ph: '유튜브 또는 구글 드라이브 주소' }) + `<div class="two">${f('date', '촬영한 날', { type: 'date' })}${f('len', '길이', { ph: '2분 14초' })}</div>` + f('desc', '설명', { area: 1 }) + `<label class="fld"><span>표지</span><select id="f_cover">${[['', '유튜브 화면'], ['sea', '바다 그림'], ['party', '전구 그림']].map(([v, t]) => `<option value="${v}" ${d.cover === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`, faq: () => f('body', '답', { area: 1 }) + f('cat', '구분', { ph: '장학, 증명서' }) }[kind]()}
  <label class="fld"><span>누가 볼까요</span><select id="f_aud">${Object.entries(AUD).map(([k, t]) => `<option value="${k}" ${k === aud ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${kind === 'film' ? '<p class="sub sm" style="margin:10px 4px 0">얼굴이 나오는 영상은 "누구나"로 올리기 전에 동의를 받아 주세요.</p>' : ''}
  <p class="err" role="alert"></p><button class="pill wide">${p ? '저장' : '올리기'}</button></form>${p && S.role === 'admin' ? `<button class="pill soft wide" style="margin-top:10px;color:var(--red)" data-a="del" data-id="${p.id}">지우기</button>` : ''}`, L);
}
const appUrl = () => location.origin + location.pathname;
function whoSheet(p) {
  const r = readers(p.id), no = target(p.aud).filter(x => !r.has(x.id)), joined = new Set(S.d.members.map(m => m.rid));
  sheet(`<h2>${no.length ? `${no.length}명이 아직 안 봤습니다` : '모두 확인했습니다'}</h2><p class="sub" style="margin-top:6px">${esc(p.data.title)}</p>${no.length ? `<div style="margin:12px 0">${no.map(x => `<div class="row" style="min-height:52px"><span class="t"><b>${esc(x.name)}</b></span><span class="e">${joined.has(x.id) ? '' : '가입 전'}</span></div>`).join('')}</div><button class="pill wide" data-a="nag" data-id="${p.id}">카톡 문구 복사</button><button class="pill soft wide" style="margin-top:10px" data-a="tels" data-id="${p.id}">휴대폰 번호 모두 복사</button><p class="sub sm" style="margin-top:14px;text-align:center">카톡이나 문자는 자동으로 나가지 않습니다. 복사해서 보내 주세요.</p>` : ''}`, '안 본 사람');
  S.no = no;
}
function preview() {
  S.view = true; S.tab = 'home'; S.me = { name: '홍길동', section: 'student', grade: '1', phone: '01000000000', kosaf: '미확인', email: '', job: '', cert: '' }; S.mine = {}; S.posts = S.d.posts.filter(p => ['all', 'member', 'student', 'g1'].includes(p.aud)); scrollTo(0, 0); draw();
}

/* ---------- 누르기 ---------- */
const by = id => S.posts.find(p => p.id === id) || S.d?.posts.find(p => p.id === id);
async function mark(p, type, on) {
  const m = S.mine[p.id] = S.mine[p.id] || [], undo = [...m];
  S.mine[p.id] = on ? [...new Set([...m, type])] : m.filter(x => x !== type);
  if (type === 'like') S.likes[p.id] = Math.max(0, (S.likes[p.id] || 0) + (on ? 1 : -1));
  if (S.view) return;
  try { const r = await api('mact', { post: p.id, type, on }); if (type === 'like') S.likes[p.id] = r.n; mem.set('feed'); }
  catch (e) { S.mine[p.id] = undo; if (type === 'like') S.likes[p.id] += on ? -1 : 1; toast(e.message); if (S.me) draw(); }
}
const A = {
  close: shut, login: () => loginSheet(), lm: b => loginSheet(b.dataset.m),
  tab: b => { S.tab = b.dataset.k; S.sel = null; S.mon = null; S.q = ''; scrollTo(0, 0); draw(); },
  open: b => openSheet(by(b.dataset.id)), film: b => filmSheet(by(b.dataset.id)), me: meSheet,
  ack: async b => { const p = by(b.dataset.id), c = $(`[data-n="${p.id}"]`); if (sheetEl.innerHTML) shut(); if (c) c.classList.add('gone'); const w = mark(p, 'ack', true); setTimeout(() => { if (S.me) draw(); }, 330); toast('확인했습니다'); await w; },
  like: async b => { if (!S.me && !S.view) { if (S.pw) return toast('학생 화면에서 누를 수 있습니다'); return loginSheet('in', '좋아요는 로그인한 뒤 누를 수 있습니다.'); } const p = by(b.dataset.id), on = !has(p, 'like'), w = mark(p, 'like', on), show = () => { if (!b.isConnected) return; b.classList.toggle('on', has(p, 'like')); b.setAttribute('aria-pressed', has(p, 'like')); $('span', b).textContent = `좋아요 ${S.likes[p.id] || 0}`; }; show(); await w; show(); if (S.me) { const y = scrollY; draw(); scrollTo(0, y); } },
  mon: b => { const [y, m] = S.mon.split('-').map(Number), d = new Date(y, m - 1 + +b.dataset.n, 1); S.mon = iso(d).slice(0, 7); S.sel = null; draw(); }, day: b => { S.sel = S.sel === b.dataset.k ? null : b.dataset.k; draw(); },
  ics: b => ics(by(b.dataset.id)), big: () => { const on = mem.get('big') !== '1'; mem.set('big', on ? '1' : null); size(); meSheet(); },
  ask: () => sheet(`<h2>학과에 질문하기</h2><form data-f="ask"><label class="fld"><span>궁금한 점</span><textarea id="f_q" maxlength="1000">${esc(S.q)}</textarea></label><p class="sub sm" style="margin:10px 4px 0">질문과 답은 본인과 학과만 봅니다. 주민등록번호나 계좌번호는 적지 마세요.</p><p class="err" role="alert"></p><button class="pill wide">보내기</button></form>`, '질문'),
  counsel: () => sheet(`<h2>상담 신청</h2><p class="sub" style="margin-top:6px">어떤 이야기를 나누고 싶으신가요?</p><form data-f="counsel"><div class="pick">${window.TOPICS.map(([t, s]) => `<label><input type="radio" name="topic" value="${esc(t)}"><span><b>${esc(t)}</b><span class="sub sm">${esc(s)}</span></span></label>`).join('')}</div>
    <label class="fld"><span>편한 시간</span><select id="f_when">${SA.SECTIONS.counsel.fields.find(f => f.k === 'when').opts.map(o => `<option ${o === '아무 때나' ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
    <label class="fld"><span>미리 알려 주실 내용 (없어도 됩니다)</span><textarea id="f_want" maxlength="1000"></textarea></label><p class="sub sm" style="margin:10px 4px 0">신청 내용은 교수님만 봅니다.</p><p class="err" role="alert"></p><button class="pill wide">신청하기</button></form>`, '상담 신청'),
  out: async () => { if (S.view) return A.unview(); if (S.token) call('mout', { token: S.token }).catch(() => {}); signOut(); },
  dtab: b => { S.dtab = b.dataset.k; scrollTo(0, 0); deskDraw(); }, new: () => editor(S.dtab), edit: b => { const p = by(b.dataset.id); editor(p.kind, p); }, who: b => whoSheet(by(b.dataset.id)), view: preview, unview: () => { S.view = false; S.me = null; S.posts = S.d.posts; shut(); deskDraw(); },
  fill: b => { const v = b.dataset.k === 'sea' ? { title: '후쿠오카 졸업여행', date: '2026-10-22', len: '2분 14초', cover: 'sea' } : { title: '제3회 송년의 밤', date: '2026-12-11', cover: 'party', len: '' }; for (const k in v) $('#f_' + k).value = v[k]; $('#f_url').focus(); },
  nag: b => { const p = by(b.dataset.id); copy(`[광주보건대 시니어운동처방학과]\n${p.data.title}${p.data.due ? `\n${mdw(p.data.due)}까지입니다.` : ''}\n\n아래에서 읽고 "확인했습니다"를 눌러 주세요.\n${appUrl()}`, '문구를 복사했습니다'); },
  tels: () => copy(S.no.map(x => x.phone).filter(Boolean).join(', '), `${S.no.length}명 번호를 복사했습니다`),
  invite: () => copy(`[광주보건대 시니어운동처방학과]\n학과 소식, 일정, 영상을 한곳에서 볼 수 있는 앱을 열었습니다.\n\n${appUrl()}\n\n오른쪽 위 로그인을 누르고 "처음이에요"에서 이름, 휴대폰 번호, 생년월일을 넣으시면 바로 쓰실 수 있습니다.`, '문구를 복사했습니다'),
  reply: b => { const p = by(b.dataset.id); sheet(`<p class="sub">${esc(p.data.name)}</p><h2 style="font-size:1.5rem">${esc(p.data.q)}</h2><form data-f="reply" data-id="${p.id}"><label class="fld"><span>답</span><textarea id="f_a">${esc(p.data.a)}</textarea></label><label style="display:flex;gap:12px;align-items:center;min-height:48px;margin-top:8px"><input type="checkbox" id="f_pub" style="width:24px;height:24px"> 이름 없이 "자주 묻는 것"에도 싣기</label><p class="err" role="alert"></p><button class="pill wide">답 보내기</button></form>`, '답하기'); },
  mem: async b => { const op = b.dataset.op; if (op === 'reset' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = '한 번 더 누르기'; b.style.color = 'var(--red)'; return; } await busy(b, async () => { await api('pmember', { rid: b.dataset.id, op }); toast(op === 'approve' ? '승인했습니다' : '처리했습니다. 처음부터 다시 가입하면 됩니다.'); await desk(); }); },
  del: async b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 지워집니다'; return; } await busy(b, async () => { await api('pdel', { id: b.dataset.id }); shut(); await desk(); toast('지웠습니다'); }); },
};
document.addEventListener('click', e => { if (e.target.classList.contains('dim')) return shut(); const b = e.target.closest('[data-a]'); if (b) Promise.resolve(A[b.dataset.a](b)).catch(x => toast(x.message)); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetEl.innerHTML) shut(); if (e.key === 'Tab' && sheetEl.innerHTML) { const f = $$('button:not(:disabled),a,input,textarea,select', sheetEl); if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } } });
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; $('#res').innerHTML = results(); } });
const F = {
  in: async () => { const r = await call('mlogin', { phone: val('phone'), pass: $('#f_pass').value }); if (!r.ok) throw new Error(r.error); await joined(r.token); },
  up: async () => { const r = await call('msignup', { name: val('name'), phone: val('phone'), birth: val('birth'), pass: $('#f_pass').value }); if (!r.ok) throw new Error(r.error); if (r.wait) return sheet('<h2>거의 끝났습니다</h2><p class="pre">학과에서 본인이 맞는지 확인하고 승인합니다.\n승인된 뒤 정하신 비밀번호로 로그인하시면 됩니다.</p><button class="pill wide" style="margin-top:22px" data-a="close">알겠습니다</button>', '가입 접수'); await joined(r.token); },
  st: async () => { const pw = $('#f_pw').value, r = await call('login', { pw }); if (!r.ok) throw new Error(r.error); S.pw = pw; S.token = null; mem.set('token'); mem.set('feed'); await desk(); shut(); scrollTo(0, 0); },
  me: async () => { const d = {}; $$('.sh form input,.sh form select').forEach(x => { d[x.id.slice(2)] = x.value.trim(); }); if (!S.view) await api('mprofile', { data: d }); Object.assign(S.me, d); shut(); toast('저장했습니다'); },
  ask: async () => { if (!val('q')) throw new Error('궁금한 점을 적어 주세요.'); if (S.view) { shut(); return toast('미리 보기에서는 보내지지 않습니다'); } const r = await api('mask', { q: val('q') }); S.posts.push(r.post); S.q = ''; S.tab = 'find'; shut(); draw(); toast('질문을 보냈습니다'); },
  counsel: async f => { const t = f.elements.topic.value; if (!t) throw new Error('상담할 내용을 하나 골라 주세요.'); if (S.view) { shut(); return toast('미리 보기에서는 보내지지 않습니다'); } await api('mcounsel', { topic: t, when: val('when'), want: val('want') }); sheet(`<h2>접수했습니다</h2><p class="pre">교수님이 확인하고 연락드립니다.\n급하시면 ${link(DEPT_TEL)}로 전화해 주세요.</p><button class="pill wide" style="margin-top:22px" data-a="close">알겠습니다</button>`, '상담 접수'); },
  post: async f => { const d = {}; $$('input,textarea,select', f).forEach(x => { if (x.id !== 'f_aud') d[x.id.slice(2)] = x.value.trim(); }); await api('psave', { post: { id: f.dataset.id || undefined, kind: f.dataset.kind, aud: val('aud'), data: d } }); shut(); await desk(); toast('올렸습니다'); },
  reply: async f => { const p = by(f.dataset.id), a = val('a'); if (!a) throw new Error('답을 적어 주세요.'); await api('panswer', { id: p.id, a }); if ($('#f_pub').checked) await api('psave', { post: { kind: 'faq', aud: 'member', data: { title: p.data.q, body: a } } }); shut(); await desk(); toast('답을 보냈습니다'); },
};
async function joined(t) { S.token = t; if (!DEMO) mem.set('token', t); S.tab = 'home'; await enter(); shut(); scrollTo(0, 0); }
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; busy($('button.pill.wide', f), () => F[f.dataset.f](f)); });
const size = () => document.documentElement.style.setProperty('--big', mem.get('big') === '1' ? 1.18 : 1);
let idle; const poke = () => { clearTimeout(idle); if (S.pw && !DEMO) idle = setTimeout(() => { signOut(); toast('15분 동안 쓰지 않아 관리 화면을 닫았습니다'); }, 9e5); };
['click', 'keydown'].forEach(k => document.addEventListener(k, poke));

size();
if (DEMO) { document.body.insertAdjacentHTML('beforeend', '<div class="demo">체험판, 예시 자료</div>'); const w = new URLSearchParams(location.search).get('demo'); loadDemo().then(async g => { gas = g; if (w === 'admin') { S.pw = 'demo-admin'; await desk(); } else if (w === 'guest') guest(); else await joined(g.token); }); }
else if (S.token) enter().catch(e => { if (!S.me) { guest(); toast(e.message); } });
else guest();

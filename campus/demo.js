// 체험판: 실제 서버 코드를 이 화면 안에서만 돌립니다. 저장되지 않고, 실제 명단과 연결되지 않습니다.
window.startDemo = async () => {
  const load = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.append(e); });
  await load('gas-shim.js?v=1');
  const code = await Promise.all(['Code.gs', 'Campus.gs'].map(f => fetch('../apps-script/' + f).then(r => r.text())));
  const weak = s => { const o = []; for (let k = 0; k < 8; k++) { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); o.push(h & 127, (h >> 8) & 127, (h >> 16) & 127, (h >> 24) & 127); } return o; };
  const g = makeGas(code, weak);
  g.props.PW_SALT = 'd'; g.props.PW_HASH = g.hash('demo-admin', 'd');
  const day = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const names = ['김하늘', '이가을', '박여름', '최봄', '정바다', '강노을', '조새벽', '윤들', '장마루', '임솔', '한별', '오름', '서강', '신나라', '권샘', '황빛', '안온', '송이', '류진', '홍시내'];
  names.forEach((n, i) => g.saveRec({ id: 'r' + i, section: i < 16 ? 'student' : 'alumni', via: 'admin', seen: true, data: { name: n, phone: '0100000' + String(1000 + i), birth: i === 3 ? '' : '1970-01-01', grade: i < 9 ? '1' : '2', grad: 2026, status: '재학', kosaf: '신청' } }));
  const A = { pw: 'demo-admin' }, tok = names.map((n, i) => i < 14 || i > 17 ? g.call({ action: 'msignup', name: n, phone: '0100000' + String(1000 + i), birth: i === 3 ? '1970-01-01' : '1970-01-01', pass: 'demodemo' }).token : null);
  const add = (kind, aud, data) => { g.call({ ...A, action: 'psave', post: { kind, aud, data } }); return g.call({ ...A, action: 'plist' }).posts.at(-1).id; };
  const n1 = add('news', 'student', { cat: '장학', title: '국가장학금 신청하셨나요?', due: day(7), body: '국가장학금은 학기마다 새로 신청해야 합니다. 신청한 뒤 가구원 정보제공 동의까지 마쳐 주세요.\n\n문의: 학과 062-958-7598', link: 'https://www.kosaf.go.kr', linkText: '한국장학재단 열기' });
  const n2 = add('news', 'member', { cat: '행사', title: '신입생 모임에 함께해 주세요', body: '새로 들어오는 후배들과 저녁을 먹습니다. 오실 수 있는 분은 읽고 확인을 눌러 주세요.' });
  const n3 = add('news', 'member', { cat: '행사', title: '송년의 밤에 와 주셔서 고맙습니다', body: '함께해 주신 덕분에 즐거운 밤이었습니다. 영상은 영상 칸에서 보실 수 있습니다.' });
  add('event', 'member', { title: '신입생 모임', date: day(16), time: '저녁 7시', place: '학과 실습실' }); add('event', 'student', { title: '학기 시작 안내', date: day(24), time: '저녁 6시 30분' });
  const v2 = add('film', 'member', { title: '제3회 송년의 밤', date: '2026-12-11', url: 'https://example.com/1', cover: 'party' });
  const v1 = add('film', 'member', { title: '후쿠오카 졸업여행', date: '2026-10-22', len: '2분 14초', url: 'https://example.com/2', cover: 'sea', desc: '25학번 졸업여행입니다.' });
  const act = (i, post, type) => tok[i] && g.call({ action: 'mact', token: tok[i], post, type, on: true });
  names.forEach((_, i) => { if (i && i % 3) act(i, n1, 'ack'); if (i > 8) act(i, n2, 'ack'); act(i, n3, 'ack'); if (i && i % 4) act(i, v1, 'like'); if (i % 3 === 1) act(i, v2, 'like'); });
  g.call({ action: 'mask', token: tok[5], q: '사회복지사 과정은 언제 신청하나요?' });
  g.token = tok[0]; return g;
};

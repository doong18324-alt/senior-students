// 시니어운동처방학과 학생 관리: 섹션별 항목과 안내 문구 기본값
// API_URL: Apps Script 웹 앱 주소. 비워 두면 이 기기 안에서만 도는 시험 모드입니다.
window.SA = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxJCujkjh1_zor7UQtpdrp6Hj4t98IZiTgtLiYXswLVCb-LIIy3gbVr6_BSQXIb0CSL7Q/exec',
  SHEET_URL: 'https://docs.google.com/spreadsheets/d/1hCwYHonVxw8Luu-YhlEkD6oBQ6UOnBT5WWlwIY95xh0/edit',
  DEPT: '광주보건대학교 시니어운동처방학과',
  SECTIONS: {
    applicant: {
      title: '지원자', yearKey: 'year', statusKey: 'status',
      fields: [
        { k: 'year', label: '지원연도', type: 'number', req: true },
        { k: 'name', label: '성명', req: true },
        { k: 'birth', label: '생년월일', type: 'date', req: true },
        { k: 'phone', label: '연락처', type: 'tel', req: true },
        { k: 'email', label: '이메일', type: 'email' },
        { k: 'school', label: '출신학교·최종학력' },
        { k: 'job', label: '직업·경력' },
        { k: 'round', label: '모집 구분', type: 'select', opts: ['수시1차', '수시2차', '정시', '추가모집'] },
        { k: 'track', label: '희망 전형', type: 'select', opts: ['수시', '정시', '성인학습자', '재직자', '편입', '아직 모름'] },
        { k: 'motive', label: '지원 동기·문의 내용', type: 'textarea', full: true },
        { k: 'status', label: '진행상태', type: 'select', opts: ['상담', '지원', '합격', '불합격', '등록', '포기'], admin: true, def: '상담' },
        { k: 'contact', label: '최근 연락일', type: 'date', admin: true },
        { k: 'memo', label: '관리 메모', type: 'textarea', full: true, admin: true },
      ],
      list: ['year', 'round', 'name', 'birth', 'phone', 'track', 'status', 'contact'],
    },
    student: {
      title: '재학생', yearKey: 'entry', statusKey: 'status',
      fields: [
        { k: 'entry', label: '입학연도', type: 'number', req: true },
        { k: 'sid', label: '학번', req: true },
        { k: 'name', label: '성명', req: true },
        { k: 'grade', label: '학년', type: 'select', opts: ['1', '2', '3', '4'], req: true },
        { k: 'birth', label: '생년월일', type: 'date' },
        { k: 'phone', label: '연락처', type: 'tel', req: true },
        { k: 'email', label: '이메일', type: 'email' },
        { k: 'job', label: '직업·근무처(성인학습자)' },
        { k: 'cert', label: '보유 자격증', full: true },
        { k: 'status', label: '학적상태', type: 'select', opts: ['재학', '휴학', '복학', '제적', '자퇴'], admin: true, def: '재학' },
        { k: 'kosaf', label: '국가장학금 신청', type: 'select', opts: ['미확인', '신청', '미신청', '수혜'], admin: true, def: '미확인' },
        { k: 'advisor', label: '지도교수', admin: true },
        { k: 'memo', label: '관리 메모', type: 'textarea', full: true, admin: true },
      ],
      list: ['entry', 'sid', 'name', 'grade', 'phone', 'status', 'kosaf'],
    },
    alumni: {
      title: '졸업생', yearKey: 'grad', statusKey: 'work',
      fields: [
        { k: 'grad', label: '졸업연도', type: 'number', req: true },
        { k: 'sid', label: '학번' },
        { k: 'name', label: '성명', req: true },
        { k: 'phone', label: '연락처', type: 'tel', req: true },
        { k: 'email', label: '이메일', type: 'email' },
        { k: 'work', label: '현재 상태', type: 'select', opts: ['취업', '임시·계약직', '창업', '프리랜서', '진학', '군 복무', '구직 중', '취업 희망 없음', '기타'], req: true },
        { k: 'org', label: '근무처·진학처' },
        { k: 'role', label: '직무' },
        { k: 'cert', label: '취득 자격증', full: true },
        { k: 'news', label: '학과 소식 수신', type: 'select', opts: ['받음', '안 받음'] },
        { k: 'contact', label: '최근 연락일', type: 'date', admin: true },
        { k: 'memo', label: '관리 메모', type: 'textarea', full: true, admin: true },
      ],
      list: ['grad', 'name', 'phone', 'work', 'org', 'role', 'contact'],
    },
    counsel: {
      title: '상담', yearKey: 'year', statusKey: 'status', adminOnly: true,
      fields: [
        { k: 'year', label: '상담연도', type: 'number', req: true, auto: 'year' },
        { k: 'sid', label: '학번', req: true },
        { k: 'name', label: '성명', req: true },
        { k: 'grade', label: '학년', type: 'select', opts: ['1', '2', '3', '4'], req: true },
        { k: 'phone', label: '연락처', type: 'tel' },
        { k: 'topic', label: '상담 희망 주제', type: 'select', opts: ['진로·취업', '학업·성적', '일과 학업 병행', '자격증', '사회복지사 과정', '장학·경제', '학교생활', '휴학·복학', '기타'], req: true },
        { k: 'when', label: '편한 시간', type: 'select', opts: ['평일 낮', '평일 저녁(수업 전)', '주말', '아무 때나'] },
        { k: 'satisfy', label: '요즘 학교생활 만족도', type: 'select', opts: ['매우 만족', '만족', '보통', '불만족', '매우 불만족'] },
        { k: 'career', label: '희망 진로·분야' },
        { k: 'cert', label: '준비 중인 자격증' },
        { k: 'work', label: '아르바이트·근무', type: 'select', opts: ['하지 않음', '주 10시간 미만', '주 10~20시간', '주 20시간 이상'] },
        { k: 'hard', label: '요즘 어려운 점', type: 'textarea', full: true },
        { k: 'want', label: '상담 때 이야기하고 싶은 내용', type: 'textarea', full: true },
        { k: 'status', label: '상담 상태', type: 'select', opts: ['신청', '예정', '완료'], admin: true, def: '신청' },
        { k: 'cdate', label: '상담일', type: 'date', admin: true },
        { k: 'note', label: '상담 내용', type: 'textarea', full: true, admin: true },
        { k: 'action', label: '후속 조치', type: 'textarea', full: true, admin: true },
        { k: 'next', label: '다음 상담일', type: 'date', admin: true },
      ],
      list: ['year', 'cdate', 'sid', 'name', 'grade', 'topic', 'status'],
    },
  },
  CONSENT: {
    items: '성명, 생년월일, 연락처, 이메일 및 이 양식에 입력한 항목',
    purpose: '입학 상담·학사 안내·장학 안내·졸업생 진로 관리 및 학과 소식 전달',
    keep: '목적 달성 시까지(졸업생은 동의 철회 시까지) 보관 후 파기',
  },
  FOLDERS: ['장학', '입학', '학사', '상담', '졸업생'],
  TEMPLATES: [
    { id: 't1', folder: '장학', title: '국가장학금 신청 안내', body: `[광주보건대 시니어운동처방학과] {이름}님, 국가장학금 신청 안내드립니다.

신청 기간: [신청 기간 입력]
신청 방법: 한국장학재단 누리집(www.kosaf.go.kr) 또는 한국장학재단 앱에서 신청
문의: 한국장학재단 콜센터 1599-2000

국가장학금은 학기마다 새로 신청해야 합니다. 가구원 정보제공 동의까지 마쳐야 심사가 진행되니 신청 후 동의 여부도 꼭 확인해 주세요.
신청을 마치셨으면 학과로 알려 주시면 됩니다.` },
    { id: 't2', folder: '입학', title: '입학 상담 후 안내', body: `[광주보건대 시니어운동처방학과] {이름}님, 상담 감사드립니다.

원서 접수 기간: [접수 기간 입력]
접수처: [입학처 원서접수 링크 입력]

궁금한 점은 이 번호로 편하게 연락 주세요.` },
    { id: 't3', folder: '입학', title: '합격 축하·등록 안내', body: `[광주보건대 시니어운동처방학과] {이름}님, 합격을 축하드립니다.

등록금 납부 기간: [기간 입력]
신입생 오리엔테이션: [일시 입력]

등록 관련 문의는 학과로 연락 주세요.` },
    { id: 't4', folder: '학사', title: '정보 입력 요청(링크)', body: `[광주보건대 시니어운동처방학과] {이름}님, 학과 관리용 정보 입력을 부탁드립니다.

아래 링크에서 2분 정도면 마칠 수 있습니다.
{링크}` },
    { id: 't6', folder: '상담', link: 'counsel', title: '상담 사전 설문 요청', body: `[광주보건대 시니어운동처방학과] {이름}님, 상담 전에 아래 링크에서 간단한 설문을 작성해 주세요.

상담 때 그 내용을 보면서 이야기하겠습니다. 3분 정도 걸립니다.
{링크}` },
    { id: 't5', folder: '졸업생', title: '졸업생 근황 조사', body: `[광주보건대 시니어운동처방학과] {이름}님, 잘 지내시죠?

학과에서 졸업생 근황을 정리하고 있습니다. 아래 링크에 현재 근무처나 진학 소식을 남겨 주시면 후배 진로 지도에 큰 도움이 됩니다.
{링크}` },
  ],
};

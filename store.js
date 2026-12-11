// 데이터 통로: API_URL이 있으면 Apps Script(구글 시트), 없으면 이 기기 안 시험 모드
window.SAStore = (() => {
  const DEMO = 'sa.demo', DEMO_PW = 'senior1460';
  const demoDb = () => { try { return JSON.parse(localStorage.getItem(DEMO)) || { records: [], templates: null }; } catch { return { records: [], templates: null }; } };
  const demoPut = d => localStorage.setItem(DEMO, JSON.stringify(d));
  const now = () => Date.now();

  async function demo(action, p) {
    const d = demoDb();
    if (action === 'submit') { d.records.push({ id: crypto.randomUUID(), section: p.section, data: p.data, created: now(), updated: now(), via: 'form' }); demoPut(d); return { ok: true }; }
    if (p.pw !== DEMO_PW) return { ok: false, error: '비밀번호가 맞지 않습니다.' };
    if (action === 'login') return { ok: true };
    if (action === 'list') return { ok: true, records: d.records, templates: d.templates };
    if (action === 'save') {
      const r = p.record, i = d.records.findIndex(x => x.id === r.id);
      if (i < 0) d.records.push({ ...r, id: r.id || crypto.randomUUID(), created: now(), updated: now() });
      else d.records[i] = { ...d.records[i], ...r, updated: now() };
      demoPut(d); return { ok: true };
    }
    if (action === 'bulk') { for (const r of p.records) { const i = d.records.findIndex(x => x.id === r.id); if (i < 0) d.records.push({ ...r, created: now(), updated: now() }); else d.records[i] = { ...d.records[i], ...r, updated: now() }; } demoPut(d); return { ok: true, n: p.records.length }; }
    if (action === 'del') { d.records = d.records.filter(x => x.id !== p.id); demoPut(d); return { ok: true }; }
    if (action === 'templates') { d.templates = p.templates; demoPut(d); return { ok: true }; }
    return { ok: false, error: 'unknown' };
  }

  async function call(action, payload = {}) {
    if (!SA.API_URL) return demo(action, payload);
    const res = await fetch(SA.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...payload }) });
    if (!res.ok) throw new Error('서버 응답 오류 ' + res.status);
    return res.json();
  }
  return { call, demo: !SA.API_URL };
})();

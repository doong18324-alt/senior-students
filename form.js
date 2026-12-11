'use strict';
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const key = new URLSearchParams(location.search).get('s');
const sec = SA.SECTIONS[key];

function field(f) {
  const id = 'f_' + f.k;
  let el;
  if (f.type === 'select') el = `<select class="input" id="${id}"><option value="">선택</option>${f.opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
  else if (f.type === 'textarea') el = `<textarea class="input" id="${id}"></textarea>`;
  else el = `<input class="input" id="${id}" type="${f.type || 'text'}" ${f.type === 'number' ? 'inputmode="numeric"' : ''} ${f.type === 'tel' ? 'placeholder="010-0000-0000"' : ''}>`;
  return `<label class="field ${f.full ? 'full' : ''}"><span>${esc(f.label)}${f.req ? ' <i>*</i>' : ''}</span>${el}</label>`;
}

if (!sec) {
  app.innerHTML = `<div class="card done"><b>잘못된 링크입니다.</b><p class="muted">학과에서 받은 링크를 다시 확인해 주세요.</p></div>`;
} else {
  const fs = sec.fields.filter(f => !f.admin && !f.auto), c = SA.CONSENT;
  app.innerHTML = `<h1 style="margin-top:12px">${esc(key === 'counsel' ? '상담 사전 설문' : sec.title + ' 정보 입력')}</h1><p class="muted" style="margin:0 0 16px">${esc(SA.DEPT)}</p>
    ${SAStore.demo ? '<div class="demo">시험 모드입니다. 실제 개인정보는 입력하지 마세요.</div>' : ''}
    <div class="card"><div class="form">${fs.map(field).join('')}</div></div>
    <div class="card"><h2>개인정보 수집·이용 동의</h2>
      <div class="consent">수집 항목: ${esc(c.items)}<br>이용 목적: ${esc(c.purpose)}<br>보유 기간: ${esc(c.keep)}<br>동의하지 않을 수 있으며, 이 경우 학과의 개별 안내를 받지 못할 수 있습니다.</div>
      <label class="check" style="margin-top:12px"><input type="checkbox" id="agree"><span>위 내용을 읽었고 개인정보 수집·이용에 동의합니다. (필수)</span></label>
      <div class="err" id="err"></div>
      <button class="btn block" id="go" style="margin-top:6px">제출</button></div>`;
  document.getElementById('go').onclick = async () => {
    const err = document.getElementById('err'), data = {};
    for (const f of fs) { let v = document.getElementById('f_' + f.k).value.trim(); if (f.type === 'number' && v) v = Number(v); data[f.k] = v; }
    const miss = fs.filter(f => f.req && !data[f.k]).map(f => f.label);
    if (miss.length) { err.textContent = miss.join(', ') + ' 항목을 입력해 주세요.'; return; }
    if (data.phone && !/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(data.phone)) { err.textContent = '연락처 형식을 확인해 주세요.'; return; }
    if (!document.getElementById('agree').checked) { err.textContent = '개인정보 수집·이용 동의에 체크해 주세요.'; return; }
    sec.fields.filter(f => f.admin && f.def).forEach(f => { data[f.k] = f.def; });
    sec.fields.filter(f => f.auto === 'year').forEach(f => { data[f.k] = new Date().getFullYear(); });
    data.consentAt = new Date().toISOString();
    const b = document.getElementById('go'); b.disabled = true; b.textContent = '보내는 중';
    try {
      const r = await SAStore.call('submit', { section: key, data });
      if (!r.ok) throw new Error(r.error || '전송 실패');
      app.innerHTML = `<div class="card done" style="margin-top:12vh"><b>제출했습니다.</b><p class="muted">입력해 주셔서 감사합니다. 이 창은 닫으셔도 됩니다.</p></div>`;
    } catch (e) { err.textContent = '전송하지 못했습니다. 잠시 뒤 다시 시도해 주세요. (' + e.message + ')'; b.disabled = false; b.textContent = '제출'; }
  };
}

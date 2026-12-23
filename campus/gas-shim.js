// Apps Script 흉내: 체험판(?demo)과 시험에서 실제 서버 코드(Code.gs, Campus.gs)를 그대로 돌리기 위한 최소 대체품
window.makeGas = (codes, sha) => {
  const sheets = {}, props = {}, cache = {};
  const mk = () => { const d = []; return {
    d, setFrozenRows() {}, getLastRow: () => d.length, appendRow: r => { d.push([...r]); }, deleteRow: n => { d.splice(n - 1, 1); },
    getRange: (r, c, h = 1, w = 1) => ({
      getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => (d[r - 1 + i] || [])[c - 1 + j] ?? '')),
      setValues: v => v.forEach((x, i) => { d[r - 1 + i] = d[r - 1 + i] || []; x.forEach((y, j) => { d[r - 1 + i][c - 1 + j] = y; }); }),
      setValue: v => { d[r - 1][c - 1] = v; } }) }; };
  const env = {
    SpreadsheetApp: { getActive: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = mk()) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperties: o => Object.assign(props, o) }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: {}, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    Utilities: { getUuid: () => crypto.randomUUID(), DigestAlgorithm: {}, Charset: {}, base64Encode: a => a.join(','), computeDigest: (_, s) => sha(s), formatDate: d => d.toISOString().slice(0, 10).replace(/-/g, '') },
  };
  const f = new Function(...Object.keys(env), codes.join('\n') + '\nreturn { doPost, hash, saveRec };')(...Object.values(env));
  return { ...f, props, sheets, cache, call: p => JSON.parse(f.doPost({ postData: { contents: JSON.stringify(p) } }).t) };
};

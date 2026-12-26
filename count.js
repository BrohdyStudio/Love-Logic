// ตัวนับแบบไม่ระบุตัวตน มีเฉพาะบนเว็บของเกม ไม่ส่งชื่อ อีเมล หรือรหัสเครื่อง ส่งไม่ได้ก็เงียบ เกมเล่นต่อได้ปกติ
{
const C = window.BLLWEB?.count, get = k => { try { return JSON.parse(localStorage.getItem('bll.' + k)); } catch { return null; } };
// เครื่องนี้เคยมีข้อมูลของเกมไหม ดูก่อนที่เกมจะเริ่มเขียนอะไรลงไป
const first = (() => { try { return !Object.keys(localStorage).some(k => k.startsWith('bll.')); } catch { return true; } })();
// เบราว์เซอร์ที่ตั้งห้ามติดตามไว้ หรือเคยกดหยุดนับ จะไม่ถูกนับ
const on = () => { const v = get('count'); return typeof v === 'boolean' ? v : !(navigator.globalPrivacyControl || navigator.doNotTrack === '1'); };
const uid = () => { try { return crypto.randomUUID(); } catch { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); } };
let Q = [], busy = false, opened = false; const sent = new Set();
async function flush() { if (busy) return; busy = true; try { while (Q.length && on()) { const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000); let r; try { r = await fetch(C.url + '/rest/v1/events', { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal, headers: { apikey: C.key, 'content-type': 'application/json', prefer: 'return=minimal' }, body: JSON.stringify(Q[0]) }); } finally { clearTimeout(tm); } if (r.status >= 500 || r.status === 429) break; Q.shift(); } } catch { /* ออฟไลน์: เก็บไว้ลองใหม่ตอนมีเรื่องถัดไป */ } busy = false; }
function add(o) { if (!C || !on() || (navigator.webdriver && !window.TALLY_TEST)) return; const k = [o.run, o.kind, o.day, o.ending].join(); if (sent.has(k)) return; sent.add(k); Q.push({ ...o, lang: GAME.LANG }); if (Q.length > 40) Q.shift(); flush(); }
const runOf = S => S.run ||= uid();
if (C) window.Tally = {
  title() { if (!opened) { opened = true; add({ run: uid(), kind: 'open', is_new: first }); } },
  start(S) { S.run = uid(); add({ run: S.run, kind: 'start' }); },
  day(S) { add({ run: runOf(S), kind: 'day', day: S.day, met: [...S.met] }); },
  end(S, id, style) { add({ run: runOf(S), kind: 'end', ending: id, style }); },
};
}

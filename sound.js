// เพลงกับเสียงประกอบสังเคราะห์ในเบราว์เซอร์ ส่วนเสียงพูดอยู่ใน voice/ ฉากละไฟล์ เวลาของแต่ละบทอยู่ใน voice.js
// เสียงพูดเป็นภาษาอังกฤษเสมอ ไม่ว่าจะเลือกภาษาข้อความไหน
window.Snd = (() => {
  let ac, out, mus, on = true, mood = null, timer, step = 0, next = 0;
  const f = n => 440 * 2 ** ((n - 69) / 12);
  // iPhone ปิดช่องเสียงทุกครั้งที่พับจอ ล็อกจอ หรือมีสายเข้า แล้วบอกว่ายังเล่นอยู่ทั้งที่นาฬิกาเสียงหยุดเดิน
  // resume() อย่างเดียวไม่ช่วย และสร้าง AudioContext ใหม่ก็เงียบตามเพราะใช้ช่องเดียวกัน ต้อง suspend() ก่อนแล้วค่อย resume() ตอนผู้เล่นแตะจอ
  // อ้างอิง: github.com/pixijs/sound/pull/423 (WebKit bug 263627)
  const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, LOG = []; let broken = false, busy = false, again = false, seen = -1;
  const log = m => { LOG.push(`${new Date().toTimeString().slice(0, 8)} ${m} [${ac ? `${ac.state} ${ac.currentTime.toFixed(1)}` : '-'}]`); if (LOG.length > 40) LOG.shift(); api.onlog?.(LOG); };
  const nap = ms => new Promise(r => setTimeout(r, ms)), max = (p, ms) => Promise.race([Promise.resolve(p).then(() => true, e => { log('ERR ' + (e?.name || e)); return false; }), nap(ms).then(() => null)]);
  const make = () => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ac = new C(); out = ac.createGain(); out.gain.value = on ? .8 : 0; out.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .32; mus.connect(out); const a = ac; ac.onstatechange = () => { if (a !== ac) return; log('state'); if (!document.hidden && !busy && a.state !== 'running' && a.state !== 'closed') broken = true; }; if (mood) start(true); } catch { ac = null; } };
  const alive = async () => { const a = ac, t = a.currentTime; for (let i = 0; i < 6; i++) { await nap(70); if (a.state === 'running' && a.currentTime > t) return true; } return false; };
  // ต่อช่องเสียงใหม่: ลองได้สามรอบต่อการแตะหนึ่งครั้ง แล้วเช็กว่านาฬิกาเสียงเดินจริง
  const reconnect = async () => { if (busy) { again = true; return; } busy = true; again = false; const a = ac; let ok = false;
    for (let i = 0; i < 3 && !ok && !document.hidden; i++) { if (i || a.state !== 'interrupted') await max(a.suspend(), 900); if (document.hidden) break; await max(a.resume(), 900); ok = await alive(); log(ok ? 'ok' : 'retry'); }
    if (!ok && !document.hidden) { vstop(); vsrc = null; an = null; make(); await max(ac.resume(), 900); ok = await alive(); log(ok ? 'new ok' : 'new fail'); if (a !== ac) { a.onstatechange = null; a.close?.().catch(() => {}); } }
    broken = !ok; busy = false; seen = -1; if (again && broken) reconnect(); };
  const init = () => { if (!ac) { make(); log('make'); } if (ac && (broken || ac.state !== 'running')) reconnect(); };
  // เฝ้านาฬิกาเสียงทุกวินาที เพราะบางครั้ง iPhone ตัดเสียงโดยไม่แจ้งอะไรเลย
  setInterval(() => { if (!ac || busy || document.hidden || ac.state !== 'running') { seen = -1; return; } if (ac.currentTime === seen) { if (!broken) log('stall'); broken = true; } seen = ac.currentTime; }, 1000);
  const tone = (freq, t, d, v, type = 'triangle', to, bus) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(bus || out); o.start(t); o.stop(t + d + .02); };
  // คอร์ดของแต่ละอารมณ์: [เบส, โน้ต...]
  const M = {
    day: { bpm: 104, ch: [[48, 60, 64, 67, 71], [45, 60, 64, 69, 72], [41, 60, 65, 69, 72], [43, 59, 62, 67, 71]], pat: [1, 3, 2, 4, 3, 2, 4, 3], mel: [76, 0, 79, 0, 0, 76, 74, 0, 72, 0, 74, 76, 0, 0, 0, 0, 77, 0, 76, 0, 72, 0, 69, 0, 71, 0, 74, 0, 0, 0, 0, 0] },
    eve: { bpm: 78, ch: [[41, 57, 60, 64, 69], [40, 55, 59, 64, 67], [38, 57, 60, 65, 69], [43, 55, 59, 65, 69]], pat: [1, 2, 3, 4, 3, 2, 3, 2], mel: [72, 0, 0, 0, 76, 0, 0, 0, 74, 0, 0, 71, 0, 0, 0, 0, 69, 0, 0, 0, 72, 0, 74, 0, 71, 0, 0, 0, 0, 0, 0, 0] },
    dark: { bpm: 60, ch: [[36, 48, 55, 60, 63], [35, 47, 54, 59, 62], [36, 48, 55, 60, 63], [32, 48, 51, 56, 60]], pat: [1, 0, 3, 0, 4, 0, 2, 0], mel: [75, 0, 0, 0, 0, 0, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 75, 0, 0, 0, 78, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    play: { bpm: 132, ch: [[45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]], pat: [4, 2, 3, 2, 4, 2, 3, 1], mel: [81, 0, 0, 79, 0, 76, 0, 0, 77, 0, 76, 0, 72, 0, 0, 0, 79, 0, 0, 76, 0, 72, 0, 0, 74, 0, 76, 0, 74, 0, 71, 0] },
  };
  const tick = () => { if (!ac || !mood) return; const m = M[mood], d = 30 / m.bpm; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) { const c = m.ch[(step >> 3) % 4], k = step & 7, n = m.pat[k]; if (k === 0) tone(f(c[0]), next, d * 5, .3, 'sine', 0, mus); if (k === 4 && mood !== 'dark') tone(f(c[0] + 7), next, d * 2.4, .16, 'sine', 0, mus); if (n) tone(f(c[n]), next, d * 2.2, .11, 'triangle', 0, mus); const q = m.mel[step % 32]; if (q && (step >> 5) % 2) tone(f(q), next, d * 2.6, .1, 'triangle', 0, mus); step++; next += d; } };
  const start = keep => { clearInterval(timer); if (!keep) step = 0; next = 0; timer = setInterval(tick, 90); };
  /* เสียงพูด */
  const VO = window.VO || {}, raw = {}, dec = {}; let vg, an, buf, vsrc = null, vtk = 0, vOn = true, live = 0;
  const part = id => VO.extra?.[id] ? 'extra' : id.split('.')[0], clip = id => id && (VO.extra?.[id] || VO[part(id)]?.[id.split('.')[1]]);
  const fetchV = s => raw[s] ??= fetch(`voice/${s}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(() => { delete raw[s]; return null; });
  const decode = s => dec[s] ??= fetchV(s).then(b => b && new Promise(r => ac.decodeAudioData(b.slice(0), r, () => r(null)))).then(b => { if (!b) delete dec[s]; return b; });
  const preload = s => { if (!VO[s] || !vOn || !on) return; if (ac) { const k = Object.keys(dec); if (!dec[s] && k.length > 3) delete dec[k[0]]; decode(s); } else fetchV(s); };
  const duck = v => { if (mus) { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(v ? .13 : .32, ac.currentTime, .09); } };
  const vstop = () => { vtk++; live = 0; if (!vsrc) return; const [s, g] = vsrc; vsrc = null; try { g.gain.setTargetAtTime(0, ac.currentTime, .015); s.stop(ac.currentTime + .08); } catch { /* จบไปแล้ว */ } duck(0); };
  // คืนค่าเป็นหมายเลขของเสียงที่กำลังพูด หรือ 0 ถ้าบทนี้ไม่มีเสียง
  const speak = id => { vstop(); const c = clip(id); if (!c || !ac || !on || !vOn) return 0; const k = ++vtk, t0 = performance.now(); live = k; if (!an) { an = ac.createAnalyser(); an.fftSize = 512; buf = new Uint8Array(512); vg = ac.createGain(); vg.gain.value = 1.15; vg.connect(an); an.connect(out); }
    decode(part(id)).then(b => { if (k !== vtk) return; if (!b || performance.now() - t0 > 2500) { live = 0; return; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(vg); s.onended = () => { if (k === vtk) { live = 0; vsrc = null; duck(0); } }; s.start(0, c[0], c[1]); vsrc = [s, g]; duck(1); }); return k; };
  const level = () => { if (!vsrc) return 0; an.getByteTimeDomainData(buf); let m = 0; for (const x of buf) m += (x - 128) ** 2; return Math.sqrt(m / buf.length) / 128; };
  const V = { B: 150, M: 330, V: 290, Y: 390, S: 250, R: 190, N: 0 };
  const play = n => { if (!ac || !on) return; const t = ac.currentTime + .005; ({
    tap: () => tone(520, t, .06, .1), pick: () => { tone(523, t, .1, .16); tone(784, t + .07, .16, .16); },
    up: () => [659, 784, 988, 1319].forEach((x, i) => tone(x, t + i * .07, .22, .15)), down: () => { tone(330, t, .2, .16, 'triangle', 220); tone(247, t + .16, .34, .16, 'triangle', 150); },
    logic: () => [392, 523, 494, 740].forEach((x, i) => tone(x, t + i * .06, .14, .1, 'square')), door: () => { tone(120, t, .16, .5, 'sine', 60); tone(90, t + .09, .2, .4, 'sine', 45); }, thud: () => tone(110, t, .22, .6, 'sine', 45),
    snap: () => { tone(1400, t, .04, .2, 'square', 500); tone(1100, t + .09, .04, .2, 'square', 400); }, wind: () => { for (let i = 0; i < 9; i++) tone(70, t + i * .09, .08, .4, 'sine', 50); }, scare: () => { tone(180, t, .6, .3, 'sawtooth', 900); tone(187, t, .6, .3, 'sawtooth', 960); },
    boom: () => { tone(90, t, .5, .35, 'sine', 38); for (let i = 0; i < 5; i++) tone(1500 + Math.random() * 1600, t + .08 + Math.random() * .3, .07, .025, 'triangle'); }, coin: () => { tone(988, t, .07, .13, 'square'); tone(1319, t + .06, .2, .12, 'square'); }, msg: () => { tone(880, t, .08, .13); tone(1175, t + .08, .16, .13); },
  }[n] || (() => {}))(); };
  const api = { init, play, speak, vstop, preload, level, speaking: k => k > 0 && k === live, hasVoice: id => !!clip(id), get voice() { return vOn; }, set voice(v) { vOn = v; if (!v) vstop(); }, // iPhone หยุดเสียงให้เองตอนพับจอ เครื่องอื่นต้องสั่งหยุด
    sleep: v => { if (!ac) return; log(v ? 'hide' : 'show'); if (APPLE) { if (!v) broken = true; } else if (v) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); }, tap: () => { if (ac && !document.hidden && (broken || ac.state !== 'running')) { if (!busy) log('tap'); reconnect(); } }, get state() { return [ac?.state, broken, busy]; }, LOG, blip: w => { const p = V[w]; if (ac && on && p) tone(p * (1 + (Math.random() - .5) * .16), ac.currentTime + .002, .055, .1, w === 'R' || w === 'B' ? 'square' : 'triangle'); },
    mood: m => { if (m === mood) return; mood = m; if (ac && m) start(); }, set on(v) { on = v; if (out) out.gain.value = v ? .8 : 0; if (!v) vstop(); }, get on() { return on; } };
  return api;
})();
document.addEventListener('visibilitychange', () => { Snd.sleep(document.hidden); });
addEventListener('pageshow', e => { if (e.persisted) Snd.sleep(false); });
// ใช้เฉพาะตอนยกนิ้ว ถ้าเริ่มตอนนิ้วยังแตะอยู่ iPhone จะค้างคำสั่งไว้
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => Snd.tap(), { capture: true, passive: true });
// เปิดด้วย ?snd=1 เพื่อดูบันทึกของระบบเสียงบนเครื่องจริง
if (/[?&]snd=1/.test(location.search)) { const d = document.createElement('pre'); d.style.cssText = 'position:fixed;left:6px;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:99;margin:0;padding:6px 8px;max-width:78vw;font:11px/1.35 monospace;color:#9dff9d;background:rgba(0,0,0,.8);pointer-events:none;white-space:pre-wrap;border-radius:8px'; const w = l => { d.textContent = 'sound log\n' + l.slice(-16).join('\n'); }; Snd.onlog = w; w([navigator.userAgent.match(/OS [\d_]+|Android [\d.]+/)?.[0] || navigator.platform]); addEventListener('DOMContentLoaded', () => document.body.append(d)); }

// Quadro de desenho 800×600: mouse, dedo ou caneta.
export const tool = { c: '#222222', w: 6 };
const COLORS = ['#222222', '#ffffff', '#d8432e', '#f08a24', '#f4c430', '#3f9b57', '#2c7fb8', '#6a4fa3', '#e27aa8', '#8a5a2b', '#f3c9a5', '#8f9aa3'];
export function draw(cv, st) {
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 600); g.lineCap = g.lineJoin = 'round';
  for (const s of st) { const p = s.p; if (p.length < 2) continue; g.strokeStyle = g.fillStyle = s.c; g.lineWidth = s.w; g.beginPath(); if (p.length < 4) { g.arc(p[0], p[1], s.w / 2, 0, 7); g.fill(); continue; } g.moveTo(p[0], p[1]); for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); g.lineTo(p.at(-2), p.at(-1)); g.stroke(); }
}
export const padHTML = (key, edit) => `<div class="pad" data-keep data-k="pad-${key}-${edit ? 1 : 0}" data-pad="${key}" ${edit ? 'data-edit' : ''}><canvas width="800" height="600" aria-label="${edit ? 'Área de desenho' : 'Desenho'}"></canvas>${edit ? `<div class="tools">${COLORS.map(c => `<button type="button" class="sw" data-c="${c}" style="background:${c}" aria-label="cor ${c}"></button>`).join('')}<span class="brk"></span>${[3, 6, 14, 32].map(w => `<button type="button" class="wd" data-w="${w}" aria-label="traço ${w}"><i style="width:${Math.max(4, w * .7)}px;height:${Math.max(4, w * .7)}px"></i></button>`).join('')}<button type="button" class="btn sm" data-op="undo">↶ Desfazer</button><button type="button" class="btn sm" data-op="clear">Limpar</button></div>` : ''}</div>`;
// get(): traços atuais; emit(op): avisa quem guarda o desenho
export function mountPad(el, get, emit) {
  const cv = el.querySelector('canvas'); let q; el.redraw = () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => draw(cv, get())); if (document.hidden) draw(cv, get()); }; el.redraw();
  if (!('edit' in el.dataset)) return;
  const mark = () => { el.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', b.dataset.c === tool.c)); el.querySelectorAll('.wd').forEach(b => b.classList.toggle('on', +b.dataset.w === tool.w)); }; mark();
  el.querySelector('.tools').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) tool.c = b.dataset.c; if (b.dataset.w) tool.w = +b.dataset.w; if (b.dataset.op) emit({ op: b.dataset.op }); mark(); el.redraw(); };
  let cur = null, sent = 0, t;
  const at = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 800), Math.round((e.clientY - r.top) / r.height * 600)]; };
  const flush = () => { t = null; if (cur && cur.p.length > sent) { emit({ op: 'pts', id: cur.id, c: cur.c, w: cur.w, o: sent, p: cur.p.slice(sent) }); sent = cur.p.length; el.redraw(); } };
  const end = () => { if (!cur) return; clearTimeout(t); t = null; emit({ op: 'end', id: cur.id, c: cur.c, w: cur.w, p: cur.p }); cur = null; el.redraw(); };
  cv.onpointerdown = e => { if (e.button) return; e.preventDefault(); end(); try { cv.setPointerCapture(e.pointerId); } catch {} cur = { id: Math.random().toString(36).slice(2, 8), c: tool.c, w: tool.w, p: at(e), pid: e.pointerId }; sent = 0; flush(); };
  cv.onpointermove = e => { if (!cur || e.pointerId !== cur.pid) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [a, b] = at(x), l = cur.p.length; if (Math.hypot(a - cur.p[l - 2], b - cur.p[l - 1]) > 3) cur.p.push(a, b); } if (cur.p.length > 3000) return end(); live(); if (!t) t = setTimeout(flush, 110); };
  const live = () => { const l = cur.p.length; if (l < 4) return; const g = cv.getContext('2d'); g.lineCap = 'round'; g.strokeStyle = cur.c; g.lineWidth = cur.w; g.beginPath(); g.moveTo(cur.p[l - 4], cur.p[l - 3]); g.lineTo(cur.p[l - 2], cur.p[l - 1]); g.stroke(); };
  cv.onpointerup = cv.onpointercancel = end;
}

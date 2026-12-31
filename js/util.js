// Funções compartilhadas (sem DOM: também rodam nos testes em Node)
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const act = o => ` data-act="${esc(JSON.stringify(o))}"`;
export const ui = o => ` data-ui="${esc(JSON.stringify(o))}"`;
export const rnd = n => Math.floor(Math.random() * n);
export const pick = a => a[rnd(a.length)];
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const range = n => Array.from({ length: n }, (_, i) => i);
export const zero = ids => Object.fromEntries(ids.map(i => [i, 0]));
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(o|a|os|as|um|uma) (?=.)/, '').replace(/ /g, '');
export const text = (s, n = 80) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export function lev(a, b) { let p = range(b.length + 1); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; }
export const near = (a, b) => { a = norm(a); b = norm(b); return a !== b && a.length > 2 && lev(a, b) <= (b.length > 7 ? 2 : 1); };
export const top = score => { const m = Math.max(...Object.values(score)); return m > 0 ? Object.keys(score).filter(k => score[k] === m) : []; };
export const after = (s, pid, step = 1) => { const o = s.order; return o[(o.indexOf(pid) + step + o.length * 4) % o.length]; };
export const defaults = g => Object.fromEntries((g.options || []).map(o => [o.k, structuredClone(o.def)]));
export const finish = (s, win, msg) => { s.over = { win: win || [], msg }; s.turn = null; s.deadline = null; };
// Ranking da noite: 1º = 10, 2º = 6, 3º = 4, quem participou = 1. Jogos sem vencedor dão 1 a todos.
export function award(s, ids) {
  const win = s.over.win || [], sc = s.score || {}, r = {}; let place = win.length;
  const rest = ids.filter(p => !win.includes(p)).sort((a, b) => (sc[b] || 0) - (sc[a] || 0)); for (const p of ids) if (win.includes(p)) r[p] = 10;
  rest.forEach((p, i) => { if (i && (sc[p] || 0) !== (sc[rest[i - 1]] || 0)) place = win.length + i; r[p] = win.length && sc[p] > 0 && place < 3 ? [10, 6, 4][place] : 1; }); return r;
}
export function ranking(hist, players) {
  return players.filter(p => !p.bot && (!p.left || hist.some(h => p.id in h.pts))).map(p => { const g = {}; let pts = 0, wins = 0, n = 0; for (const h of hist) if (p.id in h.pts) { const x = h.pts[p.id], first = x > 0 && x === Math.max(...Object.values(h.pts)) && !h.nowin, e = g[h.name] ||= { name: h.name, pts: 0, wins: 0 }; pts += x; n++; e.pts += x; if (first) { wins++; e.wins++; } } return { ...p, pts, wins, n, best: Object.values(g).sort((a, b) => b.wins - a.wins || b.pts - a.pts)[0] }; }).sort((a, b) => b.pts - a.pts || b.wins - a.wins);
}
// tira da partida quem caiu ou saiu; se não sobrar gente suficiente, a partida acaba
export function dropFrom(g, s, pid, ctx) {
  if (!s || s.over || !s.order?.includes(pid)) return; const nm = ctx.name(pid), was = s.turn === pid;
  if (g.whole || s.order.length - 1 < Math.max(1, g.min)) return finish(s, [], `${nm} saiu da partida`);
  if (g.keep) g.drop(s, pid, ctx, was);
  else { if (was) s.turn = after(s, pid); s.order = s.order.filter(p => p !== pid); if (s.score) delete s.score[pid]; g.drop?.(s, pid, ctx, was); }
  if (!s.over) s.msg = `${nm} saiu da partida`;
}
export const NOT = 'Não é a sua vez';

import { Chess } from '../../vendor/chess.js?v=20261231185333';
import { act, ui, rnd, pick, shuffle, range, zero, top, after, finish, NOT, esc } from '../util.js?v=20261231185333';
const other = (s, p) => s.order.find(x => x !== p);
const duel = (ctx, o) => { const order = shuffle(ctx.players); return { order, turn: order[0], ...o }; };

// ── Xadrez ──
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, GL = {
  p: 'M22.5 7a7 7 0 1 1 0 14a7 7 0 1 1 0-14ZM14 33C14 26 19 25 20 20H25C26 25 31 26 31 33ZM12 34H33V39H12Z', r: 'M12 34H33V39H12ZM15 33L16 18H29L30 33ZM13 17V9H17.500V12H20.500V9H24.500V12H27.500V9H32V17Z',
  n: 'M12 34H34V39H12ZM14 33C14 25 22 24 21 19C17 21 14 25 10.500 22C9 20 11 17 14 13C17 9 20 9 21 5L24.500 8.500C33 11 35 21 33 33Z', b: 'M22.500 3a3 3 0 1 1 0 6a3 3 0 1 1 0-6ZM16 31C10 21 18 15 22.500 10C27 15 35 21 29 31ZM12 33H33V39H12Z',
  q: 'M12 33L7 13L15 22L16.500 8L22.500 20L28.500 8L30 22L38 13L33 33ZM12 34H33V39H12Z', k: 'M21 3H24V6H27.500V9H24V14H21V9H17.500V6H21ZM12 33C3 20 16 13 22.500 19C29 13 42 20 33 33ZM12 34H33V39H12Z' };
const chess = (t, c) => `<svg class="pc ${c}" viewBox="2 1 41 41" aria-hidden="true"><path d="${GL[t]}"/></svg>`;
const quit = (s, pid) => { if (!s.order.includes(pid)) return 'Você está assistindo'; finish(s, [other(s, pid)], 'Desistência'); };
const xadrez = {
  id: 'xadrez', name: 'Xadrez', emoji: '♞', cat: 'Tabuleiro', min: 2, max: 2, desc: 'O clássico, com roque, en passant e promoção.', rules: 'Toque na peça e depois na casa de destino. As jogadas permitidas aparecem marcadas. Ganha quem der xeque-mate. O peão que chega ao fim vira a peça que você escolher.',
  setup: ctx => duel(ctx, { fen: new Chess().fen(), reps: {}, last: null }),
  action(s, pid, a) {
    if (a.t === 'quit') return quit(s, pid); if (s.turn !== pid) return NOT;
    const c = new Chess(s.fen); let m; try { m = c.move({ from: a.f, to: a.d, promotion: a.p || 'q' }); } catch { return 'Jogada não permitida'; }
    s.fen = c.fen(); s.last = [m.from, m.to]; const k = s.fen.split(' ').slice(0, 4).join(' '); s.reps[k] = (s.reps[k] || 0) + 1; s.turn = other(s, pid); s.check = c.inCheck();
    if (c.isCheckmate()) finish(s, [pid], 'Xeque-mate!'); else if (c.isDraw() || s.reps[k] >= 3) finish(s, [], 'Empate');
  },
  view(s, pid) { const c = new Chess(s.fen); return { order: s.order, last: s.last, check: s.check, bd: c.board().flat().map(x => x && x.color + x.type), mv: s.turn === pid ? c.moves({ verbose: true }).map(m => [m.from, m.to, m.promotion || '']) : [] }; },
  auto(s, pid) {
    if (s.turn !== pid) return; const c = new Chess(s.fen); let best = -1e9, b;
    for (const m of shuffle(c.moves({ verbose: true }))) { let v = (VAL[m.captured] || 0) + (m.promotion ? 8 : 0); c.move(m); if (c.isCheckmate()) v = 999; else { let w = 0; for (const r of c.moves()) { const x = r.match(/x([a-h][1-8])/); w = Math.max(w, (x ? VAL[c.get(x[1])?.type] || 1 : 0) + (r.includes('#') ? 500 : 0)); } v -= w; } c.undo(); if (v > best) { best = v; b = m; } }
    return { t: 'mv', f: b.from, d: b.to, p: b.promotion };
  },
  render(v, api) {
    const flip = v.order[1] === api.me, L = api.L, sq = i => 'abcdefgh'[i % 8] + (8 - (i >> 3)); if (v.turn !== api.me) L.s = L.pr = null;
    const to = v.mv.filter(m => m[0] === L.s).map(m => m[1]);
    const cells = range(64).map(n => { const i = flip ? 63 - n : n, q = sq(i), p = v.bd[i]; return `<button class="sq ${((i >> 3) + i) % 2 ? 'dk' : 'lt'} ${L.s === q ? 'sel' : ''} ${v.last?.includes(q) ? 'last' : ''} ${to.includes(q) ? 'to' : ''}" ${ui({ q })} aria-label="${q}">${p ? chess(p[1], p[0]) : ''}</button>`; }).join('');
    return `${api.vs(v.order, ['Brancas', 'Pretas'])}${v.check && !v.over ? '<p class="note">Xeque!</p>' : ''}<div class="board b8">${cells}</div>${L.pr ? `<div class="row">Promover para: ${['q', 'r', 'b', 'n'].map(p => `<button class="btn big" ${ui({ p })}>${chess(p, 'w')}</button>`).join('')}</div>` : ''}${api.quit(v)}`;
  },
  ui(m, api, v) { const L = api.L; if (m.p) { api.act({ t: 'mv', f: L.s, d: L.pr, p: m.p }); L.s = L.pr = null; return; } const h = v.mv.filter(x => x[0] === L.s && x[1] === m.q); if (h.length > 1) L.pr = m.q; else if (h.length) { api.act({ t: 'mv', f: L.s, d: m.q }); L.s = null; } else { L.pr = null; L.s = v.mv.some(x => x[0] === m.q) ? m.q : null; } },
};

// ── Damas (regras brasileiras) ── peças: 1/2 comuns, 3/4 damas
const own = (p, w) => p && (p - 1) % 2 === w;
export function damaMoves(b, w) {
  const caps = [], sim = [], D = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ok = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const jump = (bd, i, king, path, got) => {
    let any = false; const r = i >> 3, c = i % 8;
    for (const [dr, dc] of D) {
      let k = 1; if (king) while (ok(r + dr * k, c + dc * k) && !bd[(r + dr * k) * 8 + c + dc * k]) k++;
      const er = r + dr * k, ec = c + dc * k, e = er * 8 + ec; if (!ok(er, ec) || !own(bd[e], 1 - w) || got.includes(e)) continue;
      for (let j = 1; j <= (king ? 8 : 1); j++) { const tr = er + dr * j, tc = ec + dc * j, t = tr * 8 + tc; if (!ok(tr, tc) || bd[t]) break; any = true; jump(bd, t, king, [...path, t], [...got, e]); }
    }
    if (!any && got.length) caps.push({ path, got });
  };
  for (let i = 0; i < 64; i++) if (own(b[i], w)) {
    const king = b[i] > 2, bd = [...b]; bd[i] = 0; jump(bd, i, king, [i], []);
    for (const [dr, dc] of D) { if (!king && dr !== (w ? 1 : -1)) continue; for (let k = 1; k <= (king ? 7 : 1); k++) { const r = (i >> 3) + dr * k, c = i % 8 + dc * k; if (!ok(r, c) || b[r * 8 + c]) break; sim.push({ path: [i, r * 8 + c], got: [] }); } }
  }
  if (!caps.length) return sim; const m = Math.max(...caps.map(c => c.got.length)); return caps.filter(c => c.got.length === m);
}
const damas = {
  id: 'damas', name: 'Damas', emoji: '⚪', cat: 'Tabuleiro', min: 2, max: 2, desc: 'Regra brasileira: capturar é obrigatório.', rules: 'Ande na diagonal. Se puder capturar, é obrigatório, sempre pelo caminho que come mais peças. Quem chega do outro lado vira dama e anda quantas casas quiser.',
  setup: ctx => duel(ctx, { b: range(64).map(i => ((i >> 3) + i) % 2 ? i < 24 ? 2 : i >= 40 ? 1 : 0 : 0), idle: 0 }),
  action(s, pid, a) {
    if (a.t === 'quit') return quit(s, pid); if (s.turn !== pid) return NOT; const w = s.order.indexOf(pid);
    const m = damaMoves(s.b, w).find(x => x.path.join() === String(a.path)); if (!m) return 'Jogada não permitida';
    const f = m.path[0], d = m.path.at(-1), pc = s.b[f]; s.b[f] = 0; m.got.forEach(x => s.b[x] = 0); s.b[d] = pc < 3 && (d >> 3) === (w ? 7 : 0) ? pc + 2 : pc;
    s.last = [f, d]; s.idle = m.got.length || pc < 3 ? 0 : s.idle + 1; s.turn = other(s, pid);
    if (!damaMoves(s.b, 1 - w).length) finish(s, [pid], 'O adversário ficou sem jogadas'); else if (s.idle >= 40) finish(s, [], 'Empate: 20 lances de damas sem captura');
  },
  view: (s, pid) => ({ order: s.order, b: s.b, last: s.last, mv: s.turn === pid ? damaMoves(s.b, s.order.indexOf(pid)).map(m => m.path) : [] }),
  auto(s, pid) { if (s.turn !== pid) return; const w = s.order.indexOf(pid); let best = -99, r; for (const m of shuffle(damaMoves(s.b, w))) { const b = [...s.b]; const p = b[m.path[0]]; b[m.path[0]] = 0; m.got.forEach(x => b[x] = 0); b[m.path.at(-1)] = p; const v = m.got.length - (damaMoves(b, 1 - w)[0]?.got.length || 0); if (v > best) { best = v; r = m; } } return { t: 'mv', path: r.path }; },
  render(v, api) {
    const flip = v.order[1] === api.me, L = api.L; if (v.turn !== api.me) L.s = null; const from = new Set(v.mv.map(m => m[0])), to = v.mv.filter(m => m[0] === L.s).map(m => m.at(-1));
    return `${api.vs(v.order, ['Claras', 'Escuras'])}<div class="board b8">${range(64).map(n => { const i = flip ? 63 - n : n, p = v.b[i]; return `<button class="sq ${((i >> 3) + i) % 2 ? 'dk' : 'lt'} ${L.s === i ? 'sel' : ''} ${v.last?.includes(i) ? 'last' : ''} ${to.includes(i) ? 'to' : ''}" ${ui({ i })} aria-label="casa ${i + 1}">${p ? `<span class="man m${(p - 1) % 2} ${from.has(i) ? 'can' : ''}">${p > 2 ? '♛\uFE0E' : ''}</span>` : ''}</button>`; }).join('')}</div>${api.quit(v)}`;
  },
  ui(m, api, v) { const h = v.mv.find(x => x[0] === api.L.s && x.at(-1) === m.i); if (h) { api.act({ t: 'mv', path: h }); api.L.s = null; } else api.L.s = v.mv.some(x => x[0] === m.i) ? m.i : null; },
};

// ── Jogos de alinhar ──
const line = (b, cols, rows, n, i) => { const w = b[i], x = i % cols, y = (i / cols) | 0; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const l = [i]; for (const s of [1, -1]) for (let k = 1; ; k++) { const a = x + dx * k * s, c = y + dy * k * s; if (a < 0 || c < 0 || a >= cols || c >= rows || b[c * cols + a] !== w) break; l.push(c * cols + a); } if (l.length >= n) return l; } };
const velha = {
  id: 'velha', name: 'Jogo da Velha', emoji: '⭕', cat: 'Rapidinhos', min: 2, max: 2, desc: 'Melhor de várias: vence quem fizer 3 rodadas.', rules: 'Faça três em linha. Quem ganhar 3 rodadas primeiro vence a partida.',
  setup: ctx => duel(ctx, { b: Array(9).fill(null), score: zero(ctx.players), n: 0 }),
  action(s, pid, a, ctx) { if (s.turn !== pid || s.wait) return NOT; if (!(a.i in s.b) || s.b[a.i]) return 'Casa ocupada'; s.b[a.i] = pid; s.w = line(s.b, 3, 3, 3, a.i); s.turn = other(s, pid); if (s.w) { s.score[pid]++; if (s.score[pid] >= 3) return finish(s, [pid]); } if (s.w || s.b.every(Boolean)) { s.wait = ctx.now + 3200; s.msg = s.w ? `Ponto de ${ctx.name(pid)}` : 'Deu velha!'; s.ann = { n: s.n + 1, win: s.w ? [pid] : [], tie: 'Deu velha!' }; if (++s.n >= 15) finish(s, top(s.score), 'Fim das rodadas'); } },
  tick(s, ctx) { if (s.wait && ctx.now > s.wait) { s.wait = 0; s.w = null; s.msg = ''; s.b.fill(null); return true; } },
  auto(s, pid) { if (s.turn !== pid || s.wait) return; const f = range(9).filter(i => !s.b[i]); for (const w of [pid, other(s, pid)]) for (const i of f) { const b = [...s.b]; b[i] = w; if (line(b, 3, 3, 3, i)) return { i }; } return { i: s.b[4] ? pick(f) : 4 }; },
  render: (v, api) => `${api.vs(v.order, ['✕', '◯'])}<div class="board b3">${v.b.map((p, i) => `<button class="sq paper ${v.w?.includes(i) ? 'win' : ''}" ${act({ i })} aria-label="casa ${i + 1}">${p ? `<span class="xo x${v.order.indexOf(p)}">${p === v.order[0] ? '✕' : '◯'}</span>` : ''}</button>`).join('')}</div>`,
};
const lig4 = {
  id: 'lig4', name: 'Lig 4', emoji: '🔴', cat: 'Tabuleiro', min: 2, max: 2, desc: 'Solte as fichas e ligue quatro.', rules: 'Toque numa coluna para soltar a ficha. Ganha quem ligar quatro na horizontal, vertical ou diagonal.',
  setup: ctx => duel(ctx, { b: Array(42).fill(null) }),
  action(s, pid, a) { if (s.turn !== pid) return NOT; let r = 5; if (!(a.c >= 0 && a.c < 7)) return NOT; while (r >= 0 && s.b[r * 7 + a.c]) r--; if (r < 0) return 'Coluna cheia'; const i = r * 7 + a.c; s.b[i] = pid; s.last = i; s.w = line(s.b, 7, 6, 4, i); s.turn = other(s, pid); if (s.w) finish(s, [pid], 'Quatro em linha!'); else if (s.b.every(Boolean)) finish(s, [], 'Tabuleiro cheio: empate'); },
  auto(s, pid) { if (s.turn !== pid) return; const cs = range(7).filter(c => !s.b[c]), drop = (c, w) => { const b = [...s.b]; let r = 5; while (b[r * 7 + c]) r--; b[r * 7 + c] = w; return line(b, 7, 6, 4, r * 7 + c); }; for (const w of [pid, other(s, pid)]) for (const c of cs) if (drop(c, w)) return { c }; return { c: pick([...cs, ...cs.filter(c => c > 1 && c < 5)]) }; },
  render: (v, api) => `${api.vs(v.order, ['Vermelho', 'Amarelo'])}<div class="board c4">${v.b.map((p, i) => `<button class="hole ${v.w?.includes(i) ? 'win' : ''}" ${act({ c: i % 7 })} aria-label="coluna ${i % 7 + 1}">${p ? `<span class="disc d${v.order.indexOf(p)} ${v.last === i ? 'drop' : ''}"></span>` : ''}</button>`).join('')}</div>`,
};
const flips = (b, i, p) => { if (b[i]) return []; const r = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const l = []; let x = i % 8 + dx, y = (i >> 3) + dy; while (x >= 0 && y >= 0 && x < 8 && y < 8 && b[y * 8 + x] && b[y * 8 + x] !== p) { l.push(y * 8 + x); x += dx; y += dy; } if (l.length && x >= 0 && y >= 0 && x < 8 && y < 8 && b[y * 8 + x] === p) r.push(...l); } return r; };
const can = (b, p) => range(64).filter(i => flips(b, i, p).length);
const reversi = {
  id: 'reversi', name: 'Reversi (Othello)', emoji: '⚫', cat: 'Tabuleiro', min: 2, max: 2, desc: 'Cerque e vire as peças do outro.', rules: 'Coloque uma peça de modo a prender peças adversárias entre duas suas: todas viram. Os cantos valem ouro. Ganha quem tiver mais peças no fim.',
  setup: ctx => { const s = duel(ctx, { b: Array(64).fill(null) }); const [a, b] = s.order; s.b[27] = s.b[36] = b; s.b[28] = s.b[35] = a; s.score = { [a]: 2, [b]: 2 }; return s; },
  action(s, pid, a) { if (s.turn !== pid) return NOT; const f = flips(s.b, a.i, pid); if (!f.length) return 'Aí não vira nenhuma peça'; [...f, a.i].forEach(i => s.b[i] = pid); s.last = a.i; for (const p of s.order) s.score[p] = s.b.filter(x => x === p).length; const o = other(s, pid); s.msg = ''; if (can(s.b, o).length) s.turn = o; else if (can(s.b, pid).length) s.msg = 'Sem jogada para o adversário: joga de novo'; else finish(s, s.score[pid] === s.score[o] ? [] : top(s.score)); },
  view: (s, pid) => ({ order: s.order, b: s.b, last: s.last, mv: s.turn === pid ? can(s.b, pid) : [] }),
  auto(s, pid) { if (s.turn !== pid) return; const w = i => { const x = i % 8, y = i >> 3, e = v => v === 0 || v === 7, n = v => v === 1 || v === 6; return flips(s.b, i, pid).length + (e(x) && e(y) ? 50 : n(x) && (e(y) || n(y)) || e(x) && n(y) ? -20 : e(x) || e(y) ? 5 : 0); }; return { i: can(s.b, pid).sort((a, b) => w(b) - w(a))[0] }; },
  render: (v, api) => `${api.vs(v.order, ['Pretas', 'Brancas'])}<div class="board b8 green">${v.b.map((p, i) => `<button class="sq ${v.mv.includes(i) ? 'to' : ''} ${v.last === i ? 'last' : ''}" ${act({ i })} aria-label="casa ${i + 1}">${p ? `<span class="stone s${v.order.indexOf(p)}"></span>` : ''}</button>`).join('')}</div>`,
};

// ── Pontinhos ── linhas: h[r*N+c] (N+1 fileiras), v[r*(N+1)+c]
const pontinhos = {
  id: 'pontinhos', name: 'Pontinhos', emoji: '🔲', cat: 'Rapidinhos', min: 2, max: 4, desc: 'Feche quadradinhos e jogue de novo.', rules: 'Na sua vez, ligue dois pontos. Quem fecha um quadrado marca ponto e joga outra vez.',
  options: [{ k: 'n', label: 'Tamanho', type: 'select', ch: [[4, '4 × 4'], [5, '5 × 5'], [6, '6 × 6']], def: 5 }],
  setup(ctx) { const n = +ctx.opts.n, order = shuffle(ctx.players); return { n, order, turn: order[0], score: zero(order), h: Array(n * (n + 1)).fill(0), v: Array(n * (n + 1)).fill(0), box: Array(n * n).fill(null) }; },
  full(s, i) { const n = s.n, r = (i / n) | 0, c = i % n; return !!s.h[i] + !!s.h[i + n] + !!s.v[r * (n + 1) + c] + !!s.v[r * (n + 1) + c + 1]; },
  action(s, pid, a) { if (s.turn !== pid) return NOT; const l = a.k === 'h' ? s.h : s.v; if (!(a.i in l) || l[a.i]) return 'Linha já marcada'; l[a.i] = pid; s.last = a.k + a.i; let g = 0; s.box.forEach((b, i) => { if (!b && pontinhos.full(s, i) === 4) { s.box[i] = pid; g++; } }); s.score[pid] += g; if (!g) s.turn = after(s, pid); if (s.box.every(Boolean)) finish(s, top(s.score)); },
  auto(s, pid) { if (s.turn !== pid) return; const all = shuffle([...range(s.h.length).filter(i => !s.h[i]).map(i => ({ k: 'h', i })), ...range(s.v.length).filter(i => !s.v[i]).map(i => ({ k: 'v', i }))]); let safe; for (const m of all) { const t = structuredClone(s); (m.k === 'h' ? t.h : t.v)[m.i] = 1; const f = s.box.map((b, i) => b ? 0 : pontinhos.full(t, i)); if (f.includes(4)) return m; const g = f.some((x, i) => x === 3 && pontinhos.full(s, i) < 3); if (!g) safe ||= m; } return safe || all[0]; },
  render(v, api) {
    const n = v.n, c = []; const all = [...new Set([...v.order, ...v.box.filter(Boolean), ...v.h.filter(Boolean), ...v.v.filter(Boolean)])].sort(), col = p => `var(--p${all.indexOf(p) % 8})`;
    for (let r = 0; r <= n; r++) { for (let x = 0; x <= n; x++) { c.push('<i class="dot"></i>'); if (x < n) { const i = r * n + x, o = v.h[i]; c.push(`<button class="ln h ${v.last === 'h' + i ? 'new' : ''}" style="${o ? '--c:' + col(o) : ''}" ${act({ k: 'h', i })} aria-label="linha horizontal"></button>`); } } if (r < n) for (let x = 0; x <= n; x++) { const i = r * (n + 1) + x, o = v.v[i]; c.push(`<button class="ln v ${v.last === 'v' + i ? 'new' : ''}" style="${o ? '--c:' + col(o) : ''}" ${act({ k: 'v', i })} aria-label="linha vertical"></button>`); if (x < n) { const b = v.box[r * n + x]; c.push(`<i class="bx" style="${b ? '--c:' + col(b) : ''}">${b ? api.av(b) : ''}</i>`); } } }
    return `<div class="board dots" style="grid-template-columns:repeat(${n},minmax(14px,1fr) 5fr) minmax(14px,1fr)">${c.join('')}</div>`;
  },
};

// ── Batalha naval ──
const FLEET = [5, 4, 3, 3, 2], FN = ['Porta-aviões', 'Encouraçado', 'Cruzador', 'Submarino', 'Destróier'];
const cellsOf = (i, len, v) => { const x = i % 10, y = (i / 10) | 0; if ((v ? y : x) + len > 10) return null; return range(len).map(k => i + k * (v ? 10 : 1)); };
export const randomFleet = () => { const r = []; for (const l of FLEET) for (;;) { const c = cellsOf(rnd(100), l, rnd(2)); if (c && !c.some(x => r.flat().includes(x))) { r.push(c); break; } } return r; };
const batalha = {
  id: 'batalha', name: 'Batalha Naval', emoji: '🚢', cat: 'Tabuleiro', min: 2, max: 2, desc: 'Esconda a frota e afunde a do rival.', rules: 'Posicione cinco navios. Depois, um tiro por vez; se acertar, atira de novo. Ganha quem afundar tudo primeiro.',
  setup: ctx => duel(ctx, { turn: null, ships: {}, shots: Object.fromEntries(ctx.players.map(p => [p, []])) }),
  action(s, pid, a) {
    if (!s.order.includes(pid)) return 'Você está assistindo';
    if (a.t === 'ships') { if (s.ships[pid]) return 'Frota já pronta'; const f = a.f; if (!Array.isArray(f) || f.length !== 5 || new Set(f.flat()).size !== 17 || !f.every((c, i) => c.length === FLEET[i] && [0, 1].some(v => cellsOf(c[0], FLEET[i], v)?.join() === c.join()))) return 'Posição inválida'; s.ships[pid] = f; if (Object.keys(s.ships).length === 2) s.turn = s.order[0]; return; }
    if (s.turn !== pid) return NOT; const o = other(s, pid), sh = s.shots[pid]; if (!Number.isInteger(a.i) || a.i < 0 || a.i > 99 || sh.includes(a.i)) return 'Você já atirou aí';
    sh.push(a.i); const hit = s.ships[o].find(c => c.includes(a.i)); if (!hit) { s.turn = o; s.msg = '💦 Água!'; } else if (hit.every(x => sh.includes(x))) { s.msg = `💥 ${FN[s.ships[o].indexOf(hit)]} afundado!`; if (s.ships[o].flat().every(x => sh.includes(x))) finish(s, [pid], 'Frota inteira no fundo do mar'); } else s.msg = '🔥 Fogo!';
  },
  view(s, pid) { const me = s.order.includes(pid) ? pid : s.order[0], o = other(s, me), mk = (sh, f) => Object.fromEntries(sh.map(i => { const c = f?.find(c => c.includes(i)); return [i, c ? c.every(x => sh.includes(x)) ? 's' : 'h' : 'w']; })); return { order: s.order, me, o, mine: me === pid || s.over ? s.ships[me]?.flat() : [], ready: !!s.ships[me], oready: !!s.ships[o], theirs: s.over ? s.ships[o]?.flat() : [], out: mk(s.shots[me], s.ships[o]), inn: mk(s.shots[o], s.ships[me]) }; },
  auto(s, pid) { if (!s.ships[pid]) return { t: 'ships', f: randomFleet() }; if (s.turn !== pid) return; const o = other(s, pid), sh = s.shots[pid], live = sh.filter(i => { const c = s.ships[o].find(c => c.includes(i)); return c && !c.every(x => sh.includes(x)); }), nb = live.flatMap(i => [i % 10 && i - 1, i % 10 < 9 && i + 1, i - 10, i + 10]).filter(i => i !== false && i >= 0 && i < 100 && !sh.includes(i)); return { i: nb.length ? pick(nb) : pick(range(100).filter(i => !sh.includes(i))) }; },
  render(v, api) {
    const L = api.L, IC = { w: '•', h: '🔥', s: '💥' }, grid = (ships, marks, f, cls = '') => `<div class="board sea ${cls}">${range(100).map(i => `<button class="sq ${ships?.includes(i) ? 'ship' : ''} ${marks?.[i] || ''}" ${f(i)} aria-label="${'ABCDEFGHIJ'[(i / 10) | 0]}${i % 10 + 1}">${IC[marks?.[i]] || ''}</button>`).join('')}</div>`;
    if (!v.ready && v.me === api.me) { L.f ||= randomFleet(); const k = L.f.length; return `<p class="note">${k < 5 ? `Toque onde começa: <b>${FN[k]}</b> (${FLEET[k]} casas, ${L.v ? 'vertical' : 'horizontal'})` : 'Gostou da posição?'}</p>${grid(L.f.flat(), null, i => ui({ i }))}<div class="row"><button class="btn" ${ui({ r: 1 })}>🎲 Sortear</button><button class="btn" ${ui({ c: 1 })}>Montar do zero</button>${k < 5 ? `<button class="btn" ${ui({ v: 1 })}>↻ Girar</button>` : `<button class="btn pri" ${act({ t: 'ships', f: L.f })}>Pronto!</button>`}</div>`; }
    if (!v.ready || !v.oready) return `<p class="note">Esperando ${esc(api.name(v.ready ? v.o : v.me))} posicionar a frota…</p>${grid(v.mine, null, () => '')}`;
    return `<div class="two"><section><h3>Mar de ${esc(api.name(v.o))}</h3>${grid(v.theirs, v.out, i => v.turn === api.me ? act({ i }) : '')}</section><section><h3>${v.me === api.me ? 'Sua frota' : 'Mar de ' + esc(api.name(v.me))}</h3>${grid(v.mine, v.inn, () => '', 'mini')}</section></div>`;
  },
  ui(m, api) { const L = api.L; if (m.r) L.f = randomFleet(); else if (m.c) L.f = []; else if (m.v) L.v = !L.v; else if (L.f.length < 5) { const c = cellsOf(m.i, FLEET[L.f.length], L.v); if (!c || c.some(x => L.f.flat().includes(x))) return api.toast('Não cabe aí'); L.f.push(c); } },
};

// ── Ludo ──
// último dado da mesa em grande, com o nome de quem rolou; na legenda fica o último número de cada um
const rolou = (v, api) => v.who && v.die ? `<div class="row rolou">${api.die(v.die, v.cnt)}<b>${v.who === api.me ? 'Você' : esc(api.name(v.who))} tirou ${v.die}</b></div>` : '';
const mini = (v, api) => p => v.last?.[p] ? api.die(v.last[p][0], 'm' + v.last[p][1]) : '';
const anota = (s, pid) => { s.who = pid; s.cnt = (s.cnt || 0) + 1; (s.last ||= {})[pid] = [s.die, s.cnt]; };
// anda casa por casa só na tela de quem vê; o estado da partida já está no destino
const anda = (v, api) => {
  const L = api.L, n = v.mv?.n || 0, calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (L.n !== undefined && n === L.n + 1 && !calm) {
    clearInterval(L.iv); const { p, k, a, b } = v.mv; L.from = L.last; const junto = v.mv.auto; L.w = { p, k, at: junto ? a : a < 0 ? 0 : a + 1, b, hold: junto ? 3 : 0 }; // jogada automática: dá tempo de ver o dado antes de andar
    L.iv = setInterval(() => { if (api.L !== L || !L.w) return clearInterval(L.iv); if (L.w.hold > 1) return L.w.hold--; L.w.hold = 0; if (L.w.at < L.w.b) L.w.at++; else { L.w = null; clearInterval(L.iv); } api.redraw(); }, 210);
  } else if (n !== L.n) { clearInterval(L.iv); L.w = null; }
  L.n = n; L.last = v.pc; if (!L.w) return v.pc;
  const pc = { ...v.pc }; for (const p in pc) pc[p] = [...(L.from[p] || pc[p])]; if (pc[L.w.p]) pc[L.w.p][L.w.k] = L.w.at; return pc;
};
const seg = (r, c, dr, dc, n) => range(n).map(k => [r + dr * k, c + dc * k]);
const PATH = [...seg(6, 1, 0, 1, 5), ...seg(5, 6, -1, 0, 6), [0, 7], ...seg(0, 8, 1, 0, 6), ...seg(6, 9, 0, 1, 6), [7, 14], ...seg(8, 14, 0, -1, 6), ...seg(9, 8, 1, 0, 6), [14, 7], ...seg(14, 6, -1, 0, 6), ...seg(8, 5, 0, -1, 6), [7, 0], [6, 0]];
const HOME = [seg(7, 1, 0, 1, 6), seg(1, 7, 1, 0, 6), seg(7, 13, 0, -1, 6), seg(13, 7, -1, 0, 6)], BASE = [[0, 0], [0, 9], [9, 9], [9, 0]];
const SAFE = new Set(range(4).flatMap(c => [c * 13, (c * 13 + 8) % 52])), absol = (c, p) => (p + c * 13) % 52;
const ludoCan = (s, pid) => range(4).filter(k => { const p = s.pc[pid][k]; return p < 0 ? s.die === 6 : p + s.die <= 56; });
// lugar do j-ésimo de n peões que chegaram, em % do centro 3x3: sempre dentro do triângulo da própria cor
const chegou = (c, n, j) => {
  const v = c % 2, h = n === 1 ? 26 : n === 2 ? 22 : 18.5, w = h * .86, k = v ? 20 : 21; // d: distância da borda; l: desvio do meio
  const [d, l] = n === 1 ? [17, 0] : n === 2 ? [v ? 13 : 11.5, (j ? 1 : -1) * (v ? 10.5 : 11.5)] : [v ? [11, 0] : [10, 0], v ? [31, 0] : [29, 0], [v ? 11 : 10, -k], [v ? 11 : 10, k]][j], e = c > 1 ? 100 - d : d;
  return `style="left:${(v ? 50 + l : e) - w / 2}%;top:${(v ? e : 50 + l) - h / 2}%;width:${w}%;height:${h}%"`;
};
const PEAO = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1.500a6 6 0 0 1 3.700 10.700c.5 4.300 2 7.300 4.600 9.800.9.900.7 4.500-.8 4.500h-15c-1.500 0-1.700-3.600-.8-4.500 2.600-2.500 4.100-5.500 4.600-9.800A6 6 0 0 1 12 1.500z"/><ellipse cx="9.800" cy="5.600" rx="1.700" ry="2.200" transform="rotate(25 9.800 5.600)"/></svg>';
const ludo = {
  id: 'ludo',
  drop(s, pid, ctx, was) { if (was) { s.rolled = false; s.six = 0; } }, name: 'Ludo', emoji: '🎲', cat: 'Tabuleiro', min: 2, max: 4, desc: 'Leve os peões para casa.', rules: 'Todos os peões começam na base. Só com 6 você tira um peão, e joga de novo. Se só houver uma jogada possível, o peão anda sozinho. Cair em cima do adversário manda ele de volta (menos nas casas com estrela). Precisa do número exato para chegar ao centro.',
  options: [{ k: 'n', label: 'Peões para ganhar', type: 'select', ch: [[1, '1 (rápido)'], [2, '2 (médio)'], [4, '4 (completo)']], def: 2 }],
  setup(ctx) { const order = shuffle(ctx.players), cs = order.length === 2 ? [0, 2] : [0, 1, 2, 3]; return { order, base6: 1, turn: order[0], n: +ctx.opts.n, col: Object.fromEntries(order.map((p, i) => [p, cs[i]])), pc: Object.fromEntries(order.map(p => [p, [-1, -1, -1, -1]])), die: 0, six: 0 }; },
  action(s, pid, a, ctx) {
    if (s.turn !== pid) return NOT; const pass = () => { s.turn = after(s, pid); s.six = 0; }; let auto = false;
    if (a.t === 'roll') { if (s.rolled) return 'Escolha um peão'; s.die = 1 + rnd(6); anota(s, pid); s.six = s.die === 6 ? s.six + 1 : 0; if (s.six === 3) { s.msg = 'Três 6 seguidos: perdeu a vez'; return pass(); } s.msg = ''; const c = ludoCan(s, pid);
      if (!c.length) { s.msg = s.pc[pid].every(p => p < 0) ? 'Precisa de 6 para sair da base' : 'Sem jogada'; if (s.die !== 6) pass(); return; }
      if (new Set(c.map(k => s.pc[pid][k])).size > 1) { s.rolled = true; return; }
      a = { k: c[0] }; auto = true; // sem escolha de verdade: anda direto
    } else if (!s.rolled || !ludoCan(s, pid).includes(a.k)) return s.rolled ? 'Esse peão não pode andar' : 'Role o dado primeiro';
    const c = s.col[pid], p = s.pc[pid], was = p[a.k]; p[a.k] = was < 0 ? 0 : was + s.die; s.mv = { n: (s.mv?.n || 0) + 1, p: pid, k: a.k, a: was, b: p[a.k], auto }; s.wait = ctx.now + 210 * (was < 0 ? 2 : s.die + 1) + (auto ? 630 : 0); s.rolled = false; let extra = s.die === 6 || p[a.k] === 56;
    if (p[a.k] <= 50 && !SAFE.has(absol(c, p[a.k]))) for (const o of s.order) if (o !== pid) s.pc[o].forEach((q, j) => { if (q >= 0 && q <= 50 && absol(s.col[o], q) === absol(c, p[a.k])) { s.pc[o][j] = -1; s.msg = '💥 Mandou para a base!'; extra = true; } });
    if (p.filter(x => x === 56).length >= s.n) return finish(s, [pid], 'Peões em casa!'); if (!extra) pass();
  },
  auto(s, pid, ctx) { if (s.turn !== pid || ctx.now < s.wait) return; /* o robô espera o peão acabar de andar */ if (!s.rolled) return { t: 'roll' }; const c = ludoCan(s, pid); return { k: c.sort((a, b) => s.pc[pid][b] - s.pc[pid][a])[0] }; },
  render(v, api) {
    const pc = anda(v, api), w = api.L.w, g = Array(225).fill(''), cls = Array(225).fill('off'), at = {}, casa = range(4).map(() => Array(4).fill('')); PATH.forEach(([r, c], i) => cls[r * 15 + c] = SAFE.has(i) ? (i % 13 ? 'safe' : 'safe l' + i / 13) : 'pt'); HOME.forEach((h, k) => h.slice(0, 5).forEach(([r, c]) => cls[r * 15 + c] = 'l' + k)); const fim = [[], [], [], []], pode = v.turn === api.me && v.rolled ? ludoCan(v, api.me) : [];
    for (const p of v.order) pc[p].forEach((q, k) => { const c = v.col[p]; let r; if (q < 0 || q === 56) r = null; else if (q > 50) r = HOME[c][q - 51]; else r = PATH[absol(c, q)]; const can = p === api.me && pode.includes(k), b = `<button class="pawn l${c} ${w?.p === p && w.k === k && !w.hold ? 'walk' : can ? 'can' : ''}" ${q === 56 ? chegou(c, pc[p].filter(x => x === 56).length, fim[c].length) : ''} ${can ? act({ k }) : ''} aria-label="peão ${k + 1}">${PEAO}</button>`; if (r) (at[r[0] * 15 + r[1]] ||= []).push(b); else if (q === 56) fim[c].push(b); else casa[c][k] = b; });
    // cada canto 6x6 é um quadrado só, com um lugar por peão; as casas do caminho preenchem o resto da grade
    const cantos = BASE.map(([r, c], k) => `<div class="base l${k}" style="grid-area:${r + 1}/${c + 1}/span 6/span 6">${casa[k].map(b => `<span>${b}</span>`).join('')}</div>`).join('') + `<div class="goal">${fim.flat().join('')}</div>`, livre = i => { const r = i / 15 | 0, c = i % 15, m = n => n > 5 && n < 9; return m(r) === m(c); };
    return `${api.legend(v.order, p => `var(--l${v.col[p]})`, mini(v, api))}<div class="board ludo">${cantos}${g.map((_, i) => livre(i) ? '' : `<i class="${cls[i]} ${at[i]?.length > 1 ? 'many' : ''}">${(at[i] || []).join('')}</i>`).join('')}</div>${rolou(v, api)}<div class="row">${v.turn === api.me ? v.rolled ? '<b>Toque no peão que vai andar</b>' : `<button class="btn pri big" ${w ? 'disabled' : ''} ${act({ t: 'roll' })}>Rolar o dado</button>` : ''}</div>`;
  },
};

// ── Cobras e escadas ──
const JUMP = { 4: 25, 9: 31, 20: 42, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91, 17: 7, 54: 34, 62: 19, 64: 46, 87: 24, 93: 73, 95: 75, 98: 79 };
const xy = n => { n--; const r = (n / 10) | 0, c = r % 2 ? 9 - n % 10 : n % 10; return [c * 10 + 5, 95 - r * 10]; };
const cobras = {
  id: 'cobras', name: 'Cobras e Escadas', emoji: '🐍', cat: 'Tabuleiro', min: 2, max: 8, desc: 'Pura sorte: ótimo para as crianças.', rules: 'Role o dado e ande. Escada sobe, cobra desce. Com 6 joga de novo. Ganha quem chegar à casa 100 primeiro.',
  setup(ctx) { const order = shuffle(ctx.players); return { order, turn: order[0], pos: zero(order), die: 0, cnt: 0 }; },
  action(s, pid) { if (s.turn !== pid) return NOT; s.die = 1 + rnd(6); anota(s, pid); let n = s.pos[pid] + s.die; s.msg = ''; if (n > 100) n = 200 - n; if (JUMP[n]) { s.msg = JUMP[n] > n ? `🪜 Subiu do ${n} ao ${JUMP[n]}!` : `🐍 Escorregou do ${n} ao ${JUMP[n]}!`; n = JUMP[n]; } s.pos[pid] = n; if (n === 100) return finish(s, [pid], 'Chegou à casa 100!'); if (s.die !== 6) s.turn = after(s, pid); },
  auto: (s, pid) => s.turn === pid ? { t: 'roll' } : null,
  render(v, api) {
    const lines = Object.entries(JUMP).map(([a, b]) => { const [x, y] = xy(+a), [X, Y] = xy(b); if (b > a) { const d = Math.hypot(X - x, Y - y), nx = -(Y - y) / d * 1.6, ny = (X - x) / d * 1.6, n = Math.round(d / 5); return `<g stroke="#8a5a2b" stroke-width=".9" stroke-linecap="round"><path d="M${x + nx} ${y + ny}L${X + nx} ${Y + ny}M${x - nx} ${y - ny}L${X - nx} ${Y - ny}${range(n - 1).map(i => { const t = (i + 1) / n, cx = x + (X - x) * t, cy = y + (Y - y) * t; return `M${cx + nx} ${cy + ny}L${cx - nx} ${cy - ny}`; }).join('')}"/></g>`; } const mx = (x + X) / 2, my = (y + Y) / 2; return `<path d="M${X} ${Y}Q${X + 9} ${(Y + my) / 2} ${mx} ${my}T${x} ${y}" fill="none" stroke="#3f8f4f" stroke-width="2.2" stroke-linecap="round" opacity=".85"/><circle cx="${x}" cy="${y}" r="2" fill="#2c6b39"/><circle cx="${x - .7}" cy="${y - .5}" r=".45" fill="#fff"/><circle cx="${x + .7}" cy="${y - .5}" r=".45" fill="#fff"/>`; }).join('');
    const cells = range(100).map(i => { const [x, y] = xy(i + 1); return `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${((x + y) / 10 | 0) % 2 ? '#fbeecb' : '#f3d99a'}"/><text x="${x - 4.4}" y="${y - 2.3}" font-size="2.4" fill="#7a5a2a">${i + 1}</text>`; }).join('');
    const pawns = v.order.map((p, i) => { const n = v.pos[p]; if (!n) return ''; const [x, y] = xy(n), m = v.order.filter(q => v.pos[q] === n), k = m.indexOf(p); return `<circle class="mvp" style="transform:translate(${x + (k % 3 - 1) * 2.2 * (m.length > 1)}px,${y + 1 + (k / 3 | 0) * 2}px)" r="2.3" fill="var(--p${i})" stroke="#fff" stroke-width=".6"/>`; }).join('');
    return `${api.legend(v.order, (p, i) => `var(--p${i})`, p => `${v.pos[p] || 'saída'} ${mini(v, api)(p)}`)}<svg class="board" viewBox="0 0 100 100" role="img" aria-label="Tabuleiro de cobras e escadas">${cells}${lines}${pawns}</svg>${rolou(v, api)}<div class="row">${v.turn === api.me ? `<button class="btn pri big" ${act({ t: 'roll' })}>Rolar o dado</button>` : ''}</div>`;
  },
};
export default [xadrez, damas, lig4, reversi, batalha, ludo, cobras, velha, pontinhos];

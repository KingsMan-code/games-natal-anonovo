// Joga todos os jogos com robôs, várias vezes, conferindo que terminam, não vazam erro e desenham a tela.
// npm test
import { LIST } from '../js/games/index.js';
import { defaults, esc, norm, award, ranking, dropFrom } from '../js/util.js';
import { damaMoves } from '../js/games/tabuleiro.js';
import { mark } from '../js/games/palavras.js';
import { handWin } from '../js/games/cartas.js';
import assert from 'node:assert';
assert.equal(mark('ARARA', 'AMARA'), 'gxggg'); assert.equal(mark('SALSA', 'MASSA'), 'ygxgg');
assert.deepEqual([[0, 0], [0, 1], [-1, 1], [0, -1], [0, 1, -1], [-1, -1, -1], [1, 0, 0], [-1], [-1, -1]].map(handWin), [0, null, 1, 0, 0, -1, 0, null, null]);
{ const b = Array(64).fill(0); b[42] = 1; b[33] = 2; b[17] = 2; b[35] = 2; const m = damaMoves(b, 0); assert(m.length === 1 && m[0].got.length === 2, 'lei da maioria'); }
{ const b = Array(64).fill(0); b[56] = 3; b[35] = 2; assert.equal(damaMoves(b, 0).length, 4, 'dama voadora'); }
assert.equal(norm('Um Pão de Queijo'), 'paodequeijo');
assert.deepEqual(award({ over: { win: ['a'] }, score: { a: 9, b: 5, c: 5, d: 1, e: 0 } }, ['a', 'b', 'c', 'd', 'e']), { a: 10, b: 6, c: 6, d: 1, e: 1 });
assert.deepEqual(award({ over: { win: ['a', 'b'] } }, ['a', 'b', 'c']), { a: 10, b: 10, c: 1 });
{ const r = ranking([{ name: 'X', pts: { a: 10, b: 1 } }, { name: 'Y', pts: { a: 1, b: 10 } }, { name: 'Y', pts: { b: 7 } }], [{ id: 'a' }, { id: 'b' }, { id: 'r', bot: 1 }]); assert.deepEqual(r.map(p => [p.id, p.pts, p.wins, p.best.name]), [['b', 18, 2, 'Y'], ['a', 11, 1, 'X']]); }
{ // Ludo: ninguém sai da base sem 6, e o dado é justo
  const g = LIST.find(x => x.id === 'ludo'), c = Array(7).fill(0); let same = 0, tot = 0, prev;
  for (let k = 0; k < 3000; k++) { const ctx = { now: 0, players: ['p1', 'p2', 'p3', 'p4'], opts: { n: 2 }, name: x => x }, s = g.setup(ctx); assert(Object.values(s.pc).flat().every(x => x === -1)); for (let i = 0; i < 4; i++) { const p = s.turn, out = s.pc[p][0] >= 0; g.action(s, p, { t: 'roll' }, ctx); c[s.die]++; if (prev) { tot++; same += prev === s.die; } prev = s.die; if (!out) { assert(!s.rolled); assert.equal(s.pc[p][0], s.die === 6 ? 0 : -1); if (s.die === 6) assert.equal(s.turn, p); } else if (s.rolled) g.action(s, p, { k: 0 }, ctx); } }
  // d = número que o dado tem de dar
  const ctx = { now: 1000, players: ['a', 'b'], opts: { n: 2 }, name: x => x }, tira = (pc, d, mais = {}) => { for (;;) { const s = g.setup(ctx); Object.assign(s, { order: ['a', 'b'], turn: 'a', col: { a: 0, b: 2 }, pc: structuredClone(pc) }, mais); g.action(s, 'a', { t: 'roll' }, ctx); if (s.die === d) return s; } }, N = [-1, -1, -1, -1];
  let s = tira({ a: [5, -1, -1, -1], b: N }, 3); assert.deepEqual([s.pc.a[0], s.rolled || false, s.turn, s.mv.a, s.mv.b, s.last.a[0]], [8, false, 'b', 5, 8, 3], 'um só peão anda sozinho');
  assert.equal(g.auto({ ...s, turn: 'b' }, 'b', ctx), undefined, 'robô espera o peão andar'); assert(g.auto(s, 'b', { ...ctx, now: 9000 }));
  s = tira({ a: [5, 5, -1, -1], b: N }, 2); assert.deepEqual(s.pc.a, [7, 5, -1, -1], 'peões juntos: tanto faz');
  s = tira({ a: [5, 9, -1, -1], b: N }, 3); assert.deepEqual([s.pc.a, s.rolled, s.turn], [[5, 9, -1, -1], true, 'a'], 'duas opções: espera a escolha');
  { const v = structuredClone(s), h = g.render(v, { me: 'a', L: {}, name: x => x, legend: () => '', die: () => '' }); assert.equal(h.match(/ can"/g).length, 2, 'só destaca quem pode andar'); }
  assert.equal(typeof g.action(s, 'a', { k: 2 }, ctx), 'string'); assert(!g.action(s, 'a', { k: 1 }, ctx)); assert.deepEqual([s.pc.a, s.turn], [[5, 12, -1, -1], 'b']);
  s = tira({ a: [5, -1, -1, -1], b: N }, 6); assert(s.rolled, 'com 6, andar ou tirar da base é escolha');
  s = tira({ a: [53, -1, -1, -1], b: N }, 3); assert.deepEqual([s.pc.a[0], s.turn, s.over], [56, 'a', undefined], 'chegou: joga de novo'); s = tira({ a: [53, -1, -1, -1], b: N }, 4); assert.deepEqual([s.pc.a[0], s.turn], [53, 'b'], 'número exato');
  s = tira({ a: [53, 56, -1, -1], b: N }, 3); assert.deepEqual(s.over.win, ['a']);
  s = tira({ a: [5, -1, -1, -1], b: [35, -1, -1, -1] }, 4); assert.deepEqual([s.pc.a[0], s.pc.b[0], s.turn], [9, -1, 'a'], 'captura na jogada automática');
  s = tira({ a: N, b: N }, 6, { six: 2 }); assert.deepEqual([s.pc.a, s.turn], [N, 'b'], 'três 6 perdem a vez');
  s = tira({ a: [5, 9, -1, -1], b: N }, 3); delete s.wait; delete s.mv; s.pc.a = [5, -1, -1, -1]; assert(!g.action(s, 'a', { k: 0 }, ctx)); assert.equal(s.pc.a[0], 8, 'partida salva à espera da escolha continua');
  if (!process.argv[2] || process.argv[2] === 'ludo' ) console.log('dado do Ludo, vezes de 1 a 6:', c.slice(1).join(' '), '| repetiu o anterior:', (same / tot * 100).toFixed(1) + '%'); assert(c.slice(1).every(n => Math.abs(n - 2000) < 220));
}
const api = (v, me, host) => ({ me, host, L: {}, name: p => 'N' + p, av: () => '', pic: c => esc(c.w), act() {}, toast() {}, vs: () => '', legend: () => '', quit: () => '', die: () => '', pad: () => '', still: () => '' });
const only = process.argv[2] === 'queda' ? 0 : process.argv[2]; let bad = 0; console.log(LIST.length, 'jogos;', new Set(LIST.map(g => g.id)).size, 'ids');
for (const g of LIST) {
  if (only && g.id !== only) continue; const t0 = Date.now(); let ends = 0, steps = 0, errs = {}; const N = g.id === 'xadrez' ? 1 : 8;
  for (let k = 0; k < N; k++) {
    const n = g.id === 'truco' ? [2, 4][k % 2] : Math.min(g.max, g.min + k % 5 + (process.argv.includes('queda') ? 1 : 0)), players = Array.from({ length: n }, (_, i) => 'p' + (i + 1)), opts = defaults(g); if (g.id === 'imagem' || g.id === 'mimica') { if (k % 2 && g.id === 'imagem') opts.mode = 'mix'; if (n >= 4) opts.teams = 2; }
    const ctx = { now: 1e12, players, opts, photos: k % 2 ? [{ id: 'f1', name: 'Tia <b>Maria' }] : [], host: 'p1', name: p => 'N' + p };
    let s = g.setup(ctx); assert(typeof s === 'object', g.id + ': ' + s); const lim = g.id === 'xadrez' ? 60 : 6000;
    for (let i = 0; i < lim && !s.over; i++) {
      if (process.argv.includes('queda') && i === 3 + k * 2) { const at = s.turn || s.drawer, q = s.order.filter(x => x !== 'p1'), p = !(k % 3) && q.includes(at) ? at : q[k % q.length]; /* p1 é o anfitrião: a sala vive no aparelho dele */ dropFrom(g, s, p, ctx); players.splice(players.indexOf(p), 1); if (s.over) break; }
      ctx.now += 700; g.tick?.(s, ctx); if (s.over) break; g.inkOwner?.(s);
      for (const p of players) {
        let a = g.auto?.(s, p, ctx);
        if (!g.auto) a = human(g.id, s, p); else if (s.show && p === 'p1' && ['eununca', 'provavel'].includes(g.id)) a = { t: 'next' }; if (!a) continue; s = structuredClone(s); const e = g.action(s, p, a, ctx); steps++; if (typeof e === 'string') errs[e] = (errs[e] || 0) + 1; if (s.over) break;
      }
      for (const p of i % 7 ? [players[i % players.length]] : [...players, 'espectador']) { const v = JSON.parse(JSON.stringify({ over: s.over, turn: s.turn, score: s.score, deadline: s.deadline, msg: s.msg, ...(g.view ? g.view(s, p, ctx) : s) })); const h = g.render(v, api(v, p, p === 'p1')); if (/undefined|NaN|\[object|<b>Maria/.test(h)) { console.log('  HTML suspeito', g.id, h.match(/.{60}(undefined|NaN|\[object|<b>Maria).{30}/)?.[0]); bad++; i = lim; break; } }
    }
    if (s.over) { ends++; const v = JSON.parse(JSON.stringify({ over: s.over, score: s.score, ...(g.view ? g.view(s, 'p1', ctx) : s) })); g.render(v, api(v, 'p1')); }
  }
  const ok = g.id === 'xadrez' || ends === N; if (!ok) bad++; console.log(ok ? 'ok  ' : 'RUIM', g.id, `${ends}/${N} terminaram, ${steps} jogadas, ${Date.now() - t0}ms`, Object.keys(errs).length ? errs : '');
}
function human(id, s, p) {
  if (id === 'imagem' || id === 'mimica') return s.ph === 'pick' ? p === s.drawer && { t: 'pick', i: 1 } : s.ph !== 'play' ? null : p === s.drawer ? s.mode === 'mime' && Math.random() < .1 && { t: 'hit', p: s.order.find(x => x !== p && (!s.team || s.team[x] === s.team[p])) } : Math.random() < .1 && !s.got.includes(p) && (!s.team || s.team[p] === s.team[s.drawer]) && { t: 'g', w: Math.random() < .4 ? s.card.w : 'nada' };
  if (id === 'telefone') return s.ph === 'show' ? p === 'p1' && { t: 'next' } : s.ch[(s.order.indexOf(p) - s.step % s.order.length + s.order.length) % s.order.length].length <= s.step && (s.step % 2 ? { t: 'st', st: [{ c: '#222222', w: 4, p: [1, 2, 3, 4] }] } : { t: 'w', w: 'oi' });
  if (id === 'stop') return s.ph === 'go' ? Math.random() < .1 && { t: 'stop', ...Object.fromEntries(s.temas.map((_, i) => ['c' + i, s.l + 'a' + p])) } : s.ph === 'vote' && !s.rdy.includes(p) && { t: 'ok' };
  if (id === 'codigo') return s.team[p] !== s.t ? null : s.boss.includes(p) ? !s.clue && { t: 'clue', w: 'xyz', n: 2 } : s.clue && { t: 'g', i: s.cols.findIndex((c, i) => !s.up[i] && Math.random() < .3) };
}
console.log(bad ? bad + ' problema(s)' : 'Tudo certo'); process.exit(bad ? 1 : 0);

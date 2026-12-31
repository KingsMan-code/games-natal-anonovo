import { act, ui, rnd, pick, shuffle, range, zero, top, after, finish, NOT, esc } from '../util.js?v=20261231185931';
import { buildCards, mix, DEF_CARDS } from '../data/cards.js?v=20261231185931';

// ── Um! (estilo UNO) ── carta: cor + valor. s=pular r=inverter d=+2 w=coringa f=+4
const COL = { r: 'Vermelho', y: 'Amarelo', g: 'Verde', b: 'Azul' }, SY = { s: '⊘', r: '⇄', d: '+2', w: '★', f: '+4' };
const unoDeck = () => { const d = []; for (const c of 'rygb') { d.push(c + 0); for (const v of '123456789srd') d.push(c + v, c + v); } for (let i = 0; i < 4; i++) d.push('kw', 'kf'); return shuffle(d); };
const unoOk = (s, c) => s.pend ? s.stack && (c[1] === 'f' || c[1] === 'd' && s.top[1] === 'd') : c[0] === 'k' || c[0] === s.col || c[1] === s.top[1];
const unoDraw = (s, pid, n) => { for (; n > 0; n--) { if (!s.deck.length) { s.deck = shuffle(s.pile); s.pile = []; } if (!s.deck.length) return; s.hand[pid].push(s.deck.pop()); } };
const unoCard = (c, at = '', cls = '') => `<button class="uc u${c[0]} ${cls}" ${at} aria-label="${c[0] === 'k' ? '' : COL[c[0]] + ' '}${{ s: 'pular', r: 'inverter', d: 'mais dois', w: 'coringa', f: 'mais quatro' }[c[1]] || c[1]}"><i>${SY[c[1]] || c[1]}</i><b>${SY[c[1]] || c[1]}</b></button>`;
// cada carta do monte cai torta de um jeito próprio, sempre igual na tela de todos; a de cima fica quase reta para ler
const torta = (n, topo) => { const r = k => { const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }; return `rotate:${(r(1) * (topo ? 7 : 34)).toFixed(1)}deg;translate:${(r(2) * (topo ? 4 : 27)).toFixed(1)}px ${(r(3) * (topo ? 3 : 17)).toFixed(1)}px`; };
const um = {
  id: 'um',
  drop(s, pid) { s.pile.unshift(...s.hand[pid]); delete s.hand[pid]; if (s.vuln === pid) s.vuln = null; s.drew = false; }, name: 'Um! (estilo UNO)', emoji: '🃏', cat: 'Cartas', min: 2, max: 10, desc: 'Combine cor ou número e grite UM!', rules: 'Jogue uma carta da mesma cor ou do mesmo número/símbolo. ⊘ pula, ⇄ inverte, +2 e +4 fazem comprar, ★ troca a cor. Antes de ficar com uma carta, aperte UM! Se esquecer, alguém pode te pegar e você compra 2.',
  options: [{ k: 'stack', label: 'Acumular +2 e +4', type: 'check', def: true }, { k: 'n', label: 'Cartas na mão', type: 'select', ch: [[5, '5'], [7, '7']], def: 7 }],
  setup(ctx) { const order = shuffle(ctx.players), s = { order, turn: order[0], deck: unoDeck(), pile: [], hand: {}, dir: 1, pend: 0, stack: !!ctx.opts.stack, said: {}, vuln: null, drew: false }; for (const p of order) { s.hand[p] = []; unoDraw(s, p, +ctx.opts.n); } let i = s.deck.findIndex(c => c[1] >= '0' && c[1] <= '9'); s.top = s.deck.splice(i, 1)[0]; s.col = s.top[0]; return s; },
  action(s, pid, a, ctx) {
    const h = s.hand[pid]; if (!h) return 'Você está assistindo'; const go = n => { s.turn = after(s, pid, n * s.dir); s.drew = false; };
    if (a.t === 'uno') { if (h.length > 2) return 'Só vale com duas cartas ou menos'; s.said[pid] = true; if (s.vuln === pid) s.vuln = null; s.msg = `📣 ${ctx.name(pid)}: UM!`; return; }
    if (a.t === 'catch') { if (!s.vuln || s.vuln === pid) return 'Tarde demais!'; unoDraw(s, s.vuln, 2); s.msg = `😈 ${ctx.name(pid)} pegou ${ctx.name(s.vuln)}: +2 cartas`; s.vuln = null; return; }
    if (s.turn !== pid) return NOT;
    if (a.t === 'draw') { if (s.drew) return 'Você já comprou'; s.vuln = null; if (s.pend) { unoDraw(s, pid, s.pend); s.msg = `${ctx.name(pid)} comprou ${s.pend}`; s.pend = 0; return go(1); } unoDraw(s, pid, 1); s.drew = true; if (!unoOk(s, h.at(-1))) { s.msg = `${ctx.name(pid)} comprou e passou`; go(1); } return; }
    if (a.t === 'pass') { if (!s.drew) return 'Compre antes de passar'; return go(1); }
    const i = h.indexOf(a.c); if (i < 0) return 'Você não tem essa carta'; if (!unoOk(s, a.c)) return s.pend ? 'Precisa comprar ou acumular' : 'Essa carta não combina'; if (a.c[0] === 'k' && !COL[a.col]) return 'Escolha a cor';
    s.vuln = null; h.splice(i, 1); s.pile.push(s.top); s.pn = (s.pn || 0) + 1; s.top = a.c; s.col = a.c[0] === 'k' ? a.col : a.c[0]; s.msg = a.c[0] === 'k' ? `Cor agora: ${COL[s.col]}` : '';
    if (!h.length) { s.score = null; return finish(s, [pid], 'Ficou sem cartas!'); }
    if (h.length === 1 && !s.said[pid]) s.vuln = pid; if (h.length !== 1) s.said[pid] = false;
    const v = a.c[1]; if (v === 'r') s.dir *= -1; if (v === 'd') s.pend += 2; if (v === 'f') s.pend += 4;
    const nx = after(s, pid, s.dir); if (s.pend && !s.stack) { unoDraw(s, nx, s.pend); s.msg = `${ctx.name(nx)} comprou ${s.pend} e perdeu a vez`; s.pend = 0; return go(2); }
    go(v === 's' || v === 'r' && s.order.length === 2 ? 2 : 1);
  },
  view: (s, pid) => ({ order: s.order, dir: s.dir, top: s.top, pile: s.pile.slice(-7), pn: s.pn || 0, col: s.col, pend: s.pend, drew: s.drew, vuln: s.vuln, cnt: Object.fromEntries(s.order.map(p => [p, s.hand[p].length])), hand: s.hand[pid] || [], ok: s.turn === pid ? (s.hand[pid] || []).map(c => !!unoOk(s, c)) : [] }),
  auto(s, pid) { const h = s.hand[pid]; if (!h || s.turn !== pid) return s.vuln && s.vuln !== pid && Math.random() < .3 ? { t: 'catch' } : null; const ok = h.filter(c => unoOk(s, c)); if (h.length === 2 && ok.length && !s.said[pid] && Math.random() < .8) return { t: 'uno' }; if (!ok.length) return { t: s.drew ? 'pass' : 'draw' }; const c = ok.find(c => c[0] !== 'k') || ok[0], n = {}; h.forEach(x => x[0] !== 'k' && (n[x[0]] = (n[x[0]] || 0) + 1)); return { t: 'play', c, col: Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'r' }; },
  render(v, api) {
    const my = v.turn === api.me, L = api.L; if (!my) L.c = null; const o = v.hand.map((c, i) => [c, v.ok[i]]).sort((a, b) => a[0] < b[0] ? -1 : 1);
    return `<div class="seats">${v.order.map(p => `<span class="seat ${v.turn === p ? 'on' : ''}">${api.av(p)} ${esc(api.name(p))} <b>${v.cnt[p]}</b></span>`).join(v.dir > 0 ? '<i>→</i>' : '<i>←</i>')}</div>
    <div class="table felt" data-drop="mesa"><button class="uc back ${my && !v.drew ? 'can' : ''}" data-drag="mao" ${act({ t: 'draw' })} ${my && !v.drew ? '' : 'disabled'} aria-label="Comprar ${v.pend || 'uma'} carta${v.pend > 1 ? 's' : ''}"><span class="oval">UM!</span><em>${v.pend ? 'Comprar ' + v.pend : 'Comprar'}</em></button><div class="monte">${(v.pile || []).map((c, i, a) => unoCard(c, `disabled tabindex="-1" aria-hidden="true" data-k="m${v.pn - a.length + i}" style="${torta(v.pn - a.length + i)}"`)).join('')}${unoCard(v.top, `disabled data-k="m${v.pn}" style="${torta(v.pn, 1)}"`, 'topc')}</div><span class="colnow u${v.col}">${COL[v.col]}</span></div>
    ${v.vuln && v.vuln !== api.me && v.hand.length ? `<button class="btn red big" ${act({ t: 'catch' })}>Pegar ${esc(api.name(v.vuln))} sem dizer UM!</button>` : ''}
    ${L.c ? `<div class="row">Escolha a cor: ${Object.keys(COL).map(c => `<button class="btn colpick u${c}" ${ui({ col: c })}>${COL[c]}</button>`).join('')}</div>` : ''}
    ${v.hand.length ? `<div class="hand mao" data-drop="mao"><small>${my ? 'Toque na carta ou arraste até o monte' : 'Sua mão'}</small>${o.map(([c, k]) => unoCard(c, (my ? 'data-drag="mesa" ' : '') + (c[0] === 'k' ? ui({ c }) : act({ t: 'play', c })), my ? k ? 'ok' : 'no' : '')).join('')}</div><div class="row">${v.hand.length <= 2 ? `<button class="btn red big" ${act({ t: 'uno' })}>UM!</button>` : ''}${my && v.drew ? `<button class="btn" ${act({ t: 'pass' })}>Passar</button>` : ''}</div>` : ''}`;
  },
  ui(m, api) { if (m.c) api.L.c = m.c; else { api.act({ t: 'play', c: api.L.c, col: m.col }); api.L.c = null; } },
};

// ── Dominó ──
const PIP = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const half = n => `<span class="hf">${range(9).map(i => `<i class="${PIP[n].includes(i) ? 'p' : ''}"></i>`).join('')}</span>`;
const tile = ([a, b], at = '', cls = '') => `<button class="dom ${cls}" ${at} aria-label="peça ${a} ${b}">${half(a)}${half(b)}</button>`;
const domFit = (s, t) => { if (!s.line.length) return ['r']; const l = s.line[0][0], r = s.line.at(-1)[1], o = []; if (t.includes(l)) o.push('l'); if (t.includes(r)) o.push('r'); return o; };
// A corrente nasce no meio da mesa e cresce para os dois lados: a ponta direita serpenteia para baixo e a esquerda para cima,
// então nenhuma peça já jogada muda de lugar. Medida: 1 = meia peça. Cada peça vem como [lado de dentro, lado de fora].
const domArm = (ts, x, lim, dir, sy) => {
  let y = 0, turn = false, first = false; const out = [];
  for (const t of ts) {
    if (turn) { out.push({ t, x: x - dir * .5, y: y + sy * 1.5, a: sy * 90, w: 1, h: 2 }); y += sy * 3; dir = -dir; turn = false; first = true; continue; }
    // carroça atravessa, menos na curva, onde fica no sentido da corrente para a emenda não sobrar
    const cross = t[0] === t[1] && !first && lim - x * dir >= 3, w = cross ? 1 : 2;
    out.push({ t, x: x + dir * w / 2, y, a: (dir > 0 ? 0 : 180) + (cross ? 90 : 0), w, h: cross ? 2 : 1 });
    x += dir * w; first = false; turn = lim - x * dir < 2;
  }
  return out;
};
export const domPath = (line, at, lim) => {
  const S = ['?', '!'], s = line[at]; if (!s) return { tiles: [[], []], end: { r: { x: 0, y: 0, w: 2, h: 1 } } }; const d = s[0] === s[1], e = d ? .5 : 1;
  const r = domArm([...line.slice(at + 1), S], e, lim, 1, 1), l = domArm([...line.slice(0, at).reverse().map(([a, b]) => [b, a]), S], -e, lim, -1, -1), end = { l: l.pop(), r: r.pop() };
  return { tiles: [[{ t: s, x: 0, y: 0, a: d ? 90 : 0, w: d ? 1 : 2, h: d ? 2 : 1 }, ...r], l], end };
};
const domPips = (n, cx) => PIP[n].map(i => `<circle cx="${(cx + ((i / 3 | 0) - 1) * .27).toFixed(2)}" cy="${((i % 3 - 1) * .27).toFixed(2)}" r=".105"/>`).join('');
const domPiece = p => `<g transform="translate(${p.x} ${p.y})"><g class="pd"><rect class="sm" x="${-p.w / 2 + .03}" y="${-p.h / 2 + .13}" width="${p.w - .06}" height="${p.h - .06}" rx=".17"/><g transform="rotate(${p.a})"><rect class="fc" x="-.97" y="-.47" width="1.94" height=".94" rx=".17"/><path d="M0-.36V.36"/>${domPips(p.t[0], -.5)}${domPips(p.t[1], .5)}</g></g></g>`;
const domTable = (v, pick) => {
  const lim = (globalThis.innerWidth || 1000) < 700 ? 6 : 10, { tiles, end } = domPath(v.line, v.at || 0, lim), all = [...tiles.flat(), ...Object.values(end)];
  const y0 = Math.min(-3.5, ...all.map(p => p.y - p.h / 2 - .3)), y1 = Math.max(3.5, ...all.map(p => p.y + p.h / 2 + .4)), W = lim * 2 + .6;
  const slot = (k, p) => `<g class="ponta p${k} ${pick || !v.line.length ? 'on' : ''}" data-ponta="${k}" ${pick ? ui({ e: k }) + ' role="button"' : ''} transform="translate(${p.x} ${p.y})"><rect class="toque" x="${-p.w / 2 - .4}" y="${-p.h / 2 - .4}" width="${p.w + .8}" height="${p.h + .8}"/><rect class="vaga" x="${-p.w / 2 + .08}" y="${-p.h / 2 + .08}" width="${p.w - .16}" height="${p.h - .16}" rx=".17"/></g>`;
  return `<svg viewBox="${-W / 2} ${y0} ${W} ${y1 - y0}" role="group" aria-label="${v.line.length ? 'Mesa: ' + v.line.map(t => t.join('-')).join(', ') : 'Mesa vazia'}">${tiles.map(g => `<g>${g.map(domPiece).join('')}</g>`).join('')}${Object.keys(end).map(k => slot(k, end[k])).join('')}</svg>`;
};
const domino = {
  id: 'domino',
  drop(s) { s.pass = 0; }, name: 'Dominó', emoji: '⚅', cat: 'Cartas', min: 2, max: 4, desc: 'O de sempre, com compra do monte.', rules: 'Encaixe uma peça numa das pontas. Sem jogada, compre até conseguir ou passe quando o monte acabar. Ganha quem bater. Se o jogo fechar, ganha quem tiver menos pontos na mão.',
  setup(ctx) { const d = shuffle(range(7).flatMap(a => range(a + 1).map(b => [b, a]))), order = shuffle(ctx.players), hand = Object.fromEntries(order.map(p => [p, d.splice(0, 7)])); let best = [-1, order[0]]; for (const p of order) for (const [a, b] of hand[p]) { const v = a === b ? 100 + a : a + b; if (v > best[0]) best = [v, p]; } return { order, hand, stock: d, line: [], turn: best[1], pass: 0 }; },
  action(s, pid, a, ctx) {
    if (s.turn !== pid) return NOT; const h = s.hand[pid], can = h.some(t => domFit(s, t).length);
    if (a.t === 'draw') { if (can) return 'Você tem peça para jogar'; if (!s.stock.length) return 'O monte acabou: passe'; h.push(s.stock.pop()); s.msg = `${ctx.name(pid)} comprou`; return; }
    if (a.t === 'pass') { if (can) return 'Você tem peça para jogar'; if (s.stock.length) return 'Compre do monte'; s.msg = `${ctx.name(pid)} passou`; s.turn = after(s, pid); if (++s.pass >= s.order.length) { const sum = Object.fromEntries(s.order.map(p => [p, s.hand[p].flat().reduce((x, y) => x + y, 0)])), m = Math.min(...Object.values(sum)); s.score = sum; finish(s, s.order.filter(p => sum[p] === m), `Jogo fechado: menor mão com ${m} pontos`); } return; }
    const i = h.findIndex(t => t.join() === String(a.p)); if (i < 0) return 'Você não tem essa peça'; const f = domFit(s, h[i]); if (!f.includes(a.e)) return 'Não encaixa'; let [x, y] = h.splice(i, 1)[0];
    if (!s.line.length) s.line.push([x, y]); else if (a.e === 'l') { if (y !== s.line[0][0]) [x, y] = [y, x]; s.line.unshift([x, y]); s.at = (s.at || 0) + 1; } else { if (x !== s.line.at(-1)[1]) [x, y] = [y, x]; s.line.push([x, y]); }
    s.pass = 0; s.msg = ''; if (!h.length) return finish(s, [pid], 'Bateu!'); s.turn = after(s, pid);
  },
  view: (s, pid) => ({ order: s.order, line: s.line, at: s.at || 0, stock: s.stock.length, cnt: Object.fromEntries(s.order.map(p => [p, s.hand[p].length])), hand: s.hand[pid] || [], fit: (s.hand[pid] || []).map(t => s.turn === pid ? domFit(s, t) : []), all: s.over ? s.hand : null }),
  auto(s, pid) { if (s.turn !== pid) return; const h = [...s.hand[pid]].sort((a, b) => b[0] + b[1] - a[0] - a[1]), t = h.find(t => domFit(s, t).length); return t ? { t: 'play', p: t, e: domFit(s, t)[0] } : { t: s.stock.length ? 'draw' : 'pass' }; },
  render(v, api) {
    const my = v.turn === api.me, L = api.L, can = v.fit.some(f => f.length); if (!my) L.p = null;
    return `<div class="seats">${v.order.map(p => `<span class="seat ${v.turn === p ? 'on' : ''}">${api.av(p)} ${esc(api.name(p))} <b>${v.cnt[p]}</b></span>`).join('')}<span class="seat">Monte <b>${v.stock}</b></span></div>
    <div class="dommesa" data-drop="dom">${domTable(v, L.p)}${v.line.length ? '' : '<p class="note">A mesa está vazia. Quem começa joga qualquer peça.</p>'}</div>
    ${L.p ? `<div class="row">Em qual ponta? <button class="btn pl" ${ui({ e: 'l' })}>Amarela (${v.line[0][0]})</button><button class="btn pr" ${ui({ e: 'r' })}>Azul (${v.line.at(-1)[1]})</button></div>` : ''}
    <div class="hand mao doms"><small>${my ? can ? 'Toque na peça ou arraste até a mesa' : 'Nenhuma peça encaixa' : 'Sua mão'}</small>${v.hand.map((t, i) => tile(t, (my ? `data-drag="dom" ${v.fit[i].length ? `data-pontas="${esc(JSON.stringify(Object.fromEntries(v.fit[i].map(e => [e, { t: 'play', p: t, e }]))))}"` : ''} ` : '') + (v.fit[i].length === 1 ? act({ t: 'play', p: t, e: v.fit[i][0] }) : ui({ p: t, k: v.fit[i].length })), 'up ' + (L.p && L.p.join() === t.join() ? 'pego ' : '') + (my ? v.fit[i].length ? 'ok' : 'no' : ''))).join('')}</div>
    ${my && !can ? `<div class="row"><button class="btn pri big" ${act({ t: v.stock ? 'draw' : 'pass' })}>${v.stock ? 'Comprar peça' : 'Passar'}</button></div>` : ''}`;
  },
  ui(m, api) { if (m.p) { if (m.k) api.L.p = m.p; else api.toast('Essa peça não encaixa agora'); } else { api.act({ t: 'play', p: api.L.p, e: m.e }); api.L.p = null; } },
};

// ── Truco paulista ──
const ORD = '4567QJKA23', NP = ['ouros', 'espadas', 'copas', 'paus'], SU = ['♦', '♠', '♥', '♣'];
const tv = (c, m) => c[0] === m ? 20 + +c[1] : ORD.indexOf(c[0]);
export const handWin = r => { for (const t of [0, 1]) if (r.filter(x => x === t).length === 2) return t; if (r.length < 2) return null; if (r[0] < 0 && r[1] >= 0) return r[1]; if (r[0] >= 0 && r[1] < 0) return r[0]; if (r.length < 3) return null; return r[0] < 0 && r[1] < 0 ? r[2] : r[0]; };
const pc = (c, at = '', cls = '') => c ? `<button class="card ${'02'.includes(c[1]) ? 'rd' : ''} ${cls}" ${at} aria-label="${c[0]} de ${NP[c[1]]}"><b>${c[0]}</b><i>${SU[c[1]]}\uFE0E</i></button>` : `<span class="card back ${cls}"></span>`;
const NAMES = { 3: 'Truco', 6: 'Seis', 9: 'Nove', 12: 'Doze' };
const truco = {
  id: 'truco', whole: true, name: 'Truco Paulista', emoji: '♣️', cat: 'Cartas', min: 2, max: 4, desc: 'Mano a mano ou em duplas, até 12.', rules: 'Com 2 ou 4 pessoas (duplas alternadas). Melhor de três rodadas. A manilha é a carta seguinte à vira, e o naipe desempata: ♣ > ♥ > ♠ > ♦. Peça truco para valer 3, 6, 9 ou 12. Quando alguém tem 11 pontos, não se pede truco nessa mão. Ganha quem fizer 12.',
  setup(ctx) { if (ctx.players.length === 3) return 'Truco é com 2 ou 4 pessoas'; const s = { order: shuffle(ctx.players), pts: [0, 0], first: 0 }; truco.deal(s); return s; },
  deal(s) { const d = shuffle([...ORD].flatMap(r => range(4).map(n => r + n))); s.hand = Object.fromEntries(s.order.map(p => [p, d.splice(0, 3)])); s.vira = d.pop(); s.man = ORD[(ORD.indexOf(s.vira[0]) + 1) % 10]; s.r = []; s.tb = []; s.val = 1; s.last = null; s.ask = null; s.wait = 0; s.lead = s.first; s.turn = s.order[s.first]; },
  team: (s, p) => s.order.indexOf(p) % 2,
  score(s, t, ctx, why) { if (t >= 0) s.pts[t] += s.val; s.msg = t < 0 ? 'Mão empatada: ninguém pontua' : `${why || 'Mão'} de ${s.order.filter((_, i) => i % 2 === t).map(ctx.name).join(' e ')}: +${s.val}`; if (s.pts[t] >= 12) return finish(s, s.order.filter((_, i) => i % 2 === t), `${s.pts[0]} a ${s.pts[1]}`); s.first = (s.first + 1) % s.order.length; s.turn = null; s.ask = null; s.wait = ctx.now + 3200; s.next = 'deal'; },
  action(s, pid, a, ctx) {
    const t = truco.team(s, pid); if (s.order.indexOf(pid) < 0) return 'Você está assistindo'; if (s.wait) return 'Só um instante…';
    if (s.ask) { if (s.ask.by === t) return 'Esperando a resposta'; if (a.t === 'no') { return truco.score(s, s.ask.by, ctx, 'Correram! Ponto'); } if (a.t === 'yes' || a.t === 'up') { s.val = s.ask.v; s.last = s.ask.by; s.ask = null; s.msg = 'Aceito!'; if (a.t === 'up' && s.val < 12) { s.ask = { by: t, v: s.val + 3 }; s.msg = `${ctx.name(pid)}: ${NAMES[s.val + 3].toUpperCase()}!!!`; } return; } return 'Responda ao pedido'; }
    if (s.turn !== pid) return NOT;
    if (a.t === 'truco') { if (s.last === t) return 'Agora é a vez do outro lado aumentar'; const v = s.val === 1 ? 3 : s.val + 3; if (v > 12) return 'Já vale 12'; if (s.pts.includes(11)) return 'Com 11 pontos não se pede truco'; s.ask = { by: t, v }; s.msg = `${ctx.name(pid)}: ${NAMES[v].toUpperCase()}!!!`; return; }
    const h = s.hand[pid], i = h.indexOf(a.c); if (i < 0) return 'Você não tem essa carta'; h.splice(i, 1); s.tb.push([pid, a.c]); s.msg = '';
    if (s.tb.length < s.order.length) { s.turn = after(s, pid); return; }
    const m = Math.max(...s.tb.map(x => tv(x[1], s.man))), b = s.tb.filter(x => tv(x[1], s.man) === m), tm = new Set(b.map(x => truco.team(s, x[0]))); s.r.push(tm.size > 1 ? -1 : [...tm][0]); if (tm.size === 1) s.lead = s.order.indexOf(b[0][0]);
    const w = handWin(s.r); if (w !== null) return truco.score(s, w, ctx); s.msg = tm.size > 1 ? 'Rodada empatada' : `Rodada de ${ctx.name(b[0][0])}`; s.turn = null; s.wait = ctx.now + 1700; s.next = 'round';
  },
  tick(s, ctx) { if (!s.wait || ctx.now < s.wait) return; s.wait = 0; s.msg = ''; if (s.next === 'deal') truco.deal(s); else { s.tb = []; s.turn = s.order[s.lead]; } return true; },
  view: (s, pid) => ({ order: s.order, pts: s.pts, val: s.val, vira: s.vira, man: s.man, r: s.r, tb: s.tb, ask: s.ask, last: s.last, hand: s.hand[pid] || [], cnt: Object.fromEntries(s.order.map(p => [p, s.hand[p].length])) }),
  auto(s, pid) { if (s.wait || !s.order.includes(pid)) return; const t = truco.team(s, pid), h = s.hand[pid], pw = h.reduce((n, c) => n + (tv(c, s.man) >= 20 ? 3 : tv(c, s.man) >= 7 ? 1 : 0), 0); if (s.ask) return s.ask.by === t ? null : { t: pw + s.r.filter(x => x === t).length * 2 >= 2 || Math.random() < .2 ? 'yes' : 'no' }; if (s.turn !== pid) return; if (pw >= 4 && s.val < 12 && s.last !== t && !s.pts.includes(11) && Math.random() < .4) return { t: 'truco' }; const o = [...h].sort((a, b) => tv(a, s.man) - tv(b, s.man)), m = Math.max(-1, ...s.tb.filter(x => truco.team(s, x[0]) !== t).map(x => tv(x[1], s.man))); return { t: 'play', c: s.tb.length ? o.find(c => tv(c, s.man) > m) || o[0] : o.at(-1) }; },
  render(v, api) {
    const i = v.order.indexOf(api.me), me = i % 2, my = v.turn === api.me && !v.ask, nx = v.val === 1 ? 3 : v.val + 3, tn = t => v.order.filter((_, k) => k % 2 === t).map(p => esc(api.name(p))).join(' e ');
    return `<div class="versus"><div><small>${tn(0)}</small><b>${v.pts[0]}</b></div><span>vale<br><strong>${v.val}</strong></span><div><small>${tn(1)}</small><b>${v.pts[1]}</b></div></div>
    <div class="table"><div class="vira"><small>Vira</small>${pc(v.vira)}<small>Manilha: <b>${v.man}</b></small></div><div class="played">${v.order.map(p => { const c = v.tb.find(x => x[0] === p); return `<div class="slot ${v.turn === p ? 'on' : ''}">${c ? pc(c[1]) : '<span class="card empty"></span>'}<small>${esc(api.name(p))}</small></div>`; }).join('')}</div></div>
    <p class="note">Rodadas: ${range(3).map(k => v.r[k] === undefined ? '○' : v.r[k] < 0 ? '➖' : i < 0 ? '①②'[v.r[k]] : v.r[k] === me ? '✅' : '❌').join(' ')}</p>
    ${v.ask ? i >= 0 && v.ask.by !== me ? `<div class="row"><button class="btn pri big" ${act({ t: 'yes' })}>Aceitar (vale ${v.ask.v})</button>${v.ask.v < 12 ? `<button class="btn red big" ${act({ t: 'up' })}>${NAMES[v.ask.v + 3]}!</button>` : ''}<button class="btn big" ${act({ t: 'no' })}>Correr</button></div>` : '<p class="note">Esperando a resposta do outro lado…</p>' : ''}
    <div class="hand">${v.hand.map(c => pc(c, act({ t: 'play', c }), (my ? 'ok ' : '') + (c[0] === v.man ? 'man' : ''))).join('')}</div>
    ${my && nx <= 12 && v.last !== me && !v.pts.includes(11) ? `<div class="row"><button class="btn red big" ${act({ t: 'truco' })}>${NAMES[nx].toUpperCase()}!</button></div>` : ''}`;
  },
};

// ── Memória ──
// verso das cartas: brasão da Família Porto
const VERSO = '<svg class="verso" viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="#14284f"/><path d="M0 15 15 0M0 30 30 0M0 45 45 0M0 60 60 0M15 60 60 15M30 60 60 30M45 60 60 45M45 0 60 15M30 0 60 30M15 0 60 45M0 0 60 60M0 15 45 60M0 30 30 60M0 45 15 60" stroke="#274275" stroke-width=".8"/><rect x="3.500" y="3.500" width="53" height="53" rx="6" fill="none" stroke="#e9b949" stroke-width="1.600"/><circle cx="30" cy="26" r="18.500" fill="#0d1c3a" stroke="#e9b949" stroke-width="1.600"/><circle cx="30" cy="26" r="16" fill="none" stroke="#e9b949" stroke-width=".5"/><text x="30.500" y="36.300" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="29" fill="#f6cf6a">P</text><path d="M5.500 45.500h49v8h-49l2.500-4z" fill="#e9b949"/><text x="30.800" y="51.500" text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="5.400" textLength="41" lengthAdjust="spacingAndGlyphs" fill="#14284f">FAMÍLIA PORTO</text></svg>'
const memoria = {
  id: 'memoria',
  drop(s, pid, ctx, was) { if (was) { s.up = []; s.wait = 0; } }, name: 'Memória', emoji: '🧠', cat: 'Rapidinhos', min: 1, max: 8, desc: 'Ache os pares. Dá para usar as fotos da turma!', rules: 'Vire duas cartas. Se formarem par, você marca ponto e joga de novo. As fotos do álbum entram primeiro.',
  options: [{ k: 'n', label: 'Pares', type: 'select', ch: [[8, '8 pares'], [12, '12 pares'], [18, '18 pares']], def: 12 }, { k: 'cards', label: 'Figuras', type: 'cards', def: { ...DEF_CARDS, cats: ['animais', 'comidas'] } }],
  setup(ctx) { const n = +ctx.opts.n, all = buildCards({ ...ctx.opts.cards, custom: '' }, ctx.photos, n * 2), ph = shuffle(all.filter(c => c.p)), seen = new Set(), em = shuffle(all.filter(c => !c.p && !seen.has(c.e) && seen.add(c.e))), order = shuffle(ctx.players), c = [...ph, ...em].slice(0, n); return { order, turn: order[0], score: zero(order), cards: shuffle([...c, ...c].map(x => ({ e: x.e, w: x.w, p: x.p }))), got: {}, up: [] }; },
  action(s, pid, a, ctx) { if (s.turn !== pid || s.wait) return NOT; if (!s.cards[a.i] || s.got[a.i] || s.up.includes(a.i)) return 'Essa já está virada'; s.up.push(a.i); if (s.up.length < 2) return; const [x, y] = s.up.map(i => s.cards[i]); if (x.w === y.w && x.p === y.p) { s.up.forEach(i => s.got[i] = pid); s.up = []; s.score[pid]++; if (Object.keys(s.got).length === s.cards.length) finish(s, top(s.score)); } else s.wait = ctx.now + 1500; },
  tick(s, ctx) { if (s.wait && ctx.now > s.wait) { s.wait = 0; s.up = []; s.turn = after(s, s.turn); return true; } },
  view: s => ({ order: s.order, got: s.got, cards: s.cards.map((c, i) => s.got[i] || s.up.includes(i) ? c : 0) }),
  auto(s, pid) { if (s.turn !== pid || s.wait) return; const f = range(s.cards.length).filter(i => !s.got[i] && !s.up.includes(i)); if (s.up.length && Math.random() < .35) return { i: f.find(i => s.cards[i].w === s.cards[s.up[0]].w && s.cards[i].p === s.cards[s.up[0]].p) }; return { i: pick(f) }; },
  render: (v, api) => `<div class="board mem n${v.cards.length}">${v.cards.map((c, i) => `<button class="mc ${c ? 'up' : ''} ${v.got[i] ? 'got' : ''}" ${act({ i })} aria-label="carta ${i + 1}">${c ? api.pic(c) : VERSO}</button>`).join('')}</div>`,
};
export default [um, domino, truco, memoria];

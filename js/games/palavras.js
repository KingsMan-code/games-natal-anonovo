import { act, ui, esc, pick, rnd, shuffle, range, zero, top, after, finish, norm, near, text, NOT } from '../util.js?v=20261231191611';
import { PACKS, buildCards, mix, DEF_CARDS } from '../data/cards.js?v=20261231191611';
import { TERMO, TERMOS } from '../data/textos.js?v=20261231191611';
import { form } from './desenho.js?v=20261231191611';
const letters = w => [...w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()];

// ── Stop / Adedonha ──
const TEMAS = ['Nome', 'Animal', 'Fruta ou comida', 'Cor', 'Objeto', 'Cidade, estado ou país', 'Profissão', 'Filme ou série', 'Marca', 'Parte do corpo', 'Cantor ou banda', 'Minha sogra é…', 'Coisa de Natal'];
const stop = {
  id: 'stop',
  drop(s, pid) { delete s.ans[pid]; s.rdy = s.rdy.filter(p => p !== pid); }, name: 'Stop (Adedonha)', emoji: '✋', cat: 'Palavras', min: 2, max: 16, nobots: true, desc: 'Uma letra, várias categorias, muita pressa.', rules: 'Complete tudo com a letra sorteada e aperte STOP. Os outros têm mais 4 segundos. Depois, toque nas respostas que não valem: com metade dos votos dos outros, ela é anulada. Resposta única vale 10, repetida vale 5.',
  options: [{ k: 'temas', label: 'Categorias', type: 'multi', ch: TEMAS.map(t => [t, t]), def: TEMAS.slice(0, 7) }, { k: 'rounds', label: 'Rodadas', type: 'select', ch: [[3, '3'], [5, '5'], [8, '8']], def: 5 }, { k: 'time', label: 'Tempo máximo', type: 'select', ch: [[60, '1 min'], [120, '2 min'], [180, '3 min']], def: 120 }],
  setup(ctx) { const temas = ctx.opts.temas.length ? ctx.opts.temas : TEMAS.slice(0, 5), order = shuffle(ctx.players), s = { order, temas, score: zero(order), n: 0, rounds: +ctx.opts.rounds, bag: shuffle([...'ABCDEFGIJLMNOPRSTV']) }; stop.go(s, ctx); return s; },
  go(s, ctx) { s.n++; s.l = s.bag.pop(); s.ph = 'go'; s.ans = Object.fromEntries(s.order.map(p => [p, {}])); s.veto = {}; s.rdy = []; s.msg = ''; s.deadline = ctx.now + ctx.opts.time * 1000; },
  join(s, pid) { s.order.push(pid); s.score[pid] = 0; s.ans[pid] = {}; },
  ok(s, p, i) { const w = s.ans[p]?.[i]; return !!w && letters(w)[0] === s.l && (s.veto[p + ':' + i] || []).length < Math.max(1, Math.ceil((s.order.length - 1) / 2)); },
  pts(s, p, i) { if (!stop.ok(s, p, i)) return 0; return s.order.some(q => q !== p && stop.ok(s, q, i) && norm(s.ans[q][i]) === norm(s.ans[p][i])) ? 5 : 10; },
  action(s, pid, a, ctx) {
    if (!s.ans[pid]) return 'Você está assistindo';
    if (a.t === 'd' || a.t === 'stop') { if (s.ph !== 'go' && s.ph !== 'grace') return; s.temas.forEach((_, i) => { if (a['c' + i] !== undefined) s.ans[pid][i] = text(a['c' + i], 30); }); if (a.t === 'stop' && s.ph === 'go') { if (!s.temas.every((_, i) => s.ans[pid][i])) return 'Complete todas as categorias antes do STOP'; s.ph = 'grace'; s.deadline = ctx.now + 4000; s.msg = `✋ ${ctx.name(pid)} gritou STOP!`; } return; }
    if (s.ph !== 'vote') return;
    if (a.t === 'v') { if (a.p === pid || !s.order.includes(a.p) || !(a.i in s.temas)) return 'Você não julga a própria resposta'; const v = s.veto[a.p + ':' + a.i] ||= [], i = v.indexOf(pid); i < 0 ? v.push(pid) : v.splice(i, 1); return; }
    if (a.t === 'ok' && !s.rdy.includes(pid)) s.rdy.push(pid); if (a.t === 'ok' && s.rdy.length >= s.order.length || a.t === 'force' && pid === ctx.host) { for (const p of s.order) s.score[p] += s.temas.reduce((n, _, i) => n + stop.pts(s, p, i), 0); s.n >= s.rounds ? finish(s, top(s.score)) : stop.go(s, ctx); }
  },
  tick(s, ctx) { if ((s.ph === 'go' || s.ph === 'grace') && ctx.now > s.deadline + 600) { s.ph = 'vote'; s.deadline = null; return true; } },
  view(s, pid) { const o = { ph: s.ph, l: s.l, n: s.n, rounds: s.rounds, temas: s.temas, order: s.order, rdy: s.rdy, play: !!s.ans[pid] }; if (s.ph === 'vote' || s.over) o.res = s.temas.map((_, i) => s.order.map(p => ({ p, w: s.ans[p][i] || '', pt: stop.pts(s, p, i), v: (s.veto[p + ':' + i] || []).length, me: (s.veto[p + ':' + i] || []).includes(pid) }))); return o; },
  render(v, api) {
    const h = `<div class="stophead"><b class="letter">${v.l}</b><span>Rodada ${v.n} de ${v.rounds}</span></div>`;
    if (v.ph !== 'vote') return h + (v.play ? `<form class="stopf" data-form='{"t":"stop"}' data-draft data-stay data-k="st${v.n}">${v.temas.map((t, i) => `<label>${esc(t)}<input name="c${i}" maxlength="30" autocomplete="off" placeholder="${v.l}…"></label>`).join('')}<button class="btn red big">STOP!</button></form>` : '<p class="note">Rodada em andamento…</p>');
    return `${h}<p class="note">Toque numa resposta para contestar.</p>${v.temas.map((t, i) => `<section class="stopr"><h3>${esc(t)}</h3><div>${v.res[i].map(r => `<button class="ans ${r.pt ? '' : 'bad'} ${r.me ? 'mine' : ''}" ${act({ t: 'v', p: r.p, i })}><small>${esc(api.name(r.p))}</small> ${esc(r.w) || '—'} <b>${r.pt}</b>${r.v ? ` <em>👎${r.v}</em>` : ''}</button>`).join('')}</div></section>`).join('')}<div class="row"><button class="btn pri big" ${act({ t: 'ok' })} ${v.rdy.includes(api.me) ? 'disabled' : ''}>Tudo certo (${v.rdy.length}/${v.order.length})</button>${api.host ? `<button class="btn" ${act({ t: 'force' })}>Avançar já</button>` : ''}</div>`;
  },
};

// ── Forca ──
const kb = (cls, dis = false, extra = '') => `<div class="kb">${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((r, i) => `<div>${i === 2 ? extra.split('|')[0] || '' : ''}${[...r].map(c => `<button class="key ${cls(c)}" ${ui({ key: c })} ${dis || cls(c) === 'off' ? 'disabled' : ''}>${c}</button>`).join('')}${i === 2 ? extra.split('|')[1] || '' : ''}</div>`).join('')}</div>`;
// o tema sai da própria palavra, então partidas salvas antes dele também mostram
const tema = c => { if (c.p) return '📷 Fotos da turma'; if (c.own) return '✏️ Palavras da turma'; const p = Object.values(PACKS).find(p => p.cards.some(x => x.w === c.w)); return p ? `${p.icon} ${p.name}` : ''; };
const forca = {
  id: 'forca', name: 'Forca', emoji: '🪢', cat: 'Palavras', min: 1, max: 12, desc: 'Adivinhe a palavra letra por letra.', rules: 'Cada um fala uma letra na sua vez. Acertou: ganha 10 pontos por letra e continua. Errou: passa a vez e o boneco vai se formando. Quem chutar a palavra certa ganha 50. Seis erros e ninguém leva.',
  options: [{ k: 'rounds', label: 'Palavras', type: 'select', ch: [[3, '3'], [5, '5'], [8, '8']], def: 5 }, { k: 'cards', label: 'Palavras', type: 'cards', def: DEF_CARDS }],
  setup(ctx) { const order = shuffle(ctx.players), n = +ctx.opts.rounds, d = mix(buildCards(ctx.opts.cards, ctx.photos, n)); const s = { order, turn: order[0], score: zero(order), n: 0, deck: d.slice(0, n), total: Math.min(n, d.length) }; forca.go(s); return s; },
  go(s) { s.card = s.deck[s.n++]; s.g = []; s.err = 0; s.wait = 0; s.won = false; s.msg = ''; },
  end(s, ctx, m, won = true) { s.wait = ctx.now + 4500; s.msg = m; s.won = won; },
  action(s, pid, a, ctx) { if (s.turn !== pid || s.wait) return NOT; const L = letters(s.card.w); if (a.w) { if (norm(a.w) === norm(s.card.w)) { s.score[pid] += 50; return forca.end(s, ctx, `🎉 ${ctx.name(pid)} acertou!`); } s.err++; s.msg = `“${text(a.w, 30)}” não é`; s.turn = after(s, pid); } else { if (!/^[A-Z]$/.test(a.l) || s.g.includes(a.l)) return 'Letra já usada'; s.g.push(a.l); const n = L.filter(c => c === a.l).length; s.msg = ''; if (n) { s.score[pid] += n * 10; if (L.every(c => !/[A-Z]/.test(c) || s.g.includes(c))) return forca.end(s, ctx, `🎉 ${ctx.name(pid)} completou!`); } else { s.err++; s.turn = after(s, pid); } } if (s.err >= 6) forca.end(s, ctx, '💀 Enforcado!', false); },
  tick(s, ctx) { if (s.wait && ctx.now > s.wait) { if (s.n >= s.total) finish(s, top(s.score)); else { forca.go(s); s.turn = after(s, s.turn); } return true; } },
  view(s) { const L = letters(s.card.w), W = [...s.card.w], show = s.wait || s.over; return { n: s.n, total: s.total, g: s.g, err: s.err, show: !!show, won: !!show && s.won, card: show ? s.card : null, cat: tema(s.card), hit: s.g.filter(c => L.includes(c)), m: L.map((c, i) => show || !/[A-Z]/.test(c) || s.g.includes(c) ? W[i] : '_') }; },
  auto: (s, pid) => s.turn === pid && !s.wait ? { l: [...'AEOSRINDMUTCLPVGHQBFZJXKWY'].find(c => !s.g.includes(c)) } : null,
  render(v, api) {
    const P = (d, k) => `<path class="pt" pathLength="1" data-k="${k}" d="${d}"/>`, w = v.won, dead = !w && v.err >= 6, n = w ? 6 : v.err;
    const parts = [`<circle class="pt" pathLength="1" cx="70" cy="34" r="9"/>`, P('M70 43V72', 'tr'), P(w ? 'M70 50L57 38' : 'M70 50L58 62', 'bl' + w), P(w ? 'M70 50L83 38' : 'M70 50L82 62', 'br' + w), P('M70 72L60 88', 'pl'), P('M70 72L80 88', 'pr')];
    const eyes = n ? dead ? '<path d="M65 31l3 3m0-3l-3 3M72 31l3 3m0-3l-3 3"/>' : '<path d="M67 32v.5M73 32v.5"/>' : '', mouth = !n ? '' : w ? '<path d="M66 36.500Q70 41 74 36.500"/>' : dead ? '<path d="M67 39h6"/>' : n < 3 ? '<path d="M67 38h6"/>' : '<path d="M67 39Q70 35.500 73 39"/>', my = v.turn === api.me && !v.show;
    const ws = v.m.reduce((a, c) => { c === ' ' ? a.push([]) : a.at(-1).push(c); return a; }, [[]]).filter(x => x.length), big = Math.max(...ws.map(x => x.length));
    return `<p class="note">Palavra ${v.n} de ${v.total}</p>${v.cat ? `<p class="tema"><small>Tema</small> <b>${esc(v.cat)}</b></p>` : ''}<div class="hang"><svg viewBox="0 0 110 104" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" role="img" aria-label="${v.err} erros"><path d="M10 100H60M25 100V10H70M25 26L41 10"/><g class="man-g ${w ? 'free' : dead ? 'dead' : ''}" data-k="m${v.n}">${w ? '' : '<path data-k="rope" class="rope" d="M70 10V25"/>'}<g>${parts.slice(0, n).join('')}</g><g class="fc-l" data-k="f${n}${w}">${eyes}${mouth}</g></g></svg>${v.card ? api.pic(v.card) : ''}</div><div class="fword" style="--n:${big}">${ws.map(x => `<span>${x.map(c => `<i>${c === '_' ? '' : esc(c)}</i>`).join('')}</span>`).join('')}</div>${kb(c => v.g.includes(c) ? v.hit.includes(c) ? 'g off' : 'x off' : '', !my)}${my ? form({ t: 'w' }, 'Chutar a palavra', 'Chutar') : ''}`;
  },
  ui(m, api) { api.act({ l: m.key }); },
};

// ── Termo ──
export const mark = (g, w) => { const r = Array(5).fill('x'), rest = []; for (let i = 0; i < 5; i++) g[i] === w[i] ? r[i] = 'g' : rest.push(w[i]); for (let i = 0; i < 5; i++) if (r[i] === 'x') { const k = rest.indexOf(g[i]); if (k >= 0) { r[i] = 'y'; rest.splice(k, 1); } } return r.join(''); };
const termo = {
  id: 'termo', name: 'Palavra de 5 (Termo)', emoji: '🟩', cat: 'Palavras', min: 1, max: 12, desc: 'A mesma palavra para todos: quem acha primeiro?', rules: 'Descubra a palavra de cinco letras em seis tentativas, sem acentos. O tema aparece como dica. Verde: letra no lugar certo. Amarelo: está na palavra, em outro lugar. Menos tentativas, mais pontos, com bônus para quem termina primeiro.',
  options: [{ k: 'temas', label: 'Temas', type: 'multi', ch: Object.keys(TERMOS).map(t => [t, t]), def: Object.keys(TERMOS) }, { k: 'rounds', label: 'Palavras', type: 'select', ch: [[1, '1'], [3, '3'], [5, '5']], def: 3 }, { k: 'time', label: 'Tempo', type: 'select', ch: [[120, '2 min'], [180, '3 min'], [300, '5 min']], def: 180 }],
  setup(ctx) { const order = [...ctx.players], s = { order, score: zero(order), n: 0, ...termo.sorteia(ctx.opts.temas, +ctx.opts.rounds) }; termo.go(s, ctx); return s; },
  go(s, ctx) { s.tema = s.tm?.[s.n]; s.w = s.words[s.n++].toUpperCase(); s.g = Object.fromEntries(s.order.map(p => [p, []])); s.first = null; s.show = false; s.deadline = ctx.now + ctx.opts.time * 1000; },
  // alterna os temas escolhidos, sem repetir palavra
  sorteia(ts, n) { ts = shuffle(ts?.length ? ts : Object.keys(TERMOS)); const d = ts.map(t => shuffle(TERMOS[t].split(' '))), tm = range(n).map(i => ts[i % ts.length]); return { tm, words: tm.map((_, i) => d[i % ts.length].pop()) }; },
  done: (s, p) => s.g[p].length >= 6 || s.g[p].includes(s.w),
  action(s, pid, a, ctx) { if (!s.g[pid]) return 'Você está assistindo'; if (s.show || termo.done(s, pid)) return; const w = letters(String(a.w)).join(''); if (!/^[A-Z]{5}$/.test(w)) return 'Digite 5 letras'; s.g[pid].push(w); if (w === s.w) { s.score[pid] += (7 - s.g[pid].length) * 10 + (s.first ? 0 : 15); s.first ||= pid; } if (s.order.every(p => termo.done(s, p))) { s.show = true; s.deadline = ctx.now + 6000; } },
  tick(s, ctx) { if (ctx.now > s.deadline) { if (!s.show) { s.show = true; s.deadline = ctx.now + 6000; } else if (s.n >= s.words.length) finish(s, top(s.score)); else termo.go(s, ctx); return true; } },
  view: (s, pid) => ({ n: s.n, total: s.words.length, tema: s.tema, order: s.order, w: s.show || s.over ? s.w : null, me: (s.g[pid] || []).map(w => [w, mark(w, s.w)]), play: !!s.g[pid], done: s.g[pid] ? termo.done(s, pid) : true, oth: s.order.filter(p => p !== pid).map(p => [p, s.g[p].map(w => mark(w, s.w))]) }),
  auto(s, pid) { if (!s.show && s.g[pid] && !termo.done(s, pid) && Math.random() < .12) { const f = (s.tema ? TERMOS[s.tema].split(' ') : TERMO).map(w => w.toUpperCase()).filter(w => s.g[pid].every(g => mark(g, s.w) === mark(g, w))); return { w: pick(f) }; } },
  render(v, api) {
    const L = api.L, cur = L.t || ''; if (L.n !== v.n) { L.n = v.n; L.t = ''; } const best = {}; v.me.forEach(([w, m]) => [...w].forEach((c, i) => { const r = { x: 1, y: 2, g: 3 }; if ((r[m[i]] || 0) > (r[best[c]] || 0)) best[c] = m[i]; }));
    const row = i => { const [w, m] = v.me[i] || [i === v.me.length && !v.done ? cur : '', '']; return `<div>${range(5).map(k => `<i class="${m[k] || ''}">${w[k] || ''}</i>`).join('')}</div>`; };
    return `<p class="note">Palavra ${v.n} de ${v.total}</p>${v.tema ? `<p class="tema"><small>Tema</small> ${esc(v.tema)}</p>` : ''}${v.w ? `<p class="bigmsg sm">Era <b>${v.w}</b></p>` : ''}${v.play ? `<div class="termo">${range(6).map(row).join('')}</div>` : ''}<div class="tmini">${v.oth.map(([p, r]) => `<div>${r.map(m => `<p>${[...m].map(c => `<i class="${c}"></i>`).join('')}</p>`).join('')}<small>${esc(api.name(p))}</small></div>`).join('')}</div>${v.play && !v.done && !v.w ? kb(c => best[c] || '', false, `<button class="key wide" ${ui({ key: 'ok' })}>ENTER</button>|<button class="key wide" ${ui({ key: 'del' })} aria-label="apagar">⌫</button>`) : ''}`;
  },
  ui(m, api, v) { const L = api.L; if (v.done) return; L.t ||= ''; if (m.key === 'del') L.t = L.t.slice(0, -1); else if (m.key === 'ok') { if (L.t.length < 5) return api.toast('Faltam letras'); api.act({ w: L.t }); L.t = ''; } else if (L.t.length < 5) L.t += m.key; },
  key(k, api, v) { if (/^[a-zç]$/i.test(k)) termo.ui({ key: letters(k)[0] }, api, v); else if (k === 'Enter') termo.ui({ key: 'ok' }, api, v); else if (k === 'Backspace') termo.ui({ key: 'del' }, api, v); else return; return true; },
};

// ── Código Secreto ──
const codigo = {
  id: 'codigo', whole: true, name: 'Código Secreto', emoji: '🕵️', cat: 'Palavras', min: 4, max: 16, nobots: true, desc: 'Dois times, uma dica por vez.', rules: 'Cada time tem um mestre que vê as cores. Ele dá uma dica de uma palavra e um número. O time toca nas cartas que combinam. Cor errada passa a vez; a carta preta 💀 perde o jogo na hora. Ganha o time que achar todas as suas cartas.',
  options: [{ k: 'cards', label: 'Cartas', type: 'cards', def: { ...DEF_CARDS, cats: ['animais', 'objetos', 'comidas', 'lugares', 'pessoas', 'brasil'] } }],
  setup(ctx) { const order = shuffle(ctx.players), t0 = rnd(2), cols = shuffle([...Array(9).fill(t0), ...Array(8).fill(1 - t0), ...Array(7).fill(2), 3]); return { order, team: Object.fromEntries(order.map((p, i) => [p, i % 2])), boss: [order[0], order[1]], cards: mix(buildCards(ctx.opts.cards, ctx.photos, 25)).slice(0, 25), cols, up: {}, t: t0, clue: null, log: [] }; },
  left: (s, t) => s.cols.filter((c, i) => c === t && !s.up[i]).length,
  action(s, pid, a) {
    const t = s.team[pid], boss = s.boss.includes(pid); if (t !== s.t) return 'É a vez do outro time'; const pass = () => { s.t = 1 - s.t; s.clue = null; };
    if (a.t === 'clue') { if (!boss || s.clue) return NOT; const w = text(a.w, 24), n = Math.max(1, Math.min(9, +a.n || 1)); if (!w || /\s/.test(w)) return 'A dica é uma palavra só'; if (s.cards.some((c, i) => !s.up[i] && norm(c.w) === norm(w))) return 'Essa palavra está na mesa'; s.clue = { w, n, left: n + 1 }; s.log.push([t, w, n]); return; }
    if (boss || !s.clue) return boss ? 'O mestre não escolhe cartas' : 'Espere a dica'; if (a.t === 'pass') return pass(); if (!(a.i in s.cards) || s.up[a.i]) return; s.up[a.i] = 1; const c = s.cols[a.i], w = x => s.order.filter(p => s.team[p] === x);
    if (c === 3) return finish(s, w(1 - t), 'Tocaram na carta preta 💀'); for (const x of [t, 1 - t]) if (!codigo.left(s, x)) return finish(s, w(x), 'Todas as cartas encontradas'); if (c !== t || --s.clue.left <= 0) pass();
  },
  view: (s, pid) => ({ order: s.order, team: s.team, boss: s.boss, cards: s.cards, t: s.t, clue: s.clue, log: s.log.slice(-6), left: [codigo.left(s, 0), codigo.left(s, 1)], up: s.up, cols: s.cols.map((c, i) => s.up[i] || s.over || s.boss.includes(pid) ? c : null) }),
  render(v, api) {
    const t = v.team[api.me], boss = v.boss.includes(api.me), my = t === v.t, C = ['Vermelho', 'Azul'];
    return `<div class="versus">${[0, 1].map(k => `<div class="tm${k} ${v.t === k ? 'on' : ''}"><small>${C[k]}: 🕵️ ${esc(api.name(v.boss[k]))}, ${v.order.filter(p => v.team[p] === k && p !== v.boss[k]).map(p => esc(api.name(p))).join(', ')}</small><b>${v.left[k]}</b></div>`).join('')}</div>
    <p class="note">${v.clue ? `Dica: <strong>${esc(v.clue.w)} · ${v.clue.n}</strong>` : `Mestre do time ${C[v.t].toLowerCase()} pensando na dica…`}</p>
    <div class="code">${v.cards.map((c, i) => `<button class="cc ${v.cols[i] === null ? '' : 'c' + v.cols[i]} ${v.up[i] ? 'up' : ''}" ${act({ t: 'g', i })}>${api.pic(c)}<b class="${/[^\s-]{10,}/.test(c.w) ? 'lw' : ''}">${esc(c.w)}</b></button>`).join('')}</div>
    ${my && boss && !v.clue ? `<form class="row say" data-form='{"t":"clue"}'><input name="w" placeholder="Dica (uma palavra)" maxlength="24" autocomplete="off" required><input name="n" type="number" min="1" max="9" value="1" aria-label="quantas cartas"><button class="btn pri">Dar dica</button></form>` : ''}${my && !boss && v.clue ? `<div class="row"><button class="btn" ${act({ t: 'pass' })}>Encerrar a vez</button></div>` : ''}`;
  },
};

// ── Impostor ──
const impostor = {
  id: 'impostor',
  drop(s, pid, ctx) { if (pid === s.imp) return finish(s, [], `${ctx.name(pid)} era o impostor e saiu`); if (s.ph === 'clue') { s.total = s.order.length * ctx.opts.laps + s.clues.filter(c => c[0] === pid).length; if (s.clues.length >= s.total) { s.ph = 'vote'; s.turn = null; } } else s.votes = {}; }, name: 'Impostor', emoji: '🥸', cat: 'Festa', min: 3, max: 16, desc: 'Todos sabem a palavra, menos um.', rules: 'Todos veem a mesma carta, menos o impostor. Cada um dá uma dica curta. Depois todos votam em quem é o impostor. Se ele for pego, ainda pode chutar a palavra para se salvar.',
  options: [{ k: 'laps', label: 'Voltas de dicas', type: 'select', ch: [[1, '1'], [2, '2']], def: 2 }, { k: 'cards', label: 'Cartas', type: 'cards', def: DEF_CARDS }],
  setup(ctx) { const order = shuffle(ctx.players); return { order, imp: pick(order), card: mix(buildCards(ctx.opts.cards, ctx.photos, 1))[0], turn: order[0], clues: [], total: order.length * +ctx.opts.laps, votes: {}, ph: 'clue' }; },
  action(s, pid, a, ctx) {
    if (!s.order.includes(pid)) return 'Você está assistindo'; const out = s.order.filter(p => p !== s.imp);
    if (s.ph === 'clue') { if (s.turn !== pid) return NOT; const w = text(a.w, 40); if (!w) return; if (norm(w).includes(norm(s.card.w)) && pid !== s.imp) return 'Não entregue a palavra!'; s.clues.push([pid, w]); s.turn = after(s, pid); if (s.clues.length >= s.total) { s.ph = 'vote'; s.turn = null; } return; }
    if (s.ph === 'vote') { if (!s.order.includes(a.p) || a.p === pid) return 'Vote em outra pessoa'; s.votes[pid] = a.p; if (Object.keys(s.votes).length < s.order.length) return; const c = {}; Object.values(s.votes).forEach(p => c[p] = (c[p] || 0) + 1); const m = Math.max(...Object.values(c)), t = Object.keys(c).filter(p => c[p] === m); if (t.length === 1 && t[0] === s.imp) { s.ph = 'last'; s.turn = s.imp; } else finish(s, [s.imp], `O impostor ${ctx.name(s.imp)} escapou! Era “${s.card.w}”`); return; }
    if (pid !== s.imp) return NOT; norm(a.w) === norm(s.card.w) ? finish(s, [s.imp], `Pego, mas ${ctx.name(pid)} acertou a palavra: “${s.card.w}”!`) : finish(s, out, `Pegaram ${ctx.name(pid)}! Era “${s.card.w}”`);
  },
  view: (s, pid) => ({ order: s.order, ph: s.ph, clues: s.clues, total: s.total, isImp: pid === s.imp, play: s.order.includes(pid), card: s.over || pid !== s.imp && s.order.includes(pid) ? s.card : null, voted: Object.keys(s.votes), mine: s.votes[pid], imp: s.ph === 'last' || s.over ? s.imp : null, votes: s.over || s.ph === 'last' ? s.votes : null }),
  auto(s, pid) { if (s.ph === 'vote') return s.votes[pid] ? null : { p: pick(s.order.filter(p => p !== pid)) }; return s.turn === pid ? { w: pick(['é legal', 'todo mundo conhece', 'já vi um', 'gosto muito', 'depende do dia', 'lembra infância']) } : null; },
  render(v, api) {
    return `${v.isImp && !v.over ? '<div class="reveal bad"><h2>🥸 Você é o impostor!</h2><p>Disfarce e descubra a palavra.</p></div>' : v.card ? `<div class="secret">${api.pic(v.card)}<div><small>A palavra é</small><b>${esc(v.card.w)}</b></div></div>` : ''}<div class="feed tall">${v.clues.map(([p, w]) => `<p>${api.av(p)} <b>${esc(api.name(p))}</b> ${esc(w)}</p>`).join('') || '<p>As dicas aparecem aqui.</p>'}</div>
    ${v.ph === 'clue' && v.turn === api.me ? form({ t: 'c' }, 'Sua dica curta', 'Dar dica') : ''}${v.ph === 'vote' && v.play ? `<h3 class="cent">Quem é o impostor? (${v.voted.length}/${v.order.length} votos)</h3><div class="row">${v.order.filter(p => p !== api.me).map(p => `<button class="btn ${v.mine === p ? 'pri' : ''}" ${act({ p })}>${api.av(p)} ${esc(api.name(p))}</button>`).join('')}</div>` : ''}${v.ph === 'last' ? v.isImp ? `<p class="note">Pegaram você! Última chance:</p>${form({ t: 'c' }, 'Qual é a palavra?', 'Chutar')}` : `<p class="note">Era ${esc(api.name(v.imp))}! Vai tentar adivinhar a palavra…</p>` : ''}`;
  },
};
export default [stop, forca, termo, codigo, impostor];

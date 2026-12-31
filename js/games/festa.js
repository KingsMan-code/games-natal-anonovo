import { act, ui, esc, pick, rnd, shuffle, range, zero, top, after, finish, norm, near, text, NOT } from '../util.js?v=20261231203405';
import { buildCards, mix, DEF_CARDS } from '../data/cards.js?v=20261231203405';
import { QUIZ, NUNCA, PROVAVEL, VERDADE, DESAFIO } from '../data/textos.js?v=20261231203405';
import { form } from './desenho.js?v=20261231203405';
const lines = s => String(s || '').split('\n').map(x => text(x, 140)).filter(Boolean);
const NEXT = '<b>Próxima</b>';

// ── Quem sou eu? ──
const quem = {
  id: 'quemsou',
  drop(s, pid, ctx) { s.out = s.out.filter(p => p !== pid); s.q = null; s.ans = {}; const o = s.order.filter(p => !s.out.includes(p)); if (o.length < 2 && s.out.length) return finish(s, [s.out[0]], `${ctx.name(s.out[0])} descobriu primeiro`); if (s.out.includes(s.turn)) quem.nx(s); }, name: 'Quem Sou Eu?', emoji: '🤔', cat: 'Festa', min: 2, max: 12, desc: 'Todos veem a sua carta, menos você.', rules: 'Cada um tem uma carta na testa: animal, comida, profissão ou objeto. Na sua vez, faça uma pergunta de sim ou não (escrita ou falada) e os outros respondem. Resposta “sim”: pergunte de novo. “Não”: passa a vez. Quando souber, chute! Quem descobrir primeiro vence. Coloque as fotos da família para ficar ótimo.',
  options: [{ k: 'deck', label: 'Cartas', type: 'cards', def: { ...DEF_CARDS, cats: ['animais', 'comidas', 'profissoes', 'objetos'], big: true } }],
  setup(ctx) { const order = shuffle(ctx.players), d = mix(buildCards(ctx.opts.deck, ctx.photos, order.length)); return { order, turn: order[0], card: Object.fromEntries(order.map((p, i) => [p, d[i]])), out: [], q: null, ans: {}, log: [] }; },
  nx(s) { const o = s.order.filter(p => !s.out.includes(p)); let t = s.turn; do t = after(s, t); while (!o.includes(t)); s.turn = t; s.q = null; s.ans = {}; },
  action(s, pid, a, ctx) {
    if (!s.order.includes(pid)) return 'Você está assistindo';
    if (a.t === 'a') { if (!s.q || s.turn === pid || !['s', 'n', 't'].includes(a.v)) return; s.ans[pid] = a.v; const n = Object.keys(s.ans).length; if (n >= s.order.length - 1) { const v = Object.values(s.ans), y = v.filter(x => x === 's').length, no = v.filter(x => x === 'n').length, r = y > no ? 's' : no > y ? 'n' : 't'; s.log.push([s.turn, s.q, r]); if (s.log.length > 30) s.log.shift(); s.q = null; s.ans = {}; if (r === 'n') quem.nx(s); } return; }
    if (s.turn !== pid) return NOT; if (a.t === 'q') { if (s.q) return 'Espere as respostas'; s.q = text(a.w, 90) || 'Perguntei em voz alta'; return; }
    if (a.t === 'pass') return quem.nx(s);
    if (a.t === 'g') { const nu = w => norm(w).replace(/(or)a$|[oa]$/, '$1'); if (nu(a.w) === nu(s.card[pid].w)) { s.out.push(pid); s.log.push([pid, `Eu sou ${s.card[pid].w}!`, 'ok']); if (s.out.length >= Math.max(1, s.order.length - 1)) return finish(s, [s.out[0]], `${ctx.name(s.out[0])} descobriu primeiro`); quem.nx(s); } else { s.log.push([pid, `Chutou “${text(a.w, 40)}”${near(a.w, s.card[pid].w) ? ' (quase!)' : ''}`, 'n']); quem.nx(s); } }
  },
  view: (s, pid) => ({ order: s.order, out: s.out, q: s.q, ans: s.ans, log: s.log.slice(-8), play: s.order.includes(pid), card: Object.fromEntries(s.order.map(p => [p, p === pid && !s.out.includes(p) && !s.over ? null : s.card[p]])) }),
  auto(s, pid) { if (s.q && s.turn !== pid && !s.ans[pid]) return { t: 'a', v: pick(['s', 'n', 't']) }; if (s.turn === pid && !s.q) return Math.random() < .15 ? { t: 'g', w: s.card[pid].w } : { t: 'q', w: pick(['Eu sou um bicho?', 'Dá para me comer?', 'Eu sou uma profissão?', 'Eu sou grande?', 'Tem um de mim em casa?']) }; },
  render(v, api) {
    const my = v.turn === api.me, A = { s: '✅ Sim', n: '❌ Não', t: '🤷 Talvez', ok: '🎉' };
    return `<div class="pickrow">${v.order.map(p => `<div class="gcard ${v.turn === p ? 'on' : ''}">${v.card[p] ? api.pic(v.card[p]) + `<b>${esc(v.card[p].w)}</b>` : '<span class="pic">❓</span><b>Você</b>'}<small>${api.av(p)} ${esc(api.name(p))} ${v.out.includes(p) ? '🎉' : ''}</small></div>`).join('')}</div>
    ${v.q ? `<p class="bigmsg sm">“${esc(v.q)}”</p>${!my && v.play ? `<div class="row">${['s', 'n', 't'].map(k => `<button class="btn big ${v.ans[api.me] === k ? 'pri' : ''}" ${act({ t: 'a', v: k })}>${A[k]}</button>`).join('')}</div>` : `<p class="note">Respostas: ${Object.keys(v.ans).length} de ${v.order.length - 1}</p>`}` : my ? `${form({ t: 'q' }, 'Sou um bicho? Dá para comer?', 'Perguntar', 90)}<div class="row"><button class="btn" ${act({ t: 'q' })}>🗣️ Perguntei em voz alta</button><button class="btn" ${act({ t: 'pass' })}>Passar</button></div>${form({ t: 'g' }, 'Já sei! Eu sou…', 'Chutar')}` : ''}
    <div class="feed">${v.log.map(([p, q, r]) => `<p class="${r === 'ok' ? 'ok' : ''}"><b>${esc(api.name(p))}</b> ${esc(q)} <em>${A[r]}</em></p>`).join('')}</div>`;
  },
};

// ── Cara a Cara ── rostos desenhados por atributos
const NOMES = ['Ana', 'Beto', 'Carla', 'Davi', 'Elisa', 'Fábio', 'Gabi', 'Hugo', 'Inês', 'João', 'Karina', 'Léo', 'Marta', 'Nando', 'Olga', 'Paulo', 'Rita', 'Samuel', 'Tânia', 'Ugo', 'Vera', 'Wagner', 'Yara', 'Zeca'];
const face = f => { const [sk, hc] = [['#f6d2b0', '#e0a878', '#a86b42', '#6f4327'][f.sk], ['#2b1d16', '#8a4b20', '#e8b84a', '#c9452c', '#d9d9d9'][f.hc]], w = f.w; return `<svg class="pic" viewBox="0 0 60 60" aria-hidden="true">${w && !f.bald ? `<path d="M12 28Q12 8 30 8T48 28V${f.long ? 52 : 38}H12Z" fill="${hc}"/>` : ''}<path d="M16 60Q18 48 30 48T44 60Z" fill="${['#c8372d', '#1f6f5c', '#e0a526', '#3b5b92'][f.sh]}"/><ellipse cx="30" cy="31" rx="14" ry="17" fill="${sk}"/>${f.bald ? '' : `<path d="M16 27Q15 12 30 12T44 27Q38 19 30 20T16 27Z" fill="${hc}"/>`}<circle cx="24.5" cy="30" r="1.8"/><circle cx="35.5" cy="30" r="1.8"/>${f.gl ? '<g fill="none" stroke="#222" stroke-width="1.4"><circle cx="24.5" cy="30" r="4.6"/><circle cx="35.5" cy="30" r="4.6"/><path d="M29 30h2"/></g>' : ''}<path d="M30 32v4" stroke="#0004" stroke-width="1.5"/>${f.beard ? `<path d="M16 34Q17 50 30 50T44 34Q40 40 30 39T16 34Z" fill="${hc}"/>` : ''}${f.mus ? `<path d="M23 40Q30 35 37 40Q30 42 23 40Z" fill="${hc}"/>` : ''}<path d="M25.5 42Q30 45.500 34.500 42" fill="none" stroke="${f.beard ? '#fff' : '#8d2f2f'}" stroke-width="1.6" stroke-linecap="round"/>${f.hat ? '<path d="M10 20H50L45 17Q44 5 30 5T15 17Z" fill="#c8372d"/><path d="M15 17H45" stroke="#fff" stroke-width="3"/>' : ''}${f.ear ? '<circle cx="15.500" cy="38" r="2" fill="#e0a526"/><circle cx="44.500" cy="38" r="2" fill="#e0a526"/>' : ''}</svg>`; };
const caraacara = {
  id: 'caraacara', name: 'Cara a Cara', emoji: '🧐', cat: 'Festa', min: 2, max: 2, desc: 'Descubra o rosto do outro com sim ou não.', rules: 'Cada um recebe um rosto secreto. Pergunte “usa óculos?”, “tem barba?” e toque nos rostos para abaixar os que não servem. Quando souber, use Arriscar: se errar, perde. Com 12 fotos ou mais no álbum, dá para jogar com os rostos da turma.',
  options: [{ k: 'ph', label: 'Usar as fotos do álbum (mínimo 12)', type: 'check', def: false }],
  setup(ctx) { const order = shuffle(ctx.players); let c; if (ctx.opts.ph) { if (ctx.photos.length < 12) return 'Coloque pelo menos 12 fotos no álbum para jogar com elas'; c = shuffle(ctx.photos).slice(0, 24).map(p => ({ w: p.name, p: p.id })); } else c = NOMES.map((w, i) => { const f = i % 2 === 0, r = n => Math.random() < n; return { w, f: { w: f, sk: rnd(4), hc: rnd(5), sh: rnd(4), long: f && r(.6), bald: !f && r(.25), gl: r(.35), beard: !f && r(.35), mus: !f && r(.3), hat: r(.25), ear: f && r(.5) } }; }); return { order, turn: order[0], c, sec: Object.fromEntries(order.map(p => [p, rnd(c.length)])), down: Object.fromEntries(order.map(p => [p, []])), q: null, log: [] }; },
  action(s, pid, a) {
    if (!s.order.includes(pid)) return 'Você está assistindo'; const o = after(s, pid);
    if (a.t === 'flip') { const d = s.down[pid], i = d.indexOf(a.i); if (!(a.i in s.c)) return; i < 0 ? d.push(a.i) : d.splice(i, 1); return; }
    if (a.t === 'a') { if (!s.q || s.turn === pid) return; s.log.push([s.turn, s.q, a.v ? 's' : 'n']); s.q = null; s.turn = pid; return; }
    if (s.turn !== pid || s.q) return NOT; if (a.t === 'q') { s.q = text(a.w, 90) || 'Pergunta em voz alta'; return; } if (a.t === 'g' && a.i in s.c) { const ok = s.sec[o] === a.i; finish(s, [ok ? pid : o], ok ? `Era ${s.c[a.i].w} mesmo!` : `Não era ${s.c[a.i].w}, era ${s.c[s.sec[o]].w}`); }
  },
  view: (s, pid) => ({ order: s.order, c: s.c, q: s.q, log: s.log.slice(-5), sec: s.order.includes(pid) ? s.sec[pid] : null, down: s.down[pid] || [], play: s.order.includes(pid) }),
  auto(s, pid) { if (s.q && s.turn !== pid) return { t: 'a', v: Math.random() < .5 }; if (s.turn === pid && !s.q) return s.log.length > 12 && Math.random() < .3 ? { t: 'g', i: rnd(s.c.length) } : { t: 'q', w: pick(['Usa óculos?', 'Tem barba?', 'Usa chapéu?', 'Tem cabelo loiro?']) }; },
  render(v, api) {
    const L = api.L, my = v.turn === api.me && !v.q; if (!my) L.g = 0; const p = c => c.p ? api.pic(c) : face(c.f);
    return `${v.sec !== null ? `<div class="secret">${p(v.c[v.sec])}<div><small>Seu rosto secreto</small><b>${esc(v.c[v.sec].w)}</b></div></div>` : ''}
    ${v.q ? `<p class="bigmsg sm">“${esc(v.q)}”</p>${v.play && v.turn !== api.me ? `<div class="row"><button class="btn pri big" ${act({ t: 'a', v: 1 })}>Sim</button><button class="btn red big" ${act({ t: 'a', v: 0 })}>Não</button></div>` : ''}` : my ? `${form({ t: 'q' }, 'Usa óculos?', 'Perguntar', 90)}<div class="row"><button class="btn" ${act({ t: 'q' })}>🗣️ Perguntei em voz alta</button><button class="btn ${L.g ? 'red' : ''}" ${ui({ g: 1 })}>${L.g ? 'Cancelar' : '🎯 Arriscar'}</button></div>` : ''}
    ${L.g ? '<p class="note"><b>Toque no rosto que você acha que é. Se errar, perde!</b></p>' : ''}
    <div class="faces">${v.c.map((c, i) => `<button class="fc ${v.down.includes(i) && !L.g ? 'down' : ''}" ${L.g ? act({ t: 'g', i }) : act({ t: 'flip', i })}>${p(c)}<small>${esc(c.w)}</small></button>`).join('')}</div>
    <div class="feed">${v.log.map(([q, t, r]) => `<p><b>${esc(api.name(q))}</b> ${esc(t)} <em>${r === 's' ? '✅ Sim' : '❌ Não'}</em></p>`).join('')}</div>`;
  },
  ui(m, api) { api.L.g = !api.L.g; },
};

// ── Quiz ──
const quiz = {
  id: 'quiz',
  drop(s, pid, ctx) { delete s.ans[pid]; if (!s.show && s.order.every(p => s.ans[p])) quiz.rev(s, ctx); }, name: 'Quiz Relâmpago', emoji: '⚡', cat: 'Festa', min: 1, max: 24, desc: 'Conhecimentos gerais contra o relógio.', rules: 'Todos respondem ao mesmo tempo. Quanto mais rápido acertar, mais pontos. Dá para incluir perguntas sobre a família.',
  options: [{ k: 'n', label: 'Perguntas', type: 'select', ch: [[5, '5'], [10, '10'], [20, '20']], def: 10 }, { k: 'time', label: 'Tempo', type: 'select', ch: [[10, '10 s'], [15, '15 s'], [25, '25 s']], def: 15 }, { k: 'own', label: 'Suas perguntas (uma por linha: pergunta | certa | errada | errada | errada)', type: 'text', def: '' }],
  setup(ctx) { const own = lines(ctx.opts.own).map(l => l.split('|').map(x => x.trim()).filter(Boolean)).filter(x => x.length >= 3).map(([q, ...a]) => ({ q, a: a.slice(0, 4) })), s = { order: [...ctx.players], score: zero(ctx.players), n: 0, qs: shuffle([...own, ...shuffle(QUIZ).slice(0, Math.max(0, ctx.opts.n - own.length))]).slice(0, +ctx.opts.n) }; quiz.go(s, ctx); return s; },
  join(s, pid) { s.order.push(pid); s.score[pid] = 0; },
  go(s, ctx) { const q = s.qs[s.n++]; s.q = q.q; s.alt = shuffle(q.a); s.r = s.alt.indexOf(q.a[0]); s.ans = {}; s.show = false; s.deadline = ctx.now + ctx.opts.time * 1000; },
  rev(s, ctx) { s.show = true; s.deadline = ctx.now + 4500; for (const [p, [i, t]] of Object.entries(s.ans)) if (i === s.r) s.score[p] += 50 + Math.round(50 * t); },
  action(s, pid, a, ctx) { if (s.show || s.ans[pid] || !s.order.includes(pid) || !(a.i in s.alt)) return; s.ans[pid] = [a.i, Math.max(0, (s.deadline - ctx.now) / (ctx.opts.time * 1000))]; if (Object.keys(s.ans).length >= s.order.length) quiz.rev(s, ctx); },
  tick(s, ctx) { if (ctx.now > s.deadline) { if (!s.show) quiz.rev(s, ctx); else if (s.n >= s.qs.length) finish(s, top(s.score)); else quiz.go(s, ctx); return true; } },
  view: (s, pid) => ({ n: s.n, total: s.qs.length, q: s.q, alt: s.alt, mine: s.ans[pid]?.[0], cnt: Object.keys(s.ans).length, tot: s.order.length, r: s.show || s.over ? s.r : null, who: s.show ? Object.entries(s.ans).map(([p, x]) => [p, x[0]]) : [] }),
  auto: (s, pid) => !s.show && !s.ans[pid] && Math.random() < .3 ? { i: Math.random() < .55 ? s.r : rnd(s.alt.length) } : null,
  render: (v, api) => `<p class="note">Pergunta ${v.n} de ${v.total} · ${v.cnt}/${v.tot} responderam</p><h2 class="cent q">${esc(v.q)}</h2><div class="alts">${v.alt.map((a, i) => `<button class="alt a${i} ${v.mine === i ? 'mine' : ''} ${v.r === null ? '' : v.r === i ? 'right' : 'wrong'}" ${act({ i })} ${v.mine !== undefined || v.r !== null ? 'disabled' : ''}><b>${'ABCD'[i]}</b> ${esc(a)} ${v.who.filter(w => w[1] === i).map(w => api.av(w[0])).join('')}</button>`).join('')}</div>`,
};

// ── Eu nunca ──
const nunca = {
  id: 'eununca',
  drop(s, pid) { delete s.ans[pid]; if (!s.show && s.order.every(p => p in s.ans)) { s.show = true; for (const p in s.ans) if (s.ans[p]) s.score[p]++; } }, name: 'Eu Nunca', emoji: '🙊', cat: 'Festa', min: 2, max: 24, desc: 'Confissões leves em família.', rules: 'Aparece uma frase “Eu nunca…”. Cada um responde em segredo se já fez. Quando todos respondem, aparece quem já fez, e quem fez marca um ponto de experiência. Sem vencedores: é para rir.',
  options: [{ k: 'n', label: 'Frases', type: 'select', ch: [[10, '10'], [15, '15'], [25, '25']], def: 10 }, { k: 'own', label: 'Suas frases (uma por linha, sem o “Eu nunca”)', type: 'text', def: '' }],
  setup: ctx => ({ order: [...ctx.players], score: zero(ctx.players), n: 0, fr: shuffle([...lines(ctx.opts.own), ...shuffle(NUNCA).slice(0, Math.max(0, ctx.opts.n - lines(ctx.opts.own).length))]).slice(0, +ctx.opts.n), ans: {}, show: false }),
  join(s, pid) { s.order.push(pid); s.score[pid] = 0; },
  action(s, pid, a, ctx) { if (!s.order.includes(pid)) return; const rev = () => { s.show = true; for (const p in s.ans) if (s.ans[p]) s.score[p]++; }; if (a.t === 'next') { if (!s.show) return pid === ctx.host ? rev() : undefined; if (++s.n >= s.fr.length) { s.n--; return finish(s, [], 'Os mais experientes: ' + (top(s.score).map(ctx.name).join(', ') || 'ninguém!')); } s.ans = {}; s.show = false; return; } if (s.show) return; s.ans[pid] = !!a.v; if (Object.keys(s.ans).length >= s.order.length) rev(); },
  view: (s, pid) => ({ n: s.n, total: s.fr.length, q: s.fr[s.n], order: s.order, mine: s.ans[pid], cnt: Object.keys(s.ans).length, show: s.show, yes: s.show ? Object.keys(s.ans).filter(p => s.ans[p]) : [] }),
  auto: (s, pid) => !s.show && s.ans[pid] === undefined ? { v: Math.random() < .5 } : null,
  render: (v, api) => `<p class="note">${v.n + 1} de ${v.total}</p><h2 class="cent q">Eu nunca ${esc(v.q)}</h2>${v.show ? `<div class="reveal"><small>Já fizeram:</small><div class="avs">${v.yes.map(p => `<span>${api.av(p)}<br>${esc(api.name(p))}</span>`).join('') || '<p>Ninguém! 😇</p>'}</div></div><div class="row"><button class="btn pri big" ${act({ t: 'next' })}>${NEXT}</button></div>` : `<div class="row"><button class="btn big red ${v.mine === true ? 'mine' : ''}" ${act({ v: 1 })}>🙊 Já fiz</button><button class="btn big pri ${v.mine === false ? 'mine' : ''}" ${act({ v: 0 })}>😇 Nunca</button></div><p class="note">${v.cnt}/${v.order.length} responderam</p>${api.host ? `<div class="row"><button class="btn" ${act({ t: 'next' })}>Revelar já</button></div>` : ''}`}`,
};

// ── Quem é mais provável ──
const provavel = {
  id: 'provavel',
  drop(s, pid) { for (const p in s.ans) if (p === pid || s.ans[p] === pid) delete s.ans[p]; }, name: 'Quem É Mais Provável?', emoji: '👉', cat: 'Festa', min: 3, max: 24, desc: 'A turma vota em quem combina com a frase.', rules: 'Leia a frase e vote na pessoa mais provável. Quem recebe mais votos leva a fama (e um ponto).',
  options: [{ k: 'n', label: 'Frases', type: 'select', ch: [[8, '8'], [12, '12'], [20, '20']], def: 8 }, { k: 'own', label: 'Suas frases (uma por linha)', type: 'text', def: '' }],
  setup: ctx => ({ order: [...ctx.players], score: zero(ctx.players), n: 0, fr: shuffle([...lines(ctx.opts.own), ...shuffle(PROVAVEL).slice(0, Math.max(0, ctx.opts.n - lines(ctx.opts.own).length))]).slice(0, +ctx.opts.n), ans: {}, show: false }),
  join(s, pid) { s.order.push(pid); s.score[pid] = 0; },
  action(s, pid, a, ctx) { if (!s.order.includes(pid)) return; const cnt = () => { const c = zero(s.order); Object.values(s.ans).forEach(p => c[p]++); return c; }, rev = () => { s.show = true; top(cnt()).forEach(p => s.score[p]++); }; if (a.t === 'next') { if (!s.show) return pid === ctx.host ? rev() : undefined; if (++s.n >= s.fr.length) { s.n--; return finish(s, top(s.score), 'Os mais lembrados da noite'); } s.ans = {}; s.show = false; return; } if (s.show || !s.order.includes(a.p)) return; s.ans[pid] = a.p; if (Object.keys(s.ans).length >= s.order.length) rev(); },
  view: (s, pid) => ({ n: s.n, total: s.fr.length, q: s.fr[s.n], order: s.order, mine: s.ans[pid], cnt: Object.keys(s.ans).length, show: s.show, votes: s.show ? s.ans : {} }),
  auto: (s, pid) => !s.show && !s.ans[pid] ? { p: pick(s.order) } : null,
  render(v, api) { const c = p => Object.values(v.votes).filter(x => x === p).length, m = Math.max(1, ...v.order.map(c)); return `<p class="note">${v.n + 1} de ${v.total} · ${v.cnt}/${v.order.length} votaram</p><h2 class="cent q">Quem é mais provável de ${esc(v.q)}?</h2><div class="pickrow">${v.order.map(p => `<button class="gcard ${v.mine === p ? 'on' : ''} ${v.show && c(p) === m ? 'win' : ''}" ${act({ p })} ${v.show ? 'disabled' : ''}><span class="pic">${api.av(p)}</span><b>${esc(api.name(p))}</b>${v.show ? `<small>${c(p)} voto${c(p) === 1 ? '' : 's'}</small>` : ''}</button>`).join('')}</div>${v.show || api.host ? `<div class="row"><button class="btn ${v.show ? 'pri big' : ''}" ${act({ t: 'next' })}>${v.show ? NEXT : 'Revelar já'}</button></div>` : ''}`; },
};

// ── Verdade ou Desafio ──
const verdade = {
  id: 'verdade',
  drop(s, pid, ctx, was) { if (was) verdade.spin(s); }, name: 'Verdade ou Desafio', emoji: '🍾', cat: 'Festa', min: 2, max: 24, desc: 'A garrafa gira e escolhe a vítima.', rules: 'A garrafa escolhe alguém, que decide: verdade ou desafio. Cumpriu, ganha ponto. Fugiu, não ganha.',
  options: [{ k: 'n', label: 'Rodadas', type: 'select', ch: [[10, '10'], [20, '20'], [40, '40']], def: 20 }, { k: 'v', label: 'Suas verdades (uma por linha)', type: 'text', def: '' }, { k: 'd', label: 'Seus desafios (um por linha)', type: 'text', def: '' }],
  setup(ctx) { const s = { order: [...ctx.players], score: zero(ctx.players), n: 0, total: +ctx.opts.n, V: [...shuffle(VERDADE), ...shuffle(lines(ctx.opts.v))], D: [...shuffle(DESAFIO), ...shuffle(lines(ctx.opts.d))] }; verdade.spin(s); return s; },
  join(s, pid) { s.order.push(pid); s.score[pid] = 0; },
  spin(s) { const o = s.order.filter(p => p !== s.turn); s.turn = pick(o.length ? o : s.order); s.n++; s.q = null; s.ang = (s.ang || 0) + 1080 + rnd(360); },
  action(s, pid, a, ctx) { if (pid !== s.turn && pid !== ctx.host) return NOT; if (!s.q) { const k = a.k === 'D' ? 'D' : 'V'; if (!s[k].length) s[k] = shuffle(k === 'D' ? DESAFIO : VERDADE); s.k = k; s.q = s[k].pop(); return; } if (a.t !== 'done') return; if (a.ok) s.score[s.turn]++; if (s.n >= s.total) finish(s, top(s.score)); else verdade.spin(s); },
  view: s => ({ n: s.n, total: s.total, q: s.q, k: s.k, ang: s.ang }),
  auto: (s, pid) => s.turn === pid ? s.q ? { t: 'done', ok: 1 } : { k: pick(['V', 'D']) } : null,
  render(v, api) { const my = v.turn === api.me || api.host; return `<p class="note">Rodada ${v.n} de ${v.total}</p><div class="bottle" style="transform:rotate(${v.ang}deg)">🍾</div><p class="bigmsg sm">${api.av(v.turn)} <b>${esc(api.name(v.turn))}</b></p>${v.q ? `<div class="reveal"><small>${v.k === 'V' ? 'Verdade' : 'Desafio'}</small><h2>${esc(v.q)}</h2></div>${my ? `<div class="row"><button class="btn pri big" ${act({ t: 'done', ok: 1 })}>Cumpriu!</button><button class="btn big" ${act({ t: 'done', ok: 0 })}>Fugiu</button></div>` : ''}` : my ? `<div class="row"><button class="btn pri big" ${act({ k: 'V' })}>Verdade</button><button class="btn red big" ${act({ k: 'D' })}>Desafio</button></div>` : '<p class="note">Escolhendo…</p>'}`; },
};

// ── Bingo ──
const LINES = [...range(5).map(r => range(5).map(c => r * 5 + c)), ...range(5).map(c => range(5).map(r => r * 5 + c)), range(5).map(i => i * 6), range(5).map(i => 4 + i * 4)];
const bingo = {
  id: 'bingo', name: 'Bingo', emoji: '🔢', cat: 'Festa', min: 1, max: 24, desc: 'Cartela automática e sorteio sozinho.', rules: 'Marque os números sorteados na sua cartela. Quando completar, aperte BINGO! O sistema confere na hora.',
  options: [{ k: 'win', label: 'Para ganhar', type: 'select', ch: [['line', 'Uma linha, coluna ou diagonal'], ['full', 'Cartela cheia']], def: 'line' }, { k: 'sp', label: 'Sorteio a cada', type: 'select', ch: [[3, '3 s'], [5, '5 s'], [8, '8 s'], [12, '12 s']], def: 5 }],
  setup: ctx => ({ order: [...ctx.players], win: ctx.opts.win, sp: +ctx.opts.sp, bag: shuffle(range(75).map(i => i + 1)), out: [], at: ctx.now + 3000, card: Object.fromEntries(ctx.players.map(p => { const c = range(5).map(k => shuffle(range(15)).slice(0, 5).map(x => x + 1 + k * 15)); return [p, range(25).map(i => i === 12 ? 0 : c[i % 5][(i / 5) | 0])]; })), mk: Object.fromEntries(ctx.players.map(p => [p, [12]])) }),
  good(s, p) { const ok = i => i === 12 || s.out.includes(s.card[p][i]) && s.mk[p].includes(i); return s.win === 'full' ? range(25).every(ok) : LINES.some(l => l.every(ok)); },
  action(s, pid, a, ctx) { const m = s.mk[pid]; if (!m) return 'Você está assistindo'; if (a.t === 'b') { if (!bingo.good(s, pid)) return 'Ainda não! Confira a cartela'; return finish(s, [pid], `BINGO de ${ctx.name(pid)}!`); } if (!(a.i in s.card[pid]) || a.i === 12) return; if (!s.out.includes(s.card[pid][a.i])) return 'Esse número ainda não saiu'; const i = m.indexOf(a.i); i < 0 ? m.push(a.i) : m.splice(i, 1); },
  tick(s, ctx) { if (ctx.now > s.at && s.bag.length) { s.out.push(s.bag.pop()); s.at = ctx.now + s.sp * 1000; return true; } if (!s.bag.length && ctx.now > s.at + 30000) { finish(s, [], 'Acabaram as bolas'); return true; } },
  view: (s, pid) => ({ out: s.out, card: s.card[pid], mk: s.mk[pid] }),
  auto(s, pid) { if (bingo.good(s, pid)) return { t: 'b' }; const i = s.card[pid].findIndex((n, i) => s.out.includes(n) && !s.mk[pid].includes(i)); return i >= 0 ? { i } : null; },
  render(v, api) { const l = v.out.at(-1), L = n => 'BINGO'[((n - 1) / 15) | 0]; return `<div class="ball" data-k="b${l || 0}">${l ? `<small>${L(l)}</small>${l}` : '…'}</div>${v.card ? `<div class="board bingo">${[...'BINGO'].map(c => `<b>${c}</b>`).join('')}${v.card.map((n, i) => `<button class="bn ${v.mk.includes(i) ? 'mk' : ''}" ${act({ i })}>${n || '★'}</button>`).join('')}</div><div class="row"><button class="btn red big" ${act({ t: 'b' })}>BINGO!</button></div>` : ''}<details><summary>Números sorteados (${v.out.length})</summary><p class="outs">${[...v.out].sort((a, b) => a - b).join(' · ')}</p></details>`; },
};

// ── General (Yam) ──
const sum = d => d.reduce((a, b) => a + b, 0), cts = d => { const c = Array(7).fill(0); d.forEach(x => c[x]++); return c; }, seq = d => { const u = new Set(d); let b = 0, r = 0; for (let i = 1; i < 7; i++) { r = u.has(i) ? r + 1 : 0; b = Math.max(b, r); } return b; };
const CATS = [...['Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis'].map((n, i) => [n, d => d.filter(x => x === i + 1).length * (i + 1)]), ['Trinca', d => Math.max(...cts(d)) >= 3 ? sum(d) : 0], ['Quadra', d => Math.max(...cts(d)) >= 4 ? sum(d) : 0], ['Full (3+2)', d => { const c = cts(d); return c.includes(3) && c.includes(2) ? 25 : 0; }], ['Sequência de 4', d => seq(d) >= 4 ? 30 : 0], ['Sequência de 5', d => seq(d) >= 5 ? 40 : 0], ['General (5 iguais)', d => Math.max(...cts(d)) === 5 ? 50 : 0], ['Livre', sum]];
const general = {
  id: 'general',
  drop(s, pid, ctx, was) { if (was) s.r = 0; if (s.order.every(p => Object.keys(s.sh[p]).length === CATS.length)) finish(s, top(s.score)); }, name: 'General (Yam)', emoji: '🎯', cat: 'Rapidinhos', min: 1, max: 8, desc: 'Cinco dados, três lances, treze combinações.', rules: 'Role os cinco dados até três vezes, segurando os que quiser (toque neles). Depois escolha onde marcar. Cada linha só pode ser usada uma vez. Somando 63 ou mais de Um a Seis, ganha 35 de bônus.',
  setup(ctx) { const order = shuffle(ctx.players); return { order, turn: order[0], d: [1, 2, 3, 4, 5], r: 0, cnt: 0, sh: Object.fromEntries(order.map(p => [p, {}])), score: zero(order) }; },
  tot: h => { const u = range(6).reduce((n, i) => n + (h[i] || 0), 0); return Object.values(h).reduce((a, b) => a + b, 0) + (u >= 63 ? 35 : 0); },
  action(s, pid, a) { if (s.turn !== pid) return NOT; if (a.t === 'roll') { if (s.r >= 3) return 'Escolha onde marcar'; const k = s.r ? a.keep || [] : []; s.d = s.d.map((x, i) => k.includes(i) ? x : 1 + rnd(6)); s.r++; s.cnt++; return; } if (!s.r) return 'Role os dados primeiro'; if (!(a.c in CATS) || a.c in s.sh[pid]) return 'Linha já usada'; s.sh[pid][a.c] = CATS[a.c][1](s.d); s.score[pid] = general.tot(s.sh[pid]); s.r = 0; s.turn = after(s, pid); if (s.order.every(p => Object.keys(s.sh[p]).length === CATS.length)) finish(s, top(s.score)); },
  auto(s, pid) { if (s.turn !== pid) return; if (s.r < 3) { const c = cts(s.d), m = c.lastIndexOf(Math.max(...c)); if (!s.r || Math.max(...c) < 5) return { t: 'roll', keep: range(5).filter(i => s.d[i] === m) }; } const f = range(CATS.length).filter(i => !(i in s.sh[pid])); return { c: f.sort((a, b) => CATS[b][1](s.d) - CATS[a][1](s.d) + (a === 12) * 5 - (b === 12) * 5)[0] }; },
  render(v, api) {
    const L = api.L, my = v.turn === api.me; if (!my || !v.r) L.k = []; L.k ||= [];
    return `<div class="row dice">${v.d.map((n, i) => `<button class="dbtn ${L.k.includes(i) ? 'keep' : ''}" ${my && v.r ? ui({ i }) : 'disabled'} aria-label="dado ${n}">${api.die(v.r || !my ? n : 0, L.k.includes(i) ? 'k' : v.cnt, i)}</button>`).join('')}</div>${my ? `<div class="row"><button class="btn pri big" ${ui({ roll: 1 })} ${v.r >= 3 ? 'disabled' : ''}>${v.r ? `Rolar de novo (${3 - v.r})` : 'Rolar os dados'}</button></div>${v.r ? '<p class="note">Toque nos dados para segurar, ou numa linha para marcar.</p>' : ''}` : ''}
    <div class="scroll"><table class="yam"><tr><th></th>${v.order.map(p => `<th class="${v.turn === p ? 'on' : ''}">${api.av(p)}<br>${esc(api.name(p))}</th>`).join('')}</tr>${CATS.map(([n, f], c) => `<tr><th>${n}</th>${v.order.map(p => `<td>${c in v.sh[p] ? v.sh[p][c] : p === api.me && my && v.r ? `<button class="btn sm" ${act({ c })}>${f(v.d)}</button>` : ''}</td>`).join('')}</tr>`).join('')}<tr class="tt"><th>Total</th>${v.order.map(p => `<td>${v.score[p]}</td>`).join('')}</tr></table></div>`;
  },
  ui(m, api) { const k = api.L.k; if (m.roll) return api.act({ t: 'roll', keep: k }); const i = k.indexOf(m.i); i < 0 ? k.push(m.i) : k.splice(i, 1); },
};

// ── Pedra, papel e tesoura ──
const G = ['✊', '✋', '✌️'], GN = ['Pedra', 'Papel', 'Tesoura'];
const ppt = {
  id: 'ppt',
  drop(s, pid, ctx) { delete s.ch[pid]; s.live = s.live.filter(p => p !== pid); if (s.nx) s.nx = s.nx.filter(p => p !== pid); if (!s.live.length || s.show && !s.nx.length) { s.live = [...s.order]; s.show = null; s.ch = {}; } else if (!s.show && s.live.every(p => p in s.ch)) ppt.res(s, ctx); }, name: 'Pedra, Papel e Tesoura', emoji: '✌️', cat: 'Rapidinhos', min: 2, max: 24, desc: 'Todos ao mesmo tempo, até sobrar um.', rules: 'Todos escolhem juntos. Se saírem só dois tipos, quem perdeu é eliminado; se sair tudo igual ou os três, joga de novo. O último em pé marca ponto. Quem fizer os pontos combinados vence.',
  options: [{ k: 'n', label: 'Pontos para vencer', type: 'select', ch: [[1, '1'], [2, '2'], [3, '3'], [5, '5']], def: 3 }],
  setup: ctx => ({ order: [...ctx.players], score: zero(ctx.players), n: +ctx.opts.n, live: [...ctx.players], ch: {}, show: null }),
  res(s, ctx) { const k = new Set(Object.values(s.ch)); s.wait = ctx.now + 3000; s.show = { ...s.ch }; if (k.size !== 2) { s.msg = 'Empate! De novo'; s.nx = s.live; s.ann = { n: (s.ann?.n || 0) + 1, win: [], tie: 'Empate!' }; } else { const [a, b] = [...k], w = (a - b + 3) % 3 === 1 ? a : b; s.nx = s.live.filter(p => s.ch[p] === w); s.msg = `${G[w]} ${GN[w]} vence!`; } if (s.nx.length === 1) { s.score[s.nx[0]]++; s.msg += ` Ponto de ${ctx.name(s.nx[0])}`; s.ann = { n: (s.ann?.n || 0) + 1, win: [s.nx[0]] }; } },
  action(s, pid, a, ctx) { if (!s.live.includes(pid)) return s.order.includes(pid) ? 'Você saiu desta rodada' : 'Você está assistindo'; if (s.show || !(a.i in G)) return; s.ch[pid] = a.i; if (s.live.every(p => p in s.ch)) ppt.res(s, ctx); },
  tick(s, ctx) { if (!s.show || ctx.now < s.wait) return; s.show = null; s.ch = {}; s.msg = ''; s.live = s.nx; if (s.live.length === 1) { if (s.score[s.live[0]] >= s.n) finish(s, s.live); s.live = [...s.order]; } return true; },
  view: (s, pid) => ({ order: s.order, live: s.live, show: s.show, ann: s.ann, rdy: Object.keys(s.ch), mine: s.ch[pid] }),
  auto: (s, pid) => !s.show && s.live.includes(pid) && !(pid in s.ch) ? { i: rnd(3) } : null,
  render: (v, api) => `<div class="pickrow">${v.order.map(p => `<div class="gcard ${v.live.includes(p) ? '' : 'dim'}"><span class="pic">${v.show && p in v.show ? G[v.show[p]] : v.live.includes(p) ? v.rdy.includes(p) ? '✅' : '💭' : '💤'}</span><small>${api.av(p)} ${esc(api.name(p))}</small></div>`).join('')}</div>${v.live.includes(api.me) && !v.show ? `<div class="row">${G.map((g, i) => `<button class="btn big hand3 ${v.mine === i ? 'pri' : ''}" ${act({ i })} aria-label="${GN[i]}">${g}<small>${GN[i]}</small></button>`).join('')}</div>` : ''}`,
};
export default [quem, caraacara, quiz, nunca, provavel, verdade, bingo, general, ppt];

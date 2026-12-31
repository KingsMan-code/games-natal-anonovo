import { act, esc, pick, shuffle, range, zero, top, finish, norm, near, text, NOT } from '../util.js?v=20261231191752';
import { buildCards, mix, DEF_CARDS } from '../data/cards.js?v=20261231191752';
const form = (o, ph, btn, max = 40) => `<form class="row say" data-form="${esc(JSON.stringify(o))}"><input name="w" maxlength="${max}" placeholder="${ph}" autocomplete="off" autocapitalize="off" enterkeyhint="send" required><button class="btn pri">${btn}</button></form>`;
export { form };

// ── Imagem e Ação ── fases: pick → play → show
const imagem = {
  id: 'imagem',
  drop(s, pid, ctx) { s.got = s.got.filter(p => p !== pid); s.feed = s.feed.filter(f => f.p !== pid); if (s.team && new Set(s.order.map(p => s.team[p])).size < 2) return finish(s, [], 'Um time ficou vazio'); if (s.drawer === pid) imagem.next(s, ctx); else if (s.ph === 'play' && !imagem.guessers(s).length) imagem.end(s, ctx); }, name: 'Imagem e Ação', emoji: '🎨', cat: 'Desenho e mímica', min: 2, max: 24, nobots: true, desc: 'Desenhe e a turma adivinha. Com as fotos e palavras de vocês!', rules: 'Na sua vez, escolha uma de três cartas e desenhe ou faça a mímica sem falar. No desenho, os outros digitam o palpite: quem acerta antes ganha mais. Na mímica (todos no mesmo lugar ou em chamada de vídeo), quem está fazendo toca no nome de quem acertou. Em times, só o time da vez adivinha. As fotos do álbum viram cartas.',
  options: [
    { k: 'mode', label: 'Como jogar', type: 'select', ch: [['draw', 'Só desenho'], ['mix', 'Desenho e mímica misturados']], def: 'draw' },
    { k: 'teams', label: 'Times', type: 'select', ch: [[0, 'Todos contra todos'], [2, '2 times'], [3, '3 times']], def: 0 },
    { k: 'time', label: 'Tempo', type: 'select', ch: [[45, '45 s'], [60, '60 s'], [90, '90 s'], [120, '2 min'], [180, '3 min']], def: 90 },
    { k: 'rounds', label: 'Voltas na mesa', type: 'select', ch: [[1, '1'], [2, '2'], [3, '3'], [5, '5']], def: 2 },
    { k: 'cards', label: 'Cartas', type: 'cards', def: DEF_CARDS }],
  setup(ctx) {
    const o = ctx.opts, order = shuffle(ctx.players), nt = +o.teams; if (nt && order.length < nt * 2) return `Para ${nt} times são precisas pelo menos ${nt * 2} pessoas`;
    const s = { order, mm: o.mode || 'draw', score: zero(order), n: -1, total: order.length * +o.rounds, deck: mix(buildCards(o.cards, ctx.photos, 6)), nt, team: nt ? Object.fromEntries(order.map((p, i) => [p, i % nt])) : null, feed: [] }; imagem.next(s, ctx); return s;
  },
  join(s, pid) { s.order.push(pid); s.score[pid] = 0; if (s.team) { const c = range(s.nt).map(t => Object.values(s.team).filter(x => x === t).length); s.team[pid] = c.indexOf(Math.min(...c)); } },
  next(s, ctx) {
    if (++s.n >= s.total) { if (!s.team) return finish(s, top(s.score)); const ts = range(s.nt).map(t => imagem.tsum(s, t)), m = Math.max(...ts); return finish(s, m ? s.order.filter(p => ts[s.team[p]] === m) : [], m ? `Time ${ts.map((x, i) => x === m ? i + 1 : 0).filter(Boolean).join(' e ')} com ${m} pontos` : 'Ninguém pontuou'); }
    s.drawer = s.order[s.n % s.order.length]; if (s.deck.length < 3) s.deck.push(...mix(buildCards(ctx.opts.cards, ctx.photos, 6)));
    s.ch = s.deck.splice(0, 3); s.card = null; s.ph = 'pick'; s.mode = s.mm === 'mix' ? pick(['draw', 'mime']) : s.mm; s.got = []; s.feed = []; s.hint = []; s.inkKey = ''; s.deadline = ctx.now + 25000;
  },
  tsum: (s, t) => s.order.filter(p => s.team[p] === t).reduce((n, p) => n + s.score[p], 0),
  guessers: s => s.order.filter(p => p !== s.drawer && (!s.team || s.team[p] === s.team[s.drawer])),
  begin(s, i, ctx) { s.card = s.ch[i] || s.ch[0]; s.ph = 'play'; s.t0 = ctx.now; s.deadline = ctx.now + ctx.opts.time * 1000; s.inkKey = s.mode === 'draw' ? 'ia' + s.n + '-' + ctx.now : ''; },
  end(s, ctx) { s.ph = 'show'; s.deadline = ctx.now + 7000; },
  hit(s, pid, ctx) { const f = Math.max(0, (s.deadline - ctx.now) / (ctx.opts.time * 1000)), p = 40 + Math.round(f * 60); s.got.push(pid); s.score[pid] += p; s.score[s.drawer] += s.got.length === 1 ? 50 : 15; s.feed.push({ k: s.fk = (s.fk || 0) + 1, p: pid, ok: 1 }); if (s.team || s.mode === 'mime' || s.got.length >= imagem.guessers(s).length) imagem.end(s, ctx); },
  inkOwner: s => s.ph === 'play' && s.mode === 'draw' ? s.drawer : null,
  action(s, pid, a, ctx) {
    const dr = pid === s.drawer;
    if (a.t === 'skip' && (dr || pid === ctx.host)) { if (s.ph === 'show') imagem.next(s, ctx); else if (s.ph === 'pick') imagem.next(s, ctx); else imagem.end(s, ctx); return; }
    if (a.t === 'pick') return dr && s.ph === 'pick' ? imagem.begin(s, a.i, ctx) : NOT;
    if (a.t === 'hit') return dr && s.ph === 'play' && s.mode === 'mime' && imagem.guessers(s).includes(a.p) ? imagem.hit(s, a.p, ctx) : NOT;
    if (a.t === 'g') { if (s.ph !== 'play') return 'Rodada encerrada'; if (dr) return 'Você não pode responder'; if (!imagem.guessers(s).includes(pid)) return 'Agora é a vez do outro time'; if (s.got.includes(pid)) return 'Você já acertou!'; const w = text(a.w, 40); if (!w) return; if (norm(w) === norm(s.card.w)) return imagem.hit(s, pid, ctx); s.feed.push({ k: s.fk = (s.fk || 0) + 1, p: pid, w, near: near(w, s.card.w) }); if (s.feed.length > 40) s.feed.shift(); }
  },
  tick(s, ctx) {
    if (ctx.now > s.deadline) { if (s.ph === 'pick') imagem.begin(s, 0, ctx); else if (s.ph === 'play') imagem.end(s, ctx); else imagem.next(s, ctx); return true; }
    if (s.ph === 'play' && s.mode === 'draw') { const f = (ctx.now - s.t0) / (ctx.opts.time * 1000), L = [...s.card.w].map((c, i) => /[\p{L}\d]/u.test(c) ? i : -1).filter(i => i >= 0), want = f > .75 ? 2 : f > .5 ? 1 : 0; if (s.hint.length < want && L.length > want + 2) { s.hint.push(pick(L.filter(i => !s.hint.includes(i)))); return true; } }
  },
  view(s, pid) { const dr = pid === s.drawer, see = dr || s.ph === 'show' || s.over; return { ph: s.ph, mode: s.mode, drawer: s.drawer, order: s.order, team: s.team, nt: s.nt, n: Math.min(s.n, s.total - 1), total: s.total, got: s.got, ch: dr && s.ph === 'pick' ? s.ch : null, card: see ? s.card : null, mask: s.card && s.mode === 'draw' ? [...s.card.w].map((c, i) => s.hint.includes(i) || !/[\p{L}\d]/u.test(c) ? c : '_').join('') : '', cat: s.card?.p ? '📷 É uma foto da turma!' : '', feed: s.feed.map(f => ({ ...f, near: f.p === pid && f.near })), can: imagem.guessers(s).includes(pid) && !s.got.includes(pid) }; },
  render(v, api) {
    const dr = v.drawer === api.me, nm = esc(api.name(v.drawer)), sc = v.team ? `<div class="versus">${range(v.nt).map(t => `<div class="tm${t}"><small>Time ${t + 1}: ${v.order.filter(p => v.team[p] === t).map(p => esc(api.name(p))).join(', ')}</small><b>${v.order.filter(p => v.team[p] === t).reduce((n, p) => n + v.score[p], 0)}</b></div>`).join('')}</div>` : '';
    const skip = (l) => dr || api.host ? `<button class="btn" ${act({ t: 'skip' })}>${l}</button>` : ''; let b = '';
    if (v.ph === 'pick') b = dr ? `<h2 class="cent">Escolha a sua carta para ${v.mode === 'mime' ? 'fazer a mímica' : 'desenhar'}</h2><div class="pickrow">${v.ch.map((c, i) => `<button class="gcard" ${act({ t: 'pick', i })}>${api.pic(c)}<b>${esc(c.w)}</b></button>`).join('')}</div><div class="row">${skip('Passar a vez')}</div>` : `<p class="bigmsg">${api.av(v.drawer)}<br>${nm} está escolhendo a carta…</p><div class="row">${skip('Pular')}</div>`;
    if (v.ph === 'play') {
      const feed = `<div class="feed">${v.feed.slice(-14).map(f => `<p class="${f.ok ? 'ok' : ''}"><b>${esc(api.name(f.p))}</b> ${f.ok ? 'acertou! 🎉' : esc(f.w)}${f.near ? ' <em>quase!</em>' : ''}</p>`).join('')}</div>`;
      // quem desenha vê os palpites passando no canto do quadro. São 4 vagas fixas: um palpite novo troca só a vaga dele e não reinicia o tempo dos outros
      const pops = dr ? `<div class="pops" aria-hidden="true">${range(4).map(i => { const f = v.feed.slice(-4).find(f => f.k % 4 === i); return f ? `<p data-k="pop${f.k}" style="order:-${f.k}" class="${f.ok ? 'ok' : ''}"><b>${esc(api.name(f.p))}</b> ${f.ok ? 'acertou! 🎉' : esc(f.w)}</p>` : '<p></p>'; }).join('')}</div>` : '';
      const head = dr ? `<div class="secret">${api.pic(v.card)}<div><small>${v.mode === 'mime' ? 'Faça a mímica de' : 'Desenhe'}</small><b>${esc(v.card.w)}</b></div></div>` : v.mode === 'draw' ? `<p class="mask" aria-label="${v.mask.length} caracteres">${[...v.mask].map(c => c === ' ' ? '<i class="sp"></i>' : `<i>${c === '_' ? '' : esc(c)}</i>`).join('')}</p><p class="note">${v.cat}</p>` : '';
      if (v.mode === 'draw') b = `${head}<div class="draw"><div class="padbox">${api.pad(v.inkKey, dr)}${pops}</div><div>${feed}${v.can ? form({ t: 'g' }, 'Seu palpite', 'Enviar') : dr ? '' : `<p class="note">${v.got.includes(api.me) ? 'Você acertou! 🎉' : 'Agora é o outro time que adivinha'}</p>`}</div></div>`;
      else b = dr ? `${head}<p class="note">Sem falar! Quando alguém acertar, toque no nome:</p><div class="row">${v.order.filter(p => p !== v.drawer && (!v.team || v.team[p] === v.team[v.drawer])).map(p => `<button class="btn pri" ${act({ t: 'hit', p })}>${api.av(p)} ${esc(api.name(p))}</button>`).join('')}</div>` : `<p class="bigmsg">🎭<br>${nm} está fazendo mímica.<br><small>${v.can ? 'Grite o seu palpite!' : 'Agora é o outro time que adivinha.'}</small></p>`;
      b += `<div class="row">${skip('Encerrar rodada')}</div>`;
    }
    if (v.ph === 'show') b = `<div class="reveal"><small>Era…</small>${api.pic(v.card)}<h2>${esc(v.card.w)}</h2><p>${v.got.length ? 'Acertaram: ' + v.got.map(p => esc(api.name(p))).join(', ') : 'Ninguém acertou desta vez'}</p></div><div class="row">${skip('Próxima')}</div>`;
    return `<p class="note">Rodada ${v.n + 1} de ${v.total}</p>${sc}${b}`;
  },
};

const mimica = { ...imagem, id: 'mimica', name: 'Mímica', emoji: '🎭', desc: 'Sem falar! Quem adivinha marca ponto.', rules: 'Na sua vez, escolha uma de três cartas e faça a mímica sem falar nem fazer som. Quem adivinhar grita, e você toca no nome da pessoa: ela ganha até 100 pontos, conforme a rapidez, e você ganha 50. Dá para jogar em times. Escolha os tipos de carta, escreva as suas palavras ou use as fotos da turma. Bom para jogar no mesmo lugar ou em chamada de vídeo.',
  options: imagem.options.filter(o => o.k !== 'mode'), setup: ctx => imagem.setup({ ...ctx, opts: { ...ctx.opts, mode: 'mime' } }) };

// ── Telefone sem Fio ── cada um tem uma corrente; alterna frase e desenho
const FR = ['Um gato dirigindo um caminhão', 'Papai Noel de férias na praia', 'Vovó andando de skate', 'Cachorro fazendo churrasco', 'Um peru fugindo da ceia', 'Astronauta comendo coxinha', 'Dinossauro escovando os dentes', 'Rena presa no engarrafamento', 'Tio dormindo no sofá', 'Boneco de neve no deserto', 'Girafa no elevador', 'Pinguim surfando', 'Um pão de queijo gigante', 'Vaca voando de balão'];
const telefone = {
  id: 'telefone', keep: true,
  drop(s, pid, ctx) { (s.gone ||= []).push(pid); telefone.fill(s, ctx); if (s.gone.length >= s.order.length - 1) finish(s, [], 'Todo mundo saiu'); },
  fill(s, ctx) { while (s.ph === 'go' && s.gone?.length) { for (const p of s.gone) { const c = s.ch[telefone.idx(s, p)]; if (c.length <= s.step) c.push({ by: p, ...(s.step % 2 ? { st: [] } : { w: s.step ? '(saiu do jogo)' : pick(FR) }) }); } if (!s.ch.every(c => c.length > s.step)) return; telefone.adv(s, ctx); } }, name: 'Telefone sem Fio', emoji: '☎️', cat: 'Desenho e mímica', min: 3, max: 12, nobots: true, desc: 'Frase vira desenho, que vira frase, que vira… confusão.', rules: 'Todos escrevem uma frase. Ela passa para o lado e vira desenho; o desenho passa e vira frase, e assim por diante. No fim, vejam juntos como cada ideia se transformou.',
  options: [{ k: 'time', label: 'Tempo por etapa', type: 'select', ch: [[60, '1 min'], [90, '1 min 30'], [150, '2 min 30'], [600, 'Sem pressa']], def: 90 }],
  setup(ctx) { const order = shuffle(ctx.players); return { order, step: 0, n: Math.min(order.length, 7), ch: order.map(() => []), ph: 'go', deadline: ctx.now + ctx.opts.time * 1000 }; },
  idx: (s, pid) => { const i = s.order.indexOf(pid), n = s.order.length; return i < 0 ? -1 : (i - s.step % n + n) % n; },
  adv(s, ctx) { s.ch.forEach((c, i) => { if (c.length <= s.step) c.push({ by: s.order[(i + s.step) % s.order.length], ...(s.step % 2 ? { st: [] } : { w: s.step ? '(sem palpite)' : pick(FR) }) }); }); if (++s.step >= s.n) { s.ph = 'show'; s.a = 0; s.k = 1; s.deadline = null; } else s.deadline = ctx.now + ctx.opts.time * 1000; },
  action(s, pid, a, ctx) {
    if (s.ph === 'show') { if (a.t !== 'next') return; if (s.k < s.n) s.k++; else if (s.a < s.ch.length - 1) { s.a++; s.k = 1; } else finish(s, [], 'Que viagem! Ninguém perde neste jogo.'); return; }
    const i = telefone.idx(s, pid); if (i < 0) return 'Você está assistindo'; const c = s.ch[i]; if (c.length > s.step) return 'Já enviou';
    if (s.step % 2) { if (!Array.isArray(a.st)) return; let n = 0; const st = []; for (const x of a.st.slice(0, 500)) { const p = (x.p || []).map(v => Math.round(+v) || 0); n += p.length; if (n > 14000) break; st.push({ c: /^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '#222222', w: Math.min(80, +x.w || 4), p }); } c.push({ by: pid, st }); } else { const w = text(a.w, 90); if (!w) return 'Escreva alguma coisa'; c.push({ by: pid, w }); }
    if (s.ch.every(c => c.length > s.step)) { telefone.adv(s, ctx); telefone.fill(s, ctx); }
  },
  tick(s, ctx) { if (s.ph === 'go' && ctx.now > s.deadline + 1500) { telefone.adv(s, ctx); telefone.fill(s, ctx); return true; } },
  view(s, pid) { if (s.ph === 'show') return { ph: 'show', own: s.order[s.a], a: s.a, tot: s.ch.length, items: s.ch[s.a].slice(0, s.k), end: s.k >= s.n && s.a === s.ch.length - 1 }; const i = telefone.idx(s, pid), c = s.ch[i]; return { ph: 'go', step: s.step, n: s.n, done: !c || c.length > s.step, play: !!c, prev: c && c.length === s.step ? c.at(-1) : null, wait: s.order.filter(p => s.ch[telefone.idx(s, p)].length <= s.step) }; },
  render(v, api) {
    if (v.ph === 'show') return `<h2 class="cent">A história de ${esc(api.name(v.own))} <small>(${v.a + 1}/${v.tot})</small></h2><div class="chain">${v.items.map((x, i) => `<div class="link">${api.av(x.by)}<div><small>${esc(api.name(x.by))}</small>${x.st ? api.still(x.st) : `<p>${esc(x.w)}</p>`}</div></div>`).join('')}</div><div class="row"><button class="btn pri big" ${act({ t: 'next' })}>${v.end ? 'Terminar' : 'Continuar'}</button></div>`;
    if (v.done) return `<p class="bigmsg">⏳<br>${v.play ? 'Enviado! ' : ''}Esperando ${v.wait.map(p => esc(api.name(p))).join(', ') || 'os outros'}…</p>`;
    const h = `<p class="note">Etapa ${v.step + 1} de ${v.n}</p>`;
    if (v.step % 2) return `${h}<h2 class="cent">Desenhe: “${esc(v.prev.w)}”</h2><div class="padbox solo">${api.pad('tel' + v.step, true, true)}</div><div class="row"><button class="btn pri big" data-ui='{"send":1}'>Enviar desenho</button></div>`;
    return `${h}<h2 class="cent">${v.step ? 'O que é isto?' : 'Escreva uma frase maluca'}</h2>${v.step ? api.still(v.prev.st) : ''}${form({ t: 'w' }, v.step ? 'Descreva o desenho' : 'Ex.: ' + FR[api.me.length * 3 % FR.length], 'Enviar', 90)}`;
  },
  ui(m, api, v) { api.act({ t: 'st', st: (api.L.pads?.['tel' + v.step] || []).map(({ c, w, p }) => ({ c, w, p })) }); },
  // se o tempo estourar, manda o que já foi desenhado
  late(v, api) { if (v.ph === 'go' && !v.done && v.step % 2 && api.L.sent !== v.step) { api.L.sent = v.step; telefone.ui({}, api, v); } },
};
export default [imagem, mimica, telefone];

import { Host, Guest, openBoard, newCode, store, MAXP } from './room.js?v=20261231203405';
import { dragging } from './drag.js?v=20261231203405';
import { LIST, GAMES, REV, SHOW } from './games/index.js?v=20261231203405';
import { PACKS, buildCards, packCards } from './data/cards.js?v=20261231203405';
import { esc, ui, ranking, defaults } from './util.js?v=20261231203405';
import { padHTML, mountPad, draw } from './pad.js?v=20261231203405';
import qrcode from '../vendor/qrcode.js?v=20261231203405';
const VERSION = '20261231203405';
// se o navegador abriu uma cópia antiga, busca a nova sozinho (uma vez só por versão)
async function fresh() {
  try { const { v } = await (await fetch('versao.json?' + Date.now(), { cache: 'no-store' })).json(); if (!/^\w+$/.test(v) || v === VERSION || new URLSearchParams(location.search).get('v') === v) return; if (S?.isHost && S.view && !S.view.v.over) return; location.replace(location.pathname + '?v=' + v + location.hash); } catch {}
}
const $ = s => document.querySelector(s), app = $('#app');
const AV = ['🎅', '🤶', '🦌', '⛄', '🎄', '🦃', '😎', '🤩', '🥳', '🤠', '👻', '🤡', '🦁', '🐱', '🐶', '🦊', '🐼', '🐸', '🦄', '🐙', '👽', '🧙', '👸', '⚽'];
const prof = store.get('prof', { name: '', av: AV[Math.floor(Math.random() * AV.length)] });
let board = null, rooms = {};
let S = null, up = false, L = {}, Lg = null, sheet = null, busy = '', cat = 'Todos', openPack = '', code = '';

// ── atualização do DOM sem perder foco ──
function sync(a, b) {
  const bs = [...b.childNodes]; let i = 0;
  for (const n of bs) { const o = a.childNodes[i]; if (!o) a.append(n); else if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.dataset?.k || '') !== (n.dataset?.k || '')) o.replaceWith(n); else if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; } else if (n.nodeType === 1) { attrs(o, n); if (!('keep' in o.dataset)) sync(o, n); if (o.nodeName === 'SELECT' && o.value !== n.value) o.value = n.value; } i++; }
  while (a.childNodes.length > i) a.lastChild.remove();
}
function attrs(o, n) {
  for (const x of [...o.attributes]) if (!n.hasAttribute(x.name) && x.name !== 'open') o.removeAttribute(x.name);
  for (const x of n.attributes) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value);
  if (o.nodeName === 'INPUT' && o.type === 'checkbox') o.checked = n.hasAttribute('checked');
}
const html = (el, h) => { const t = document.createElement('template'); t.innerHTML = h; sync(el, t.content); };

export const toast = m => { const d = document.createElement('div'); d.textContent = m; $('#toasts').append(d); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), 3500); };
const react = (e, pid) => { if (!RX.includes(e)) return; const d = document.createElement('div'); d.innerHTML = `<b>${e}</b><small>${esc(api.name(pid))}</small>`; d.style.left = 10 + Math.random() * 75 + '%'; $('#fx').append(d); setTimeout(() => d.remove(), 2600); };
const RX = ['😂', '👏', '🔥', '😱', '❤️', '🤬'];

// ── ferramentas entregues aos jogos ──
const player = id => S?.room?.players.find(p => p.id === id);
const avh = a => /^data:/.test(a || '') ? `<img class="av" src="${esc(a)}" alt="">` : `<span class="av">${esc(a || '🙂')}</span>`;
const api = {
  get me() { return S.me; }, get host() { return S.isHost; }, get L() { return L; }, toast, act: a => S.act(a), redraw: () => change(),
  name: id => player(id)?.name || 'Alguém', av: id => avh(player(id)?.av),
  pic: c => c.p ? S.photos[c.p] ? `<img class="pic" src="${S.photos[c.p]}" alt="foto">` : '<span class="pic">📷</span>' : `<span class="pic">${esc(c.e)}</span>`,
  vs: (o, l) => `<div class="legend">${o.map((p, i) => `<span class="${S.view.v.turn === p ? 'on' : ''}">${api.av(p)} ${esc(api.name(p))} <small>${l[i]}</small></span>`).join('')}</div>`,
  legend: (o, c, f) => `<div class="legend">${o.map((p, i) => `<span class="${S.view.v.turn === p ? 'on' : ''}"><i style="background:${c(p, i)}"></i>${api.av(p)} ${esc(api.name(p))}${f ? ` <small>${f(p)}</small>` : ''}</span>`).join('')}</div>`,
  quit: v => v.order.includes(S.me) && !v.over ? `<div class="row"><button class="btn sm" data-ask="Desistir da partida?" data-act='{"t":"quit"}'>Desistir</button></div>` : '',
  die: (n, k, i = 0) => `<svg class="die" data-k="d${k}-${i}" viewBox="0 0 30 30" role="img" aria-label="dado: ${n || 'ainda não rolado'}"><rect x="1" y="1" width="28" height="28" rx="6"/>${([[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n] || []).map(p => `<circle cx="${7 + p % 3 * 8}" cy="${7 + (p / 3 | 0) * 8}" r="2.7"/>`).join('')}</svg>`,
  pad: (k, e) => padHTML(k, e), still: st => `<canvas class="still" width="800" height="600" data-st="${esc(JSON.stringify(st))}"></canvas>`,
};

// ── telas ──
// aberto no localhost, o convite aponta para o site publicado: a sala é a mesma nos dois endereços
const SITE = /^(localhost|127\.|\[::1\])/.test(location.hostname) ? 'https://kingsman-code.github.io/games-natal-anonovo/' : location.origin + location.pathname;
const link = () => SITE + '#sala=' + S.room.code;
const home = () => `<main class="home"><header class="hero"><div class="tiles" aria-hidden="true"><i>♞</i><i>🎨</i><i>🃏</i><i>🎲</i></div><h1>Mesa da<br>Família</h1><p>${SHOW.length} jogos para a turma toda. Sem cadastro: é entrar na sala e jogar.</p></header>
<section class="panel">${code ? `<p class="note">Chamaram você para uma sala. Ponha o nome e entre.</p>` : ''}
<label class="fld">Seu nome<input id="nm" maxlength="18" value="${esc(prof.name)}" placeholder="Como te chamam?" autocomplete="nickname"></label>${avPick()}
${code ? `<button class="btn pri big full" data-do="join">Entrar na sala</button><button class="btn full" data-do="nocode">Ver todas as salas</button>` : `${openRooms()}<button class="btn ${liveRooms().length ? '' : 'pri'} big full" data-do="create">Criar uma sala</button>${store.get('last') && !liveRooms().some(r => r.code === store.get('last')) ? '<button class="btn full" data-do="resume">Voltar para a sala que eu criei</button>' : ''}`}</section>
${code ? '' : `<section class="panel invite site"><div>${qr(SITE)}</div><div><h2>QR do site</h2><p>Mostre na TV ou no celular. Quem apontar a câmera cai aqui, vê as salas abertas e escolhe em qual entrar.</p></div></section>`}<section class="shelf"><h2>Na prateleira</h2><div>${LIST.filter(show).map(g => `<span>${g.emoji} ${esc(g.name)}</span>`).join('')}</div></section></main>`;
const liveRooms = () => Object.values(rooms).filter(x => Date.now() - x.at < 16000);
const openRooms = () => { const r = liveRooms(); return `<h2>Escolha a sala</h2>${r.length ? `<div class="rooms">${r.map(x => `<button data-do="room:${x.code}" data-k="r${x.code}"><b>Sala de ${esc(x.name)}</b><small>${x.n} ${x.n === 1 ? 'pessoa' : 'pessoas'} · ${GAMES[x.g] ? 'jogando ' + esc(GAMES[x.g].name) : 'escolhendo o jogo'}</small><em>Entrar</em></button>`).join('')}</div>` : '<p class="note">Nenhuma sala aberta ainda. Quando alguém criar, ela aparece aqui sozinha.</p>'}`; };
const avPick = () => `<div class="avpick" role="group" aria-label="Seu avatar"><label class="avb ${/^data:/.test(prof.av) ? 'on' : ''}" title="Usar minha foto">${/^data:/.test(prof.av) ? avh(prof.av) : '📷'}<input type="file" accept="image/*" data-file="av" hidden></label>${AV.map(a => `<button type="button" class="avb ${prof.av === a ? 'on' : ''}" data-av="${a}">${a}</button>`).join('')}</div>`;
const here = () => S.room.players.filter(p => !p.left && !p.paper);
const roomName = () => 'Sala de ' + (player(S.room.hostId)?.name || '?');
const bar = () => { const r = S.room, off = !up ? 'Reconectando…' : S.lost ? 'Anfitrião sem sinal…' : ''; return `<header class="bar"><button class="logo" data-do="sheet:room">${esc(roomName())}</button><div class="ppl">${here().slice(0, 7).map(p => `<span class="${p.on ? '' : 'off'}" title="${esc(p.name)}">${avh(p.av)}</span>`).join('')}${here().length > 7 ? `<small>+${here().length - 7}</small>` : ''}</div><button class="btn sm" data-do="sheet:rank" aria-label="Ranking da noite">🏆</button><button class="btn sm" data-do="sheet:album" aria-label="Fotos da turma">📷</button><button class="btn sm" data-do="sheet:room">Convidar</button></header>${off ? `<p class="warn">${off}</p>` : ''}`; };
// jogos que a turma já testou e aprovou: ganham estrela, aba própria e vêm primeiro (acrescente o id aqui)
const rev = x => REV.includes(x.id), show = x => SHOW.includes(x.id);
const lobby = () => {
  const r = S.room, g = GAMES[r.gameId]; if (g) return setup(g); const cats = ['Todos', ...new Set(LIST.filter(show).map(g => g.cat))];
  const last = store.get('n:' + r.code, 0);
  return `<main class="lobby">${here().length < 2 ? `<section class="panel invite"><div>${qr()}</div><div><h2>Chame a turma</h2><p>Aponte a câmera do celular para o QR ou mande o link. Quem abrir o site também vê esta sala na lista.</p><button class="btn pri" data-do="share">Mandar o link</button></div></section>` : ''}
  <h2>${S.isHost ? 'O que vamos jogar?' : 'O anfitrião está escolhendo o jogo'}</h2>${S.isHost ? '' : '<p>Toque num jogo para ver as regras e pedir para jogar. Aproveite e coloque fotos no álbum: elas viram cartas.</p>'}
  <nav class="tabs">${cats.map(c => `<button class="${cat === c ? 'on' : ''}" data-do="cat:${esc(c)}">${esc(c)}</button>`).join('')}</nav>
  <div class="games">${LIST.filter(x => show(x) && (cat === 'Todos' || x.cat === cat)).map(x => `<button class="box k${LIST.indexOf(x) % 6}" ${S.isHost ? `data-do="pick:${x.id}"` : `data-do="rules:${x.id}"`}>${rev(x) ? '<span class="star" title="Já revisado" aria-label="já revisado">⭐</span>' : ''}<span class="em">${x.emoji}</span><b>${esc(x.name)}</b><small>${esc(x.desc)}</small><em>${x.min === x.max ? x.min : x.min + ' a ' + x.max} ${x.max === 1 ? 'pessoa' : 'pessoas'}</em>${wants(x.id)}</button>`).join('')}</div></main>`;
};
const wants = id => { const w = S.room.players.filter(p => p.want === id); return w.length ? `<span class="wants">${w.slice(0, 5).map(p => avh(p.av)).join('')} quer${w.length > 1 ? 'em' : ''} jogar</span>` : ''; };
const setup = g => {
  const r = S.room, o = { ...defaults(g), ...r.opts[g.id] }, h = S.isHost, dis = h ? '' : 'disabled', ps = r.players.filter(p => !p.left && (p.on || p.bot));
  return `<main class="setup"><div class="row left">${h ? '<button class="btn sm" data-do="pick:">← Outros jogos</button>' : ''}</div><header class="gh"><span class="em">${g.emoji}</span><div><h1>${esc(g.name)}</h1><p>${esc(g.rules)}</p></div></header>
  <section class="panel"><h3>Quem joga (${r.sel.length}) <small>${g.min === g.max ? g.min : `${g.min} a ${g.max}`} pessoas</small></h3><div class="row left">${ps.map(p => `<button class="chip ${r.sel.includes(p.id) ? 'on' : ''}" data-do="sel:${p.id}" ${dis}>${avh(p.av)} ${esc(p.name)}</button>`).join('')}${h && !g.nobots ? '<button class="chip" data-do="bot">+ 🤖 Robô</button>' : ''}</div>${here().length > ps.length ? '<p class="note">Quem está sem sinal não aparece aqui.</p>' : ''}</section>
  ${(g.options || []).length ? `<section class="panel opts"><h3>Opções</h3>${g.options.map(x => opt(x, o[x.k], dis)).join('')}</section>` : ''}
  ${h ? '<div class="sticky"><button class="btn pri big full" data-do="start">Começar</button></div>' : '<p class="bigmsg sm">Esperando o anfitrião começar…</p>'}</main>`;
};
const opt = (x, v, dis) => {
  if (x.type === 'select') return `<label class="fld in">${esc(x.label)}<select data-opt="${x.k}" ${dis}>${x.ch.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
  if (x.type === 'check') return `<label class="fld in">${esc(x.label)}<input type="checkbox" data-opt="${x.k}" ${v ? 'checked' : ''} ${dis}></label>`;
  if (x.type === 'text') return `<label class="fld">${esc(x.label)}<textarea data-opt="${x.k}" data-k="t-${x.k}" rows="3" ${dis}>${esc(v)}</textarea></label>`;
  if (x.type === 'multi') return `<div class="fld">${esc(x.label)}<div class="row left">${x.ch.map(([a, b]) => `<button class="chip ${v?.includes(a) ? 'on' : ''}" data-do="multi:${x.k}:${esc(a)}" ${dis}>${esc(b)}</button>`).join('')}</div></div>`;
  const n = buildCards(v, S.room.photos).length, P = PACKS[openPack];
  return `<div class="fld">${esc(x.label)} <small>${n} cartas no baralho</small><div class="row left">${Object.entries(PACKS).map(([k, p]) => `<button class="chip ${v.cats.includes(k) ? 'on' : ''}" data-do="pack:${x.k}:${k}" ${dis}>${p.icon} ${esc(p.name)}</button>`).join('')}<button class="chip photo ${v.photos ? 'on' : ''}" data-do="phot:${x.k}" ${dis}>📷 Nossas fotos (${S.room.photos.length})</button></div>
  <div class="row left"><button class="btn sm" data-do="sheet:album">Colocar fotos</button><label class="in">Ver e tirar cartas: <select data-pack><option value="">escolha</option>${Object.entries(PACKS).map(([k, p]) => `<option value="${k}" ${openPack === k ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label></div>
  ${P ? `<div class="cardsoff">${packCards(openPack, v.big).map(c => `<button class="${v.off.includes(c.w) || !v.cats.includes(openPack) ? '' : 'on'}" data-do="off:${x.k}:${esc(c.w)}" ${dis}><span>${c.e}</span>${esc(c.w)}</button>`).join('')}</div>` : ''}
  <label class="fld">Palavras da turma (separe por vírgula ou linha)<textarea data-opt="${x.k}" data-sub="custom" data-k="tc-${x.k}" rows="2" placeholder="Tio Zé dormindo, a viagem para a praia, o carro velho do vô" ${dis}>${esc(v.custom)}</textarea></label></div>`;
};
const game = () => {
  const { v, gid } = S.view, g = GAMES[S.room.gameId]; if (!g) return ''; if (Lg !== gid) { Lg = gid; L = {}; }
  const my = v.turn === S.me, play = S.room.sel.includes(S.me); let body; try { body = g.render(v, api); } catch (e) { console.error(e); body = '<p class="note">Atualizando…</p>'; }
  const t = v.turn && !v.over ? `<span class="turn ${my ? 'me' : ''}">${my ? 'Sua vez!' : 'Vez de ' + esc(api.name(v.turn))}</span>` : '';
  const sc = v.score && Object.keys(v.score).length > 1 ? `<div class="score">${Object.entries(v.score).sort((a, b) => b[1] - a[1]).map(([p, n]) => `<span class="${p === S.me ? 'me' : ''}">${api.av(p)} ${esc(api.name(p))} <b>${n}</b></span>`).join('')}</div>` : '';
  const w = v.over?.win || [], over = v.over ? `<section class="over ${w.includes(S.me) ? 'won' : ''}"><div class="avs">${w.map(p => `<span>${api.av(p)}</span>`).join('') || '🤝'}</div><h2>${w.length && !empate(v) ? (w.length === 1 ? esc(api.name(w[0])) + ' venceu!' : w.map(p => esc(api.name(p))).join(', ') + ' venceram!') : empate(v) ? 'Empate!' : 'Fim de jogo'}</h2><p>${esc(v.over.msg || '')}</p>${S.isHost ? '<div class="row"><button class="btn pri big" data-do="start">Jogar de novo</button><button class="btn big" data-do="end">Outro jogo</button><button class="btn big" data-do="sheet:rank">🏆 Ranking</button></div>' : '<p class="note">O anfitrião escolhe o próximo.</p>'}</section>` : '';
  return `<main class="game g-${g.id}"><div class="ghead"><h1>${g.emoji} ${esc(g.name)}</h1>${t}<span class="clock" data-k="clock" data-keep></span><button class="btn sm" data-do="rules:${g.id}" aria-label="Regras">?</button>${S.isHost && !v.over ? '<button class="btn sm" data-ask="Encerrar esta partida para todos?" data-do="end">Encerrar</button>' : ''}</div>${over}${sc}<p class="msg" aria-live="polite">${esc(v.msg || '')}</p>${play || v.over ? '' : '<p class="note">Você está assistindo a esta partida.</p>'}<div class="play" data-k="play-${gid}">${body}</div><div class="react">${RX.map(e => `<button data-do="rx:${e}">${e}</button>`).join('')}</div></main>`;
};
const qr = (u = link()) => { const q = qrcode(0, 'M'); q.addData(u); q.make(); return `<div class="qr">${q.createSvgTag({ scalable: true, margin: 2 })}</div>`; };
const sheets = {
  room: () => { const r = S.room; return `<h2>${esc(roomName())}</h2><div class="invite"><div>${qr()}</div><div><p>Quem ler o QR ou abrir o link entra direto.</p><button class="btn pri" data-do="share">Mandar o link</button></div></div><h3>Na sala (${here().length})</h3><ul class="plist">${ranking(r.hist, r.players).filter(p => !p.left).concat(r.players.filter(p => p.bot).map(p => ({ ...p, pts: 0 }))).map(p => `<li class="${p.on ? '' : 'off'}">${avh(p.av)} <span>${esc(p.name)}${p.id === r.hostId ? ' <small>anfitrião</small>' : ''}${p.paper ? ' <small>sem celular</small>' : p.on ? '' : ' <small>sem sinal</small>'}</span><b>${p.pts} pts</b>${S.isHost && p.id !== S.me ? `<button class="btn sm" data-ask="Remover ${esc(p.name)} da sala?" data-do="kick:${p.id}">Remover</button>` : ''}</li>`).join('')}</ul><h3>Você</h3><label class="fld">Nome<input id="nm2" maxlength="18" value="${esc(prof.name)}"></label>${avPick()}<div class="row"><button class="btn pri" data-do="saveprof">Salvar</button><button class="btn" data-ask="${S.isHost ? 'Fechar a sala para todo mundo?' : 'Sair da sala?'}" data-do="leave">${S.isHost ? 'Fechar a sala' : 'Sair da sala'}</button></div>${S.isHost ? '<p class="note">A sala mora neste aparelho: deixe esta página aberta enquanto jogam. Se recarregar, tudo volta de onde parou.</p>' : ''}`; },
  album: () => { const r = S.room; return `<h2>Álbum da turma</h2><p>Estas fotos viram cartas em Imagem e Ação, Memória, Quem Sou Eu?, Impostor e outros. O nome da foto é a resposta. São diminuídas no aparelho, cifradas no envio e ficam só com quem está na sala.</p><div class="row"><label class="btn pri big">Escolher fotos<input type="file" accept="image/*" multiple data-file="album" hidden></label></div>${busy ? `<p class="note">${esc(busy)}</p>` : ''}${pend.length ? `<h3>Quem ou o que é?</h3><div class="pend">${pend.map((p, i) => `<div data-k="${p.id}"><img src="${p.data}" alt=""><input data-pn="${i}" value="${esc(p.name)}" maxlength="30" placeholder="Ex.: Tia Maria"><button class="btn sm" data-do="pdel:${i}" aria-label="descartar">✕</button></div>`).join('')}</div><div class="row"><button class="btn pri big" data-do="padd">Colocar no álbum (${pend.length})</button></div>` : ''}<h3>No álbum (${r.photos.length}/${MAXP})</h3><div class="album">${r.photos.map(p => `<figure>${api.pic({ p: p.id })}<figcaption>${esc(p.name)}</figcaption>${S.isHost || p.by === S.me ? `<button data-ask="Tirar “${esc(p.name)}” do álbum?" data-do="phdel:${p.id}" aria-label="remover ${esc(p.name)}">✕</button>` : ''}</figure>`).join('') || '<p class="note">Nenhuma foto ainda.</p>'}</div>`; },
  rank: () => {
    const r = S.room, k = ranking(r.hist, r.players), h = S.isHost; return `<h2>🏆 Ranking da noite</h2>${r.hist.length ? `<ol class="rank">${k.map((p, i) => `<li class="${i < 3 && p.pts ? 'pos' + i : ''}"><b class="n">${i + 1}º</b>${avh(p.av)}<span>${esc(p.name)}<small>${p.best ? `${p.wins} vitória${p.wins === 1 ? '' : 's'} em ${p.n} jogo${p.n === 1 ? '' : 's'} · melhor em ${esc(p.best.name)}` : 'ainda não jogou'}</small></span><b>${p.pts}</b></li>`).join('')}</ol>` : '<p>Ainda não há pontos. Terminem um jogo ou lancem o resultado de um jogo de verdade.</p>'}
    <p class="note">Nos jogos daqui: 1º lugar 10, 2º lugar 6, 3º lugar 4, participação 1. Contam partidas com pelo menos duas pessoas.</p>
    ${h ? `<h3>Lançar jogo físico</h3><form data-phys data-k="phys"><label class="fld">Qual jogo?<input name="g" maxlength="36" placeholder="Ex.: Baralho, sinuca, dominó na mesa" required autocomplete="off"></label><div class="phys">${r.players.filter(p => !p.bot).map(p => `<label data-k="ph${p.id}">${avh(p.av)} <span>${esc(p.name)}</span><input name="${p.id}" type="number" step="1" min="-999" max="9999" inputmode="numeric" placeholder="–"></label>`).join('')}</div><p class="note">Deixe em branco quem não jogou.</p><button class="btn pri full">Somar no ranking</button></form><form class="row say" data-paper data-k="paper"><input name="w" maxlength="18" placeholder="Nome de quem está sem celular" autocomplete="off" required><button class="btn">Adicionar</button></form>` : '<p class="note">O anfitrião lança os pontos dos jogos físicos.</p>'}
    ${r.hist.length ? `<h3>Histórico</h3><ul class="plist hist">${[...r.hist].reverse().map(x => `<li data-k="h${x.id}"><span>${esc(x.name)}${x.real ? ' <em>físico</em>' : ''}<small>${Object.entries(x.pts).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${esc(api.name(p))} ${n}`).join(' · ')}</small></span>${h ? `<button class="btn sm" data-ask="Apagar este resultado do ranking?" data-do="delscore:${x.id}">Apagar</button>` : ''}</li>`).join('')}</ul>${h ? '<div class="row"><button class="btn" data-ask="Zerar os pontos de todo mundo? Não dá para desfazer." data-do="resetscores">🗑️ Zerar todas as pontuações</button></div>' : ''}` : ''}`;
  },
  rules: () => { const g = GAMES[sheet.id]; return `<h2>${g.emoji} ${esc(g.name)}</h2><p>${esc(g.rules)}</p>${S.view || S.isHost ? '' : `<div class="row"><button class="btn pri big" data-do="want:${g.id}">${player(S.me)?.want === g.id ? 'Retirar pedido' : '👍 Quero jogar este'}</button></div>`}`; },
  ask: () => `<h2>${esc(sheet.q)}</h2><div class="row"><button class="btn pri big" data-do="yes">Sim</button><button class="btn big" data-do="close">Não</button></div>`,
};
let pend = [];
function paint() {
  let h; if (!S) h = home(); else if (!S.room || !S.me) h = `<main class="wait"><p class="bigmsg">🎲<br>${up ? `Procurando a sala…` : 'Conectando…'}</p><p class="note">Se demorar, veja se o anfitrião está com a página aberta.</p><div class="row"><button class="btn" data-do="leave">Voltar</button></div></main>`;
  else h = bar() + (S.view ? game() : lobby());
  h += sheet && (S?.room || sheet.t === 'ask') ? `<div class="veil" data-do="close"></div><aside class="sheet" role="dialog" aria-modal="true" data-k="sh-${sheet.t}"><button class="shx btn sm" data-do="close" aria-label="Fechar">✕</button>${sheets[sheet.t]()}</aside>` : '';
  html(app, h); mount(); clock(); watch(); party(); announce();
}
// salas abertas: só escuta enquanto a pessoa está na tela inicial
async function watch() {
  const want = !S && !code; if (want && !board) { board = 'x'; try { const b = await openBoard(m => { if (!/^[A-Z0-9]{4,8}$/.test(m.code || '')) return; if (m.off) delete rooms[m.code]; else if (rooms[m.code] || Object.keys(rooms).length < 60) rooms[m.code] = { code: m.code, name: String(m.name || '?').slice(0, 18), n: +m.n || 1, g: m.g, at: Date.now() }; if (!S) change(); }); if (S || code) { b.close(); board = null; } else board = b; } catch (e) { console.warn(e); } }
  else if (!want && board && board !== 'x') { board.close(); board = null; }
}
setInterval(() => { if (board?.ping) { board.ping(); if (!S) change(); } }, 5000);
let won, seenAnn; 
const nomes = w => w.map(api.name).join(w.length === 2 ? ' e ' : ', ');
const empate = v => /empat/i.test(v.over.msg || '') || !!v.score && v.over.win.length > 1 && v.over.win.length === v.order?.length;
// anúncio grande no meio da tela: fim de partida em todos os jogos e fim de rodada onde há rodadas
const announce = () => {
  const v = S?.view?.v; if (!v) { seenAnn = null; return; } const k = S.view.gid + (v.over ? ':fim' : ':' + (v.ann?.n || 0)), old = seenAnn; seenAnn = k;
  if (!old || old === k || !v.over && (!v.ann || old.split(':')[0] !== String(S.view.gid))) return;
  const w = (v.over || v.ann).win || [], me = w.includes(S.me), plays = v.order?.includes(S.me), tie = v.over ? empate(v) : !w.length, duel = v.order?.length === 2;
  let em, t, sub = v.over ? v.over.msg || '' : '';
  if (tie) { em = '🤝'; t = v.over ? 'Empate!' : v.ann.tie; if (!v.over) sub = 'Ninguém pontua'; }
  else if (!w.length) { em = '🏁'; t = 'Fim de jogo'; }
  else if (me) { em = v.over ? '🏆' : '⭐'; t = v.over ? w.length > 1 ? 'Vocês ganharam!' : 'Você ganhou!' : 'Ponto seu!'; }
  else { em = plays && duel ? '😢' : v.over ? '🏆' : '⭐'; t = plays && duel && v.over ? 'Você perdeu' : v.over ? nomes(w) + (w.length > 1 ? ' venceram!' : ' venceu!') : 'Ponto de ' + nomes(w); if (plays && duel && v.over) sub = nomes(w) + ' venceu!'; }
  if (duel && v.score && !(v.over && !w.length)) sub += (sub ? ' · ' : '') + v.order.map(p => api.name(p) + ' ' + (v.score[p] || 0)).join(' x ');
  document.querySelectorAll('#fx .ann').forEach(x => x.remove()); const el = document.createElement('section'); el.className = 'ann ' + (tie || !w.length ? 'tie' : me ? 'won' : plays && duel ? 'lost' : ''); el.innerHTML = `<i>${em}</i><h2>${esc(t)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}`; $('#fx').append(el); setTimeout(() => el.remove(), v.over ? 4200 : 2900);
};
const party = () => { const o = S?.view?.v.over, k = o && S.view.gid; if (k && k !== won && !matchMedia('(prefers-reduced-motion:reduce)').matches && o.win.length) for (let i = 0; i < 46; i++) { const d = document.createElement('i'); d.className = 'cf'; d.style.cssText = `left:${Math.random() * 100}%;background:var(--p${i % 6});animation-delay:${Math.random() * .9}s;--r:${Math.random() * 900 - 450}deg`; $('#fx').append(d); setTimeout(() => d.remove(), 4200); } won = k; };
let rq; const change = () => { clearTimeout(rq); rq = setTimeout(paint, 12); };
function mount() {
  for (const el of app.querySelectorAll('[data-pad]')) { if (el.redraw) { el.redraw(); continue; } const k = el.dataset.pad; if (S.view.v.inkKey === k) mountPad(el, () => S.ink.st, m => S.sendInk(m)); else { const P = L.pads ||= {}; P[k] ||= []; const ink = { st: P[k] }; mountPad(el, () => P[k], m => { if (m.op === 'undo') P[k].pop(); else if (m.op === 'clear') P[k].length = 0; else { let s = P[k].find(x => x.id === m.id); if (!s) P[k].push(s = { id: m.id, c: m.c, w: m.w, p: [] }); if (m.op === 'end') s.p = m.p; else s.p.splice(m.o, m.p.length, ...m.p); } }); } }
  for (const c of app.querySelectorAll('canvas.still')) if (c.done !== c.dataset.st) { c.done = c.dataset.st; draw(c, JSON.parse(c.dataset.st)); }
  const f = app.querySelector('.feed'); if (f) f.scrollTop = 1e6;
}
function clock() { const v = S?.view?.v, el = $('.clock'); if (!el) return; if (!v?.deadline || v.over) { el.textContent = ''; return; } const s = Math.ceil((v.deadline - S.now()) / 1000); el.textContent = Math.max(0, s); el.classList.toggle('low', s <= 10); if (s <= 0) { try { GAMES[S.room.gameId]?.late?.(v, api); } catch (e) { console.error(e); } } }
setInterval(clock, 300);

// ── entrar e sair ──
const cb = { change, toast, react, net: u => { up = u; change(); }, ink: () => app.querySelectorAll('[data-pad]').forEach(e => e.redraw?.()), closed: why => { toast(why); quit(); } };
// uma aba só pode ser a anfitriã da sala; as outras entram como convidadas
const holdHost = c => !navigator.locks ? true : new Promise(r => navigator.locks.request('gna-host-' + c, { ifAvailable: true }, l => { r(!!l); return l ? new Promise(z => { free = z; }) : undefined; }));
let free = null;
async function enter(K, c) { if (!prof.name) { toast('Escreva o seu nome primeiro'); $('#nm')?.focus(); return; } store.set('prof', prof); code = c; if (K === Host && !await holdHost(c)) K = Guest; up = false; S = new K(cb); const me = S; if (K === Host) store.set('last', c); history.replaceState(null, '', '#sala=' + c); paint(); try { await S.open(c, prof); } catch (e) { console.error(e); if (S === me) { toast('Este navegador não conseguiu abrir a sala. Atualize-o ou use o Chrome.'); quit(); } } awake(); }
function quit() { const s = S; S = null; if (s) { if (s.isHost && store.get('last') === s.room?.code) store.del('last'); s.leave(); free?.(); free = null; } sheet = null; code = ''; pend = []; history.replaceState(null, '', location.pathname); paint(); }
async function awake() { try { if (S && !document.hidden) await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { S?.bus?.kick(); S?.ping?.call?.(S); awake(); change(); if (!S) fresh(); } });
addEventListener('online', () => S?.bus?.kick());
addEventListener('hashchange', () => { const c = fromHash(); if (c && c !== code) { if (S) return toast('Saia desta sala antes de entrar em outra'); code = c; paint(); } });
const fromHash = () => (location.hash.match(/sala=([A-Za-z0-9]{4,8})/) || [])[1]?.toUpperCase() || '';

// ── imagens ──
async function shrink(file, max, q, square) {
  const url = URL.createObjectURL(file); try {
    const im = new Image(); im.src = url; await im.decode(); let { naturalWidth: w, naturalHeight: h } = im, sx = 0, sy = 0; if (square) { const m = Math.min(w, h); sx = (w - m) / 2; sy = (h - m) / 2; w = h = m; }
    const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, sx, sy, w, h, 0, 0, c.width, c.height);
    let d; do { d = c.toDataURL('image/jpeg', q); q -= .15; } while (d.length > (square ? 12000 : 60000) && q > .1); return d;
  } finally { URL.revokeObjectURL(url); }
}
async function files(kind, fs) {
  if (kind === 'av') { try { prof.av = await shrink(fs[0], 96, .7, true); store.set('prof', prof); } catch { toast('Não consegui abrir essa imagem'); } return paint(); }
  const room = MAXP - S.room.photos.length - pend.length; if (fs.length > room) toast(`Cabem mais ${Math.max(0, room)} fotos`);
  for (const f of fs.slice(0, Math.max(0, room))) { busy = 'Preparando ' + f.name; paint(); try { pend.push({ id: Math.random().toString(36).slice(2), name: /^(img|dsc|pxl|wa|whatsapp|image|foto|screenshot|\d)/i.test(f.name) ? '' : f.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').slice(0, 30), data: await shrink(f, 420, .72) }); } catch { toast(`Não consegui abrir ${f.name}. Tente JPG ou PNG.`); } } busy = ''; paint();
}

// ── eventos ──
const cmds = {
  create: () => enter(Host, newCode()), room: c => { if (!prof.name) { toast('Escreva o seu nome primeiro'); $('#nm').focus(); return; } code = c; return cmds.join(); }, want: id => { S.want(id); sheet = null; }, join: () => enter(store.get('host:' + code) ? Host : Guest, code), nocode: () => { code = ''; history.replaceState(null, '', location.pathname); }, resume: () => enter(Host, store.get('last')),
  leave: () => quit(), sheet: t => { sheet = { t }; }, close: () => { sheet = null; }, cat: c => { cat = c; }, rules: id => { sheet = { t: 'rules', id }; }, yes: () => { const y = sheet.y; sheet = null; y(); },
  pick: id => { S.pick(id || null); scrollTo(0, 0); }, sel: id => S.toggle(id), bot: () => S.addBot(), start: () => { S.start(); scrollTo(0, 0); }, end: () => { S.end(); scrollTo(0, 0); }, kick: id => S.kick(id), rx: e => { if (Date.now() - (cmds.t || 0) > 400) { cmds.t = Date.now(); S.react(e); } },
  multi: (k, a) => { const v = [...cur(k)], i = v.indexOf(a); i < 0 ? v.push(a) : v.splice(i, 1); S.setOpt(k, v); }, pack: (k, p) => { const v = structuredClone(cur(k)), i = v.cats.indexOf(p); i < 0 ? v.cats.push(p) : v.cats.splice(i, 1); S.setOpt(k, v); }, phot: k => S.setOpt(k, { ...cur(k), photos: !cur(k).photos }),
  off: (k, w) => { const v = structuredClone(cur(k)), i = v.off.indexOf(w); if (!v.cats.includes(openPack)) { v.cats.push(openPack); const all = packCards(openPack, v.big).map(c => c.w); v.off = [...new Set([...v.off, ...all])].filter(x => x !== w); } else i < 0 ? v.off.push(w) : v.off.splice(i, 1); S.setOpt(k, v); },
  share: async () => { const d = { title: 'Mesa da Família', text: 'Entra na nossa sala de jogos!', url: link() }; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share(d); await navigator.clipboard.writeText(d.url); toast('Link copiado!'); } catch (e) { if (e.name !== 'AbortError') toast(d.url); } },
  delscore: id => S.delScore(id), resetscores: () => { if (S.isHost) { S.resetScores(); toast('Pontuação zerada!'); } }, saveprof: () => { const n = $('#nm2').value.trim(); if (!n) return toast('Escreva um nome'); prof.name = n; store.set('prof', prof); S.profile(prof); sheet = null; }, pdel: i => { pend.splice(i, 1); }, phdel: id => S.delPhoto(id),
  padd: () => { if (pend.some(p => !p.name.trim())) return toast('Dê um nome para cada foto: é a resposta do jogo'); pend.forEach(p => S.addPhoto({ id: p.id, name: p.name, data: p.data })); toast(pend.length > 1 ? 'Fotos no álbum!' : 'Foto no álbum!'); pend = []; },
};
const cur = k => S.room.opts[S.room.gameId]?.[k] ?? defaults(GAMES[S.room.gameId])[k];
const exec = d => { if (d.act) S?.act(JSON.parse(d.act)); else if (d.ui && S?.view) GAMES[S.room.gameId].ui(JSON.parse(d.ui), api, S.view.v); paint(); };
dragging(app, exec);
app.addEventListener('click', e => {
  const b = e.target.closest('[data-do],[data-act],[data-ui],[data-av]'); if (!b || b.disabled) return; const d = b.dataset;
  const run = () => { if (d.av) { prof.av = d.av; const n = $('#nm'); if (n) prof.name = n.value.trim(); } else if (d.act) S.act(JSON.parse(d.act)); else if (d.ui) { GAMES[S.room.gameId].ui(JSON.parse(d.ui), api, S.view.v); } else { const [c, ...a] = d.do.split(':'); cmds[c](...a); } paint(); };
  if (d.ask) { sheet = { t: 'ask', q: d.ask, y: run }; return paint(); } run();
});
app.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, o = Object.fromEntries(new FormData(f)); 
  if ('phys' in f.dataset) { const { g, ...p } = o, pts = Object.fromEntries(Object.entries(p).filter(x => x[1] !== '').map(([k, n]) => [k, Math.round(+n) || 0])); if (!Object.keys(pts).length) return toast('Coloque os pontos de pelo menos uma pessoa'); S.addScore('🎲 ' + g.trim(), pts); f.reset(); toast('Pontos no ranking!'); return paint(); }
  if ('paper' in f.dataset) { S.addPaper(o.w); f.reset(); return paint(); }
  S.act({ ...JSON.parse(f.dataset.form), ...o }); if (!('stay' in f.dataset)) f.reset(); paint();
});
let dt; app.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (t.id === 'nm') prof.name = t.value.trim(); if (d.pn) pend[d.pn].name = t.value;
  const f = t.closest('[data-draft]'); if (f) { clearTimeout(dt); dt = setTimeout(() => S?.view && S.act({ t: 'd', ...Object.fromEntries(new FormData(f)) }), 500); }
});
app.addEventListener('change', e => { const t = e.target, d = t.dataset; if (d.file) { const fs = [...t.files]; t.value = ''; if (fs.length) files(d.file, fs); } else if ('pack' in d) { openPack = t.value; paint(); } else if (d.opt) S.setOpt(d.opt, d.sub ? { ...cur(d.opt), [d.sub]: t.value } : t.type === 'checkbox' ? t.checked : t.value); });
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) { sheet = null; return paint(); } if (e.ctrlKey || e.metaKey || e.altKey || sheet || !S?.view || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const g = GAMES[S.room.gameId]; if (g?.key?.(e.key, api, S.view.v)) { e.preventDefault(); paint(); } });

code = fromHash(); paint(); fresh();
if (code && prof.name && store.get('host:' + code)) enter(Host, code);
else if (code && prof.name && store.get('tk:' + code)) enter(Guest, code);

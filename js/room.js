// Sala: o aparelho do anfitrião guarda o estado e valida as jogadas; cada convidado recebe só o que pode ver.
import { openBus, ticker } from './net.js?v=20261231203405';
import { GAMES } from './games/index.js?v=20261231203405';
import { defaults, award, dropFrom, norm } from './util.js?v=20261231203405';
const rid = (n = 10) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
export const newCode = () => rid(6).toUpperCase();
export const store = {
  get(k, d) { try { const v = localStorage.getItem('gna:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('gna:' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('gna:' + k); } catch {} },
};
const cut = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const okImg = d => typeof d === 'string' && d.length < 90000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d);
const okAv = a => okImg(a) && a.length < 16000 ? a : /^data:/.test(a) ? '🙂' : cut(a, 8) || '🙂';
export const MAXP = 60;

export class Ink { // desenho compartilhado ao vivo
  constructor() { this.k = ''; this.st = []; }
  key(k) { if (k !== this.k) { this.k = k; this.st = []; return true; } }
  sum() { return this.st.length * 100000 + this.st.reduce((n, s) => n + s.p.length, 0); }
  apply(m) {
    if (m.op === 'undo') this.st.pop();
    else if (m.op === 'clear') this.st = [];
    else if (m.op === 'all') this.st = m.st;
    else if (Array.isArray(m.p) && m.p.length < 8000 && this.st.length < 800) {
      let s = this.st.find(x => x.id === m.id);
      if (!s) this.st.push(s = { id: m.id, c: /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#222222', w: Math.min(80, +m.w || 4), p: [] });
      if (m.op === 'end') s.p = m.p.map(Number); else if (m.o <= s.p.length) s.p.splice(m.o, m.p.length, ...m.p.map(Number));
    }
  }
}

// Quadro de salas abertas: todas as salas aparecem nele enquanto o anfitrião está com a página aberta.
export const openBoard = (on, st = () => {}) => openBus('GNA-SALAS-ABERTAS', ['l'], (t, m) => on(m), st);

class Base {
  constructor(cb) { this.cb = cb; this.photos = {}; this.ink = new Ink(); this.off = 0; this.view = null; this.room = null; }
  now() { return Date.now() + this.off; }
  sendInk(op) { const m = { t: 'ink', pid: this.me, k: this.ink.k, ...op }; this.ink.apply(m); this.bus?.send('all', m); this.cb.ink(); }
  gotInk(m) { if (m.k === this.ink.k && this.view?.v.inkOwner === m.pid) { this.ink.apply(m); this.cb.ink(); } }
  react(e) { this.bus?.send('all', { t: 'react', e, pid: this.me }); this.cb.react(e, this.me); }
}

export class Host extends Base {
  isHost = true;
  async open(code, prof) {
    const old = store.get('host:' + code);
    const n = Date.now();
    if (old?.gameId === 'ludo' && old.state && !old.state.base6) { old.state = null; old.gid = 0; } // partida salva com a regra antiga
    if (old) { this.d = old; this.me = old.hostId; for (const p of old.photos) { const x = store.get('ph:' + p.id); if (x) this.photos[p.id] = x; } old.photos = old.photos.filter(p => this.photos[p.id]); this.profile(prof); }
    else { this.me = 'p1'; this.d = { code, hostId: 'p1', seq: 1, players: [{ id: 'p1', name: cut(prof.name, 18), av: okAv(prof.av), on: true, wins: 0 }], photos: [], hist: [], gameId: null, opts: {}, sel: ['p1'], state: null, gid: 0 }; }
    this.d.hist ||= []; this.rv = n; this.n = n; this.sent = {}; this.acks = {}; this.botAt = 0; this.seen = {};
    this.push(true);
    this.bus = await openBus(code, ['h', 'all'], (t, m) => this.recv(t, m), b => { this.cb.net(b.up); if (b.up) this.hb(); });
    this.stop = ticker(400, () => this.tick()); this.list();
  }
  async list() { if (this.board || this.boarding) return; this.boarding = true; const b = await openBoard(() => {}, () => this.announce()); this.boarding = false; if (this.gone) return b.close(); this.board = b; this.announce(); }
  announce(off) { const me = this.d.players.find(p => p.id === this.me); if (this.board) this.board.send('l', off ? { off: 1, code: this.d.code } : { code: this.d.code, name: me.name, n: this.d.players.filter(p => p.on).length, g: this.d.state ? this.d.gameId : '' }); }
  want(g, pid = this.me) { const p = this.d.players.find(x => x.id === pid); if (!p || !GAMES[g]) return; p.want = p.want === g ? '' : g; this.push(true); }
  pub() { const { state, seq, ...r } = this.d; return { ...r, rv: this.rv, players: r.players.map(({ token, ...p }) => p) }; }
  ctx() { return { now: Date.now(), players: this.d.sel, opts: { ...(GAMES[this.d.gameId] ? defaults(GAMES[this.d.gameId]) : {}), ...this.d.opts[this.d.gameId] }, photos: this.d.photos, host: this.me, name: id => this.d.players.find(p => p.id === id)?.name || '?' }; }
  push(room) {
    if (room) { this.rv = Math.max(this.rv + 1, Date.now()); this.room = this.pub(); this.bus?.send('all', { t: 'room', room: this.room }); }
    clearTimeout(this.sv); this.sv = setTimeout(() => store.set('host:' + this.d.code, this.d), 250);
    this.views(); this.cb.change();
  }
  viewOf(pid) { const g = GAMES[this.d.gameId], s = this.d.state; if (!g || !s) return null; const v = g.view ? g.view(s, pid, this.ctx()) : s; return JSON.parse(JSON.stringify({ over: s.over, turn: s.turn, score: s.score, deadline: s.deadline, msg: s.msg, inkKey: s.inkKey, inkOwner: g.inkOwner?.(s), ...v })); }
  views() {
    for (const p of this.d.players) {
      if (p.bot) continue; const v = this.viewOf(p.id), j = JSON.stringify([this.d.gid, v]);
      const o = this.sent[p.id]; if (o?.j === j) continue;
      this.sent[p.id] = { j, n: ++this.n, v };
      if (p.id === this.me) { this.view = v && { v, gid: this.d.gid }; this.ink.key(v?.inkKey || ''); } else if (p.on) this.sendView(p);
    }
  }
  sendView(p, err) { const o = this.sent[p.id]; if (o) this.bus?.send('c/' + p.token, { t: 'view', n: o.n, gid: this.d.gid, v: o.v, ack: this.acks[p.id] || [], err }); }
  hb() { this.bus?.send('all', { t: 'hb', rv: this.rv, now: Date.now(), ik: this.ink.k, is: this.ink.sum() }); }
  recv(topic, m) {
    if (topic === 'all') { if (m.t === 'ink') this.gotInk(m); if (m.t === 'react') this.cb.react(m.e, m.pid); return; }
    if (topic !== 'h' || typeof m.token !== 'string' || m.token.length < 12) return;
    let p = this.d.players.find(x => x.token === m.token);
    if (m.t === 'hello') {
      // voltou por outro navegador ou aba anônima: reassume o lugar (e os pontos) de quem tinha o mesmo nome e está sem sinal
      if (!p) { p = this.d.players.find(x => !x.bot && x.id !== this.me && norm(x.name) === norm(cut(m.name, 18)) && (!x.on || Date.now() - (this.seen[x.id] || 0) > 8000)); if (p) { if (p.token && p.token !== m.token) this.bus.send('c/' + p.token, { t: 'no', why: 'Você entrou por outro aparelho ou aba.' }); p.token = m.token; delete p.paper; delete this.sent[p.id]; this.acks[p.id] = []; if (!this.d.state) this.seat(p.id); this.views(); } }
      if (!p) {
        if (this.d.players.filter(x => !x.left).length >= 24) return this.bus.send('c/' + m.token, { t: 'no', why: 'A sala está cheia (24 pessoas).' });
        p = { id: 'p' + ++this.d.seq, token: m.token, wins: 0 }; this.d.players.push(p); if (!this.d.state) this.seat(p.id);
        this.cb.toast(cut(m.name, 18) + ' entrou na sala');
        const g = GAMES[this.d.gameId]; if (this.d.state && !this.d.state.over && g?.join) { this.d.sel.push(p.id); g.join(this.d.state, p.id, this.ctx()); }
      }
      let nm = cut(m.name, 18) || 'Convidado'; const dup = n => this.d.players.some(x => x !== p && x.name === n); if (this.d.players.some(x => x !== p && x.left && x.name === nm)) this.d.players.filter(x => x !== p && x.left && x.name === nm).forEach(x => { x.name = cut(x.name, 12) + ' (saiu)'; }); if (dup(nm)) { const b = nm.slice(0, 15); let i = 2; while (dup(`${b} ${i}`)) i++; nm = `${b} ${i}`; }
      Object.assign(p, { name: nm, av: okAv(m.av), on: true }); this.back(p); if (this.d.state && !this.d.sel.includes(p.id)) p.nx = true; this.seen[p.id] = Date.now();
      this.bus.send('c/' + p.token, { t: 'you', id: p.id }); this.push(true); this.sendView(p); return;
    }
    if (!p) return this.bus.send('c/' + m.token, { t: 'who' });
    this.seen[p.id] = Date.now(); if (!p.on) { p.on = true; this.back(p); if (!this.d.state) this.seat(p.id); else if (!this.d.sel.includes(p.id)) p.nx = true; this.push(true); }
    if (m.t === 'ping') { if (m.rv !== this.rv) this.bus.send('c/' + p.token, { t: 'room', room: this.room }); if (m.n !== this.sent[p.id]?.n) this.sendView(p); }
    else if (m.t === 'act') {
      const a = this.acks[p.id] ||= []; let err;
      if (!a.includes(m.aid)) { a.push(m.aid); if (a.length > 20) a.shift(); err = m.gid === this.d.gid ? this.play(p.id, m.a) : undefined; }
      this.sendView(p, err);
    }
    else if (m.t === 'inkreq') this.bus.send('c/' + p.token, { t: 'ink', k: this.ink.k, op: 'all', st: this.ink.st });
    else if (m.t === 'photo') this.addPhoto(m.ph, p.id);
    else if (m.t === 'want') this.want(m.g, p.id);
    else if (m.t === 'photodel') this.delPhoto(m.id, p.id);
    else if (m.t === 'photoreq') { for (const id of (m.ids || []).slice(0, 5)) if (this.photos[id]) this.bus.send('c/' + p.token, { t: 'photo', id, data: this.photos[id] }); }
    else if (m.t === 'bye') this.fall(p);
  }
  // na sala de espera, só quem está com sinal ocupa vaga
  // caiu ou saiu: deixa a sala e a partida na hora; ninguém joga por ele (os pontos ficam guardados para quando voltar)
  fall(p) {
    const s = this.d.state, g = GAMES[this.d.gameId]; if (s && !s.over && g && this.d.sel.includes(p.id)) {
      dropFrom(g, s, p.id, this.ctx()); if (!s.over && !this.d.players.some(x => x.id !== p.id && !x.bot && s.order.includes(x.id) && !s.gone?.includes(x.id))) { s.over = { win: [], msg: 'Todo mundo saiu da partida' }; s.turn = null; }
      if (s.over) s.counted = true;
    }
    p.on = false; p.left = true; this.d.sel = this.d.sel.filter(x => x !== p.id); this.cb.toast(p.name + ' saiu da sala'); this.push(true);
  }
  // quem chegou no meio de uma partida entra na próxima
  late() { for (const p of this.d.players) if (p.nx) { delete p.nx; if (p.on && !p.left) this.seat(p.id); } }
  back(p) { if (!p.left) return; delete p.left; const s = this.d.state, g = GAMES[this.d.gameId]; if (s && !s.over && g?.join && !s.order.includes(p.id)) { this.d.sel.push(p.id); g.join(s, p.id, this.ctx()); } }
  here(id) { return this.d.players.some(p => p.id === id && (p.on || p.bot)); }
  tidy() { if (!this.d.state) this.d.sel = this.d.sel.filter(id => this.here(id)); }
  seat(id) { this.d.sel = this.d.sel.filter(x => x === id || this.here(x)); if (!this.d.sel.includes(id) && this.d.sel.length < (GAMES[this.d.gameId]?.max ?? 24)) this.d.sel.push(id); }
  play(pid, a) {
    const g = GAMES[this.d.gameId]; if (!g || !this.d.state || this.d.state.over) return;
    const copy = structuredClone(this.d.state); let err;
    try { err = g.action(copy, pid, a, this.ctx()); } catch (e) { console.warn('jogada inválida', a, e); err = 'Jogada inválida'; }
    if (typeof err === 'string') return err;
    this.d.state = copy; this.done(); this.push(); return;
  }
  done() {
    const s = this.d.state; if (!s.over || s.counted) return; s.counted = true; let c = false;
    const hum = this.d.sel.filter(id => this.d.players.some(p => p.id === id && !p.bot)), g = GAMES[this.d.gameId];
    if (hum.length > 1) { const all = award(s, this.d.sel); this.log(`${g.emoji} ${g.name}`, Object.fromEntries(hum.map(p => [p, all[p]])), { nowin: !s.over.win?.length }); c = true; }
    for (const id of s.over.win || []) { const p = this.d.players.find(x => x.id === id); if (p) { p.wins++; c = true; } }
    if (c) setTimeout(() => this.push(true));
  }
  act(a) { const e = this.play(this.me, a); if (e) this.cb.toast(e); }
  tick() {
    const now = Date.now(); this.bus.ping();
    if (now - (this.lh || 0) > 4000) { this.lh = now; this.hb(); this.board?.ping(); this.announce(); }
    let ch = false; for (const p of [...this.d.players]) if (p.token && !p.left) { const q = now - (this.seen[p.id] ||= now); if (q > 60000) this.fall(p); else if (p.on && q > 20000) { p.on = false; ch = true; } }
    if (ch) { this.tidy(); this.push(true); }
    const g = GAMES[this.d.gameId], s = this.d.state; if (!g || !s || s.over) return;
    try { if (g.tick?.(s, this.ctx())) { this.done(); this.push(); } } catch (e) { console.error(e); }
    if (now - this.botAt > 1100 && g.auto) {
      this.botAt = now;
      for (const p of this.d.players) if (this.d.sel.includes(p.id) && p.bot) {
        const a = g.auto(this.d.state, p.id, this.ctx()); if (a) { this.play(p.id, a); if (this.d.state.over) break; }
      }
    }
  }
  profile(pr) { const p = this.d.players.find(x => x.id === this.me); p.name = cut(pr.name, 18); p.av = okAv(pr.av); if (this.bus) this.push(true); }
  addPhoto(ph, by = this.me) {
    if (!ph || !okImg(ph.data) || this.d.photos.length >= MAXP || this.photos[ph.id]) return;
    const id = 'f' + rid(7); this.photos[id] = ph.data; store.set('ph:' + id, ph.data);
    this.d.photos.push({ id, name: cut(ph.name, 30) || 'Foto', by }); this.bus?.send('all', { t: 'photo', id, data: ph.data }); this.push(true);
  }
  delPhoto(id, by = this.me) { const p = this.d.photos.find(x => x.id === id); if (!p || (by !== this.me && by !== p.by)) return; this.d.photos = this.d.photos.filter(x => x !== p); if (!this.d.state) delete this.photos[id]; store.del('ph:' + id); this.push(true); }
  // comandos do anfitrião
  log(name, pts, x = {}) { this.d.hist.push({ id: rid(6), name: cut(name, 40), pts, ...x }); if (this.d.hist.length > 250) this.d.hist.shift(); }
  addScore(name, pts) { this.log(name, pts, { real: 1 }); this.push(true); }
  delScore(id) { this.d.hist = this.d.hist.filter(h => h.id !== id); this.push(true); }
  resetScores() { this.d.hist = []; this.d.players.forEach(p => { p.wins = 0; }); this.push(true); }
  addPaper(name) { if (!cut(name, 18) || this.d.players.length >= 40) return; this.d.players.push({ id: 'p' + ++this.d.seq, name: cut(name, 18), av: '🙂', paper: true, on: false, wins: 0 }); this.push(true); }
  pick(id) { this.d.gameId = id; if (id) { const g = GAMES[id]; this.d.opts[id] = { ...defaults(g), ...store.get('opts:' + id, {}), ...this.d.opts[id] }; const on = this.d.players.filter(p => p.on || p.bot).map(p => p.id); this.d.sel = this.d.sel.filter(x => on.includes(x)); if (this.d.sel.length < g.min) this.d.sel = on; this.d.sel = this.d.sel.slice(0, g.max); } this.push(true); }
  setOpt(k, v) { (this.d.opts[this.d.gameId] ||= {})[k] = v; store.set('opts:' + this.d.gameId, this.d.opts[this.d.gameId]); this.push(true); }
  toggle(id) { this.tidy(); const g = GAMES[this.d.gameId]; if (this.d.sel.includes(id)) this.d.sel = this.d.sel.filter(x => x !== id); else if (this.d.sel.length < g.max) this.d.sel.push(id); else return this.cb.toast(`Este jogo aceita até ${g.max} pessoas`); this.push(true); }
  addBot() { const g = GAMES[this.d.gameId], n = ['Robô Zé', 'Robô Bia', 'Robô Tião', 'Robô Lu', 'Robô Nina', 'Robô Beto']; const c = this.d.players.filter(p => p.bot).length; if (c >= n.length) return; const p = { id: 'p' + ++this.d.seq, name: n[c], av: '🤖', bot: true, on: true, wins: 0 }; this.d.players.push(p); if (this.d.sel.length < (g?.max ?? 24)) this.d.sel.push(p.id); this.push(true); }
  kick(id) {
    const p = this.d.players.find(x => x.id === id); if (!p || id === this.me) return;
    if (p.token) this.bus.send('c/' + p.token, { t: 'no', why: 'O anfitrião removeu você da sala.' });
    this.fall(p); if (!this.d.state) this.d.players = this.d.players.filter(x => x !== p); this.push(true);
  }
  start() {
    this.d.sel = this.d.sel.filter(id => this.here(id)); if (this.d.state?.over) this.d.state = null; this.late();
    const g = GAMES[this.d.gameId], n = this.d.sel.length;
    if (n < g.min) return this.cb.toast(`Este jogo precisa de pelo menos ${g.min} pessoas`); if (n > g.max) return this.cb.toast(`Este jogo aceita até ${g.max} pessoas`);
    if (g.nobots && this.d.sel.some(id => this.d.players.find(p => p.id === id)?.bot)) return this.cb.toast('Este jogo é só para gente: tire os robôs');
    try { const s = g.setup(this.ctx()); if (typeof s === 'string') return this.cb.toast(s); this.d.state = s; } catch (e) { console.error(e); return this.cb.toast('Não consegui começar: confira as opções'); }
    this.d.gid = Date.now(); this.d.players.forEach(p => { p.want = ''; }); this.push(true);
  }
  end() { this.d.state = null; this.d.gid = 0; this.tidy(); this.late(); this.push(true); }
  leave() { this.gone = true; this.announce(true); this.board?.close(); this.bus?.send('all', { t: 'close' }); this.stop?.(); this.bus?.close(); for (const p of this.d.photos) store.del('ph:' + p.id); clearTimeout(this.sv); store.del('host:' + this.d.code); }
}

export class Guest extends Base {
  async open(code, prof) {
    this.code = code; this.prof = prof; this.pend = []; this.n = 0; this.last = Date.now(); this.want = {};
    let tk = store.get('tk:' + code); if (!tk) { tk = rid(20); store.set('tk:' + code, tk); }
    // duas abas no mesmo navegador viram duas pessoas
    if (navigator.locks) { const free = await new Promise(r => navigator.locks.request('gna-' + tk, { ifAvailable: true }, l => { r(!!l); return l ? new Promise(z => { this.unlock = z; }) : undefined; })); if (!free) { tk = sessionStorage.getItem('gna-tk' + code) || rid(20); sessionStorage.setItem('gna-tk' + code, tk); } }
    this.token = tk;
    this.bus = await openBus(code, ['all', 'c/' + tk], (t, m) => this.recv(m), b => { this.cb.net(b.up); if (b.up) this.hello(); });
    this.stop = ticker(1000, () => this.tick());
  }
  up(m) { this.bus.send('h', { ...m, token: this.token }); }
  hello() { this.up({ t: 'hello', ...this.prof }); }
  profile(p) { this.prof = p; this.hello(); }
  recv(m) {
    if (m.t !== 'ink' && m.t !== 'react') this.last = Date.now();
    if (m.t === 'you') { this.me = m.id; this.cb.change(); }
    else if (m.t === 'who') this.hello();
    else if (m.t === 'no') this.cb.closed(m.why);
    else if (m.t === 'close') this.cb.closed('O anfitrião encerrou a sala.');
    else if (m.t === 'room') { if (this.room && m.room.rv < this.room.rv) return; this.room = m.room; this.getPhotos(); this.cb.change(); }
    else if (m.t === 'view') {
      this.pend = this.pend.filter(a => !m.ack.includes(a.aid)); if (m.err) this.cb.toast(m.err);
      if (m.n < this.n) return; this.n = m.n; this.view = m.v && { v: m.v, gid: m.gid }; this.ink.key(m.v?.inkKey || ''); this.cb.change();
    }
    else if (m.t === 'hb') {
      this.off = this.off ? Math.max(this.off, m.now - Date.now()) : m.now - Date.now();
      if (this.me && m.rv !== this.room?.rv) this.ping();
      if (this.view?.v.inkOwner !== this.me && m.ik && m.ik === this.ink.k && m.is !== this.ink.sum()) { if (++this.bad >= 2) { this.bad = 0; this.up({ t: 'inkreq' }); } } else this.bad = 0;
    }
    else if (m.t === 'ink') { if (m.op === 'all' && m.k === this.ink.k) { this.ink.apply(m); this.cb.ink(); } else this.gotInk(m); }
    else if (m.t === 'photo') { if (okImg(m.data)) { this.photos[m.id] = m.data; clearTimeout(this.pt); this.pt = setTimeout(() => this.cb.change(), 120); } }
    else if (m.t === 'react') this.cb.react(m.e, m.pid);
  }
  getPhotos() { const now = Date.now(), ids = this.room.photos.map(p => p.id).filter(id => !this.photos[id] && now - (this.want[id] || 0) > 6000).slice(0, 5); if (ids.length) { ids.forEach(i => this.want[i] = now); this.up({ t: 'photoreq', ids }); } }
  ping() { this.up({ t: 'ping', rv: this.room?.rv, n: this.n }); }
  tick() {
    const now = Date.now(); this.bus.ping(); this.k = (this.k || 0) + 1;
    if (!this.me) { if (this.k % 3 === 0 && this.bus.up) this.hello(); } else if (this.k % 5 === 0) this.ping();
    if (this.room) this.getPhotos();
    for (const a of this.pend) if (now - a.at > 2500) { a.at = now; this.up(a.m); }
    const lost = now - this.last > 13000; if (lost !== this.lost) { this.lost = lost; this.cb.change(); }
  }
  act(a) { const aid = rid(8), m = { t: 'act', aid, a, gid: this.view?.gid }; this.pend.push({ aid, m, at: Date.now() }); this.up(m); }
  addPhoto(ph) { this.up({ t: 'photo', ph }); }
  delPhoto(id) { this.up({ t: 'photodel', id }); }
  want(g) { this.up({ t: 'want', g }); }
  leave() { if (this.bus) { this.up({ t: 'bye' }); this.stop?.(); this.bus.close(); } this.unlock?.(); }
}

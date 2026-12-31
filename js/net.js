// Transporte: cliente MQTT mínimo (QoS 0, via WebSocket) ligado a mais de um servidor público ao mesmo tempo.
// Tudo é cifrado (AES-GCM) com uma chave derivada do código da sala antes de sair do aparelho.
const URLS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };
const str = s => { const b = enc.encode(s); return cat([b.length >> 8, b.length & 255], b); };
const packet = (head, body) => { const l = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; l.push(d); } while (n); return cat([head], l, body); };
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');

class Broker {
  constructor(url, topics, onmsg, onstate) { Object.assign(this, { url, topics, onmsg, onstate, up: false, wait: 1000 }); this.open(); }
  open() {
    if (this.dead) return;
    let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch { return this.retry(); }
    this.ws = ws; ws.binaryType = 'arraybuffer'; let buf = new Uint8Array(0);
    const guard = setTimeout(() => { if (!this.up) ws.close(); }, 12000);
    ws.onopen = () => ws.send(packet(0x10, cat(str('MQTT'), [4, 2, 0, 50], str('fg' + hex(crypto.getRandomValues(new Uint8Array(9)))))));
    ws.onmessage = e => {
      this.last = Date.now(); buf = cat(buf, new Uint8Array(e.data));
      for (;;) {
        let i = 1, n = 0, m = 1, b; if (buf.length < 2) return;
        do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128);
        if (buf.length < i + n) return;
        const type = buf[0] >> 4, body = buf.subarray(i, i + n); buf = buf.slice(i + n);
        if (type === 2) { if (body[1]) return ws.close(); this.topics.forEach((t, k) => ws.send(packet(0x82, cat([0, k + 1], str(t), [0])))); }
        else if (type === 9) { if (!this.up) { this.up = true; this.wait = 1000; clearTimeout(guard); this.onstate(); } }
        else if (type === 3) { const l = body[0] * 256 + body[1]; this.onmsg(dec.decode(body.subarray(2, 2 + l)), body.slice(2 + l)); }
      }
    };
    ws.onclose = () => { clearTimeout(guard); if (this.ws !== ws) return; const was = this.up; this.up = false; if (was) this.onstate(); this.retry(); };
    ws.onerror = () => {};
  }
  retry() { if (this.dead) return; clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 1.8, 30000); }
  ping() {
    if (!this.up) return;
    if (Date.now() - this.last > 70000) { this.ws.close(); return; }
    if (Date.now() - (this.lp || 0) > 20000) { this.lp = Date.now(); this.ws.send(new Uint8Array([0xc0, 0])); }
  }
  pub(topic, data) { if (this.up && this.ws.readyState === 1) this.ws.send(packet(0x30, cat(str(topic), data))); }
  kick() { if (!this.up && !this.dead) { this.wait = 1000; if (!this.ws || this.ws.readyState > 1) { clearTimeout(this.rt); this.open(); } } }
  close() { this.dead = true; clearTimeout(this.rt); try { this.ws.close(); } catch {} }
}

async function pipe(data, S) { return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(S)).arrayBuffer()); }
const canZip = typeof CompressionStream !== 'undefined';

export async function openBus(code, subs, onmsg, onstate) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('games-natal-anonovo/1'), iterations: 200000 }, base, 512));
  const key = await crypto.subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const root = 'gna1/' + hex(bits.slice(0, 16)) + '/';
  const seen = new Set(), id = hex(crypto.getRandomValues(new Uint8Array(6)));
  let inq = Promise.resolve(), outq = Promise.resolve();
  const recv = (topic, data) => {
    if (data.length < 14) return;
    const iv = data.slice(0, 12), k = hex(iv); if (seen.has(k)) return;
    seen.add(k); if (seen.size > 4000) { const it = seen.values(); for (let i = 0; i < 2000; i++) seen.delete(it.next().value); }
    inq = inq.then(async () => {
      try {
        let p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data.slice(12)));
        p = p[0] ? await pipe(p.slice(1), new DecompressionStream('gzip')) : p.slice(1);
        const m = JSON.parse(dec.decode(p)); if (m.s !== id) onmsg(topic.slice(root.length), m);
      } catch (e) { console.warn('mensagem ignorada', e); }
    });
  };
  const bus = {
    brokers: [], get up() { return bus.brokers.some(b => b.up); },
    send(topic, m) {
      const raw = enc.encode(JSON.stringify({ ...m, s: id }));
      outq = outq.then(async () => {
        const zip = canZip && raw.length > 600;
        const body = cat([zip ? 1 : 0], zip ? await pipe(raw, new CompressionStream('gzip')) : raw);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const data = cat(iv, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body)));
        bus.brokers.forEach(b => b.pub(root + topic, data));
      }).catch(e => console.warn(e));
      return outq;
    },
    ping() { bus.brokers.forEach(b => b.ping()); }, kick() { bus.brokers.forEach(b => b.kick()); },
    close() { outq.then(() => setTimeout(() => bus.brokers.forEach(b => b.close()), 300)); },
  };
  bus.brokers = URLS.map(u => new Broker(u, subs.map(s => root + s), recv, () => onstate(bus)));
  return bus;
}

// Relógio em Worker: o navegador não o desacelera quando a aba do anfitrião fica em segundo plano.
export function ticker(ms, fn) {
  try {
    const w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`])));
    w.onmessage = fn; return () => w.terminate();
  } catch { const t = setInterval(fn, ms); return () => clearInterval(t); }
}

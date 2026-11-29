// presence.js — "how many people are here right now", with no backend of our own.
//
// GitHub Pages only serves static files, so there is no server to count visitors.
// Instead every open tab joins one topic on a public MQTT broker over WebSocket
// and publishes a tiny heartbeat. Each tab counts the distinct heartbeats it has
// heard recently. The only thing sent is a random per-tab id — no cookies, no
// personal data. A minimal MQTT 3.1.1 client is implemented below (QoS 0 only).
//
// Public brokers are best-effort. For guaranteed numbers, point this at your own
// broker or swap in a hosted realtime service; the interface is one callback.

const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const HEARTBEAT_MS = 25_000;
const TTL_MS = 70_000;
const MAX_PEERS = 5000;
const CONNECT_TIMEOUT_MS = 8000;

const enc = new TextEncoder();
const dec = new TextDecoder();
const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, body) {
  const len = [];
  let n = body.length;
  do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0);
  return new Uint8Array([type, ...len, ...body]);
}
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36).padStart(2, '0')).join('');

/**
 * @param {(s:{state:'connecting'|'on'|'off', count:number})=>void} onChange
 * @param {{room?:string}} [opts]
 */
export function startPresence(onChange, opts = {}) {
  const me = rid();
  const room = (opts.room || location.host || 'local').replace(/[^a-z0-9.-]/gi, '_');
  const topic = `ai-zero-to-hero/presence/v1/${room}`;
  const peers = new Map();
  let ws = null, beat = 0, sweep = 0, retry = 0, hang = 0, attempt = 0, reply = 0, state = 'connecting', closed = false;

  const emit = () => {
    const now = Date.now();
    for (const [id, t] of peers) if (now - t > TTL_MS) peers.delete(id);
    onChange({ state, count: state === 'on' ? peers.size + 1 : 0 });
  };
  const send = (bytes) => { if (ws && ws.readyState === 1) ws.send(bytes); };
  const publish = (kind) => send(packet(0x30, [...str(topic), ...enc.encode(`${kind}:${me}`)]));

  function onPublish(payload) {
    const [kind, id] = dec.decode(payload).split(':');
    // Anyone can publish to a public topic: accept only well-formed ids and cap the table.
    if (!id || id === me || !/^[0-9a-z]{12}$/.test(id)) return;
    if (kind === 'l') peers.delete(id);
    else if (kind !== 'h' && kind !== 'j') return;
    else if (!peers.has(id) && peers.size >= MAX_PEERS) return;
    else {
      peers.set(id, Date.now());
      // A newcomer asked who is here: answer once, after a random delay so replies do not stampede.
      if (kind === 'j' && !reply) reply = setTimeout(() => { reply = 0; publish('h'); }, 200 + Math.random() * 2300);
    }
    emit();
  }

  function open() {
    if (closed) return;
    const url = BROKERS[attempt % BROKERS.length];
    let buf = new Uint8Array(0);
    try { ws = new WebSocket(url, 'mqtt'); } catch { return fail(); }
    ws.binaryType = 'arraybuffer';
    const sock = ws;
    clearTimeout(hang);
    hang = setTimeout(() => { if (state !== 'on') { try { sock.close(); } catch { /* ignore */ } } }, CONNECT_TIMEOUT_MS); // a hung socket must not sit on "connecting" forever
    // CONNECT with clean-session + a Last Will: if this tab vanishes without saying goodbye,
    // the broker publishes "l:<id>" for us, so the count drops at once instead of after the TTL.
    ws.onopen = () => send(packet(0x10, [...str('MQTT'), 4, 0x06, 0, 90, ...str(`azh_${me}`), ...str(topic), ...str(`l:${me}`)]));
    ws.onmessage = (ev) => {
      const inc = new Uint8Array(ev.data);
      const next = new Uint8Array(buf.length + inc.length);
      next.set(buf); next.set(inc, buf.length); buf = next;
      for (;;) {
        if (buf.length < 2) return;
        let len = 0, mul = 1, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128 && i < 5);
        if (buf.length < i + len) return;
        const type = buf[0] >> 4, flags = buf[0] & 15, body = buf.subarray(i, i + len);
        buf = buf.slice(i + len);
        if (type === 2) {
          if (body[1] !== 0) return ws.close();
          send(packet(0x82, [0, 1, ...str(topic), 0]));
        } else if (type === 9) {
          clearTimeout(hang); state = 'on'; attempt = 0; emit();
          publish('j');
          clearInterval(beat); beat = setInterval(() => publish('h'), HEARTBEAT_MS);
          clearInterval(sweep); sweep = setInterval(emit, 5000);
        } else if (type === 3) {
          const tl = (body[0] << 8) | body[1];
          const idBytes = (flags >> 1) & 3 ? 2 : 0; // QoS > 0 carries a packet id
          onPublish(body.subarray(2 + tl + idBytes));
        }
      }
    };
    ws.onclose = () => { if (sock === ws) fail(); };
    ws.onerror = () => { try { ws.close(); } catch { /* already closed */ } };
  }

  function fail() {
    clearInterval(beat); clearInterval(sweep);
    if (closed) return;
    attempt++;
    peers.clear();
    state = attempt >= BROKERS.length * 2 ? 'off' : 'connecting';
    emit();
    clearTimeout(retry);
    retry = setTimeout(open, Math.min(60_000, 1500 * 2 ** Math.min(attempt, 5)));
  }

  const leave = () => publish('l');
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state === 'on') publish('h'); });

  emit();
  open();
  return () => { closed = true; leave(); clearInterval(beat); clearInterval(sweep); clearTimeout(retry); clearTimeout(hang); removeEventListener('pagehide', leave); try { ws && ws.close(); } catch { /* ignore */ } };
}

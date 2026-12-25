// Everything the game says to Steam and hears from it. With no app number, no Steam running, or a package that will not load, open() gives nothing and the game plays as it always did.
// sw is the steamworks.js package, or a pretend one in the tests. say(kind, a, b) carries news to the page.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
// the app number: desktop/steam.json, or WOLF_STEAM_APP for a try-out
const appId = () => { let n = process.env.WOLF_STEAM_APP; if (!n) try { n = JSON.parse(fs.readFileSync(path.join(__dirname, 'steam.json'), 'utf8')).app; } catch { /* no file, no number */ } n = Number(n); return Number.isSafeInteger(n) && n > 0 ? n : 0; };
const onDeck = () => process.env.SteamDeck === '1';
// Steam starts the game with "+connect_lobby 123" when somebody takes an invitation while it is shut
const invited = (argv) => { const i = argv.indexOf('+connect_lobby'), n = i >= 0 ? argv[i + 1] : ''; return /^\d{5,20}$/.test(n || '') ? n : null; };
const LAST = 1150, BULK = 512 * 1024, RELIABLE = 2, QUICK = 1, HEAD = 5; // a quick packet may be 1200 bytes and no more, a sure one a megabyte
// one text in as many packets as it takes: [squeezed or not, number, number, which piece, how many]
function packets(text, fast, no) { let b = Buffer.from(text), z = 0; if (b.length > 700) { const q = zlib.deflateRawSync(b, { level: 1 }); if (q.length < b.length) { b = q; z = 1; } } const step = fast ? LAST : BULK, n = Math.max(1, Math.ceil(b.length / step)), out = []; if (n > 255) return null; for (let i = 0; i < n; i++) out.push(Buffer.concat([Buffer.from([z | (fast ? 2 : 0), no & 255, no >> 8 & 255, i, n]), b.subarray(i * step, (i + 1) * step)])); return out; }
// and back again. A quick one that lost a piece is dropped whole, like the browser does it
class Joiner { constructor() { this.m = new Map(); }
  add(from, b) { if (b.length < HEAD) return null; const [f, l, h, i, n] = b; if (!n || i >= n) return null; const d = b.subarray(HEAD); let whole = d; if (n > 1) { const k = `${from} ${f & 2} ${l | h << 8}`; let q = this.m.get(k); if (!q || q.p.length !== n) this.m.set(k, q = { p: Array(n).fill(null), left: n }); if (q.p[i]) return null; q.p[i] = Buffer.from(d); if (--q.left) { if (this.m.size > 40) for (const [x] of this.m) { if (x.split(' ')[1] === '2') { this.m.delete(x); break; } } return null; } this.m.delete(k); whole = Buffer.concat(q.p); } try { return (f & 1 ? zlib.inflateRawSync(whole, { maxOutputLength: 8e6 }) : whole).toString(); } catch { return null; } }
  gone(from) { for (const k of [...this.m.keys()]) if (k.startsWith(from + ' ')) this.m.delete(k); } }
function open(sw, app, say, argv = process.argv) {
  let c; try { c = sw.init(app); } catch (e) { console.error('steam:', e.message || e); return null; }
  const me = String(c.localplayer.getSteamId().steamId64), CB = c.callback, hooks = [], join = new Joiner(), ask = new Map(); let lobby = null, busy = 0, no = 0, tick = null, call = invited(argv);
  const quiet = (f, d) => { try { return f(); } catch (e) { console.error('steam:', e.message || e); return d; } };
  const here = () => lobby ? quiet(() => lobby.getMembers().map(q => String(q.steamId64)), []).filter(q => q !== me) : [];
  const on = (k, f) => quiet(() => hooks.push(CB.register(k, f)));
  on(6 /* somebody wants a line to us */, ({ remote }) => { ask.set(String(remote), Date.now()); let_in(); });
  on(7 /* a line broke */, ({ remote }) => { const id = String(remote); join.gone(id); say('lost', id); });
  on(5 /* somebody came or went */, ({ lobby: l, user_changed: u, member_state_change: s }) => { if (!lobby || String(l) !== String(lobby.id)) return; const id = String(u); if (id === me) return; const came = s === 0 || s === 'Entered'; if (!came) join.gone(id); say(came ? 'came' : 'gone', id); group(); });
  on(8 /* an invitation was taken, or "join game" pressed on a friend */, ({ lobby_steam_id: l }) => api.call(l));
  // only those who stand in the same lobby are let in. One who is not there yet may still be on the way
  function let_in() { if (!ask.size) return; const l = here(); for (const [id, t] of ask) if (l.includes(id)) { ask.delete(id); quiet(() => c.networking.acceptP2PSession(BigInt(id))); } else if (Date.now() - t > 15000) ask.delete(id); }
  function hear() { let_in(); for (let i = 0; i < 400; i++) { const n = quiet(() => c.networking.isP2PPacketAvailable(), 0); if (!n) break; const p = quiet(() => c.networking.readP2PPacket(n)); if (!p) break; const from = String(p.steamId.steamId64), t = join.add(from, p.data.subarray(0, p.size ?? p.data.length)); if (t !== null) say('msg', from, t); } }
  const rich = (k, v) => quiet(() => c.localplayer.setRichPresence(k, v || undefined));
  const group = () => { rich('steam_player_group', lobby ? String(lobby.id) : ''); rich('steam_player_group_size', lobby ? String(here().length + 1) : ''); };
  const into = async (f) => { const n = ++busy; api.leave(1); const l = await f(); if (n !== busy) { quiet(() => l.leave()); throw new Error('Too late'); } lobby = l; tick ||= setInterval(hear, 4); group(); return String(l.id); };
  const api = { me, app,
    name: () => quiet(() => c.localplayer.getName(), ''), lang: () => quiet(() => c.apps?.currentGameLanguage?.(), '') || '', deck: () => onDeck() || !!quiet(() => c.utils.isSteamRunningOnSteamDeck(), false),
    call: (l) => { call = String(l); say('invite', call); }, asked: () => { const l = call; call = null; return l; },
    unlock: (l) => { let k = 0; for (const id of l) if (/^[A-Z0-9_]{2,40}$/.test(id) && !quiet(() => c.achievement.isActivated(id), true)) { quiet(() => c.achievement.activate(id)); k++; } return k; },
    presence: (o) => { for (const k of ['status', 'steam_display', 'where', 'field']) rich(k, String(o?.[k] ?? '').slice(0, 200)); },
    // anybody who knows the number may come in, and friends see "join game"
    open: (max) => into(() => c.matchmaking.createLobby(2, max)),
    enter: async (id) => lobby && String(lobby.id) === String(id) ? String(id) : into(() => c.matchmaking.joinLobby(BigInt(id))),
    who: () => here(), leave: (still) => { if (!still) busy++; if (lobby) quiet(() => lobby.leave()); lobby = null; clearInterval(tick); tick = null; ask.clear(); group(); },
    invite: () => lobby && quiet(() => { lobby.openInviteDialog(); return true; }, false),
    send: (to, text, fast) => { const l = packets(text, fast, no = no + 1 & 65535); if (!l) return; const id = BigInt(to); for (const b of l) quiet(() => c.networking.sendP2PPacket(id, fast ? QUICK : RELIABLE, b)); },
    type: (title, max, was) => c.utils.showGamepadTextInput(0, 0, title, max, was || ''),
    close: () => { api.leave(); for (const h of hooks) quiet(() => h.disconnect()); } };
  return api; }
module.exports = { appId, onDeck, invited, open, packets, Joiner };

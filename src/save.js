// What is remembered between sittings.
import { BASE } from './look.js';
const KEY = 'wolfnote';
const DEF = () => ({ v: 1, name: '', echo: 0, typed: false, outfits: [], look: BASE(), keys: {}, set: { sens: 1, fov: 0, shake: 1, quality: 'auto', master: 0.8, sfx: 0.9, music: 0.6, invert: false, hud: 1, map: 1, fps: false, diff: 'borz' }, own: [], worn: [], best: { hunt: 0, wave: 0, bout: 0, kills: 0, chain: 0, hunts: 0, won: 0, daily: {} }, run: null, seen: {}, pack: null, rivals: [], hollowed: [], slots: null, voiceUse: {}, fistUse: { n: 0 }, calls: null, foes: {}, lessons: {}, kin: { list: [], out: [], met: {} }, camp: null, fins: {}, tale: { act: 0, heard: [], end: null } });
export function load() { const d = DEF(); try { const s = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('borz2') || 'null'); if (s && typeof s === 'object') { for (const k in d) if (s[k] !== undefined && s[k] !== null) d[k] = typeof d[k] === 'object' && d[k] && !Array.isArray(d[k]) ? { ...d[k], ...s[k] } : s[k]; } } catch { /* first time, or blocked */ } return d; }
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } }

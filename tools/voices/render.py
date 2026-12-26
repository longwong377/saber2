# Records every line in the game. The voices are Kokoro-82M (Apache-2.0), blended and tuned into one throat for each person in CAST.
#   python3 -m venv v && v/bin/pip install "misaki[en]" kokoro-onnx soundfile scipy        (Python 3.12, and ffmpeg on the path)
#   get kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0
#   node tools/voices/lines.mjs > lines.json && v/bin/python tools/voices/render.py lines.json <folder with the two files> <folder to keep takes in>
# Only lines without a take are made. Then all of them are packed into assets/voices and listed in src/voicelist.js.
import sys, os, json, hashlib, subprocess, struct, re, glob
from fractions import Fraction
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
SR, ROOT = 24000, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# v: whose voices go in and how much of each. pitch: under one is a bigger, older body. speed: how quick. eq: [Hz, dB, Q]
CAST = {
  'haro': dict(v={'am_onyx': .7, 'bm_george': .3}, pitch=.92, speed=.88, eq=[[160, 2, .8]]),
  'marrow': dict(v={'bm_fable': .6, 'am_santa': .4}, pitch=1, speed=1.06, eq=[[220, 1.5, .8]]),
  'tolla': dict(v={'bf_emma': .5, 'af_kore': .5}, pitch=.95, speed=1.08),
  'penny': dict(v={'bm_daniel': .5, 'am_puck': .5}, pitch=1.08, speed=1.14),
  'auntie': dict(v={'bf_emma': .8, 'bf_alice': .2}, pitch=.95, speed=.93, eq=[[250, 1.5, .8]]),
  'oren': dict(v={'bm_lewis': .6, 'am_echo': .4}, pitch=.97, speed=.88),
  'conductor': dict(v={'bm_lewis': .6, 'am_echo': .4}, pitch=.93, speed=.9, room=.16, under=.1),
  'issa': dict(v={'af_heart': .5, 'bf_lily': .5}, pitch=1.05, speed=.94),
  'duke': dict(v={'bm_fable': .5, 'bm_daniel': .5}, pitch=.93, speed=.88),
  'cart': dict(v={'am_fenrir': .6, 'bm_lewis': .4}, pitch=1, speed=1.14),
  'jar': dict(v={'af_sky': .5, 'bf_lily': .5}, pitch=1.22, speed=.86, band=[320, 3800], room=.12),
  'm1': dict(v={'bm_lewis': .5, 'am_michael': .5}, pitch=.98, speed=1),
  'm2': dict(v={'bm_daniel': .5, 'am_fenrir': .5}, pitch=1.04, speed=1.05),
  'w1': dict(v={'bf_emma': .4, 'af_sarah': .6}, pitch=.98, speed=1.02),
  'w2': dict(v={'bf_isabella': .6, 'af_heart': .4}, pitch=1.04, speed=1.03),
}
SAID = {'Haro': 'hˈɑːɹQ', 'Oren': 'ˈɔːɹən', 'Issa': 'ˈiːsə', 'Una': 'jˈuːnə', 'Brede': 'bɹˈiːd'}
LINES, MODEL, TAKES = sys.argv[1:4]; os.makedirs(TAKES, exist_ok=True)
lines = json.load(open(LINES)); path = lambda w, t: os.path.join(TAKES, w + '-' + hashlib.sha1(json.dumps([CAST[w], t], sort_keys=True).encode()).hexdigest()[:16] + '.wav')

def peak(x, f, db, q):
  w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); A = 10 ** (db / 40); c = np.cos(w); a0 = 1 + al / A
  return sosfilt([[(1 + al * A) / a0, -2 * c / a0, (1 - al * A) / a0, 1, -2 * c / a0, (1 - al / A) / a0]], x)
def level(x, n=480): k = len(x) // n; return np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12)
def finish(a, c):
  a = sosfilt(butter(2, 65, 'highpass', fs=SR, output='sos'), a.astype(np.float64)); 
  e = level(a, 240); on = np.where(e > e.max() * .012)[0]; a = a[max(0, on[0] * 240 - 480):min(len(a), on[-1] * 240 + 240 + 1920)].copy()
  if 'band' in c: a = sosfilt(butter(2, c['band'], 'bandpass', fs=SR, output='sos'), a)
  for f, db, q in c.get('eq', []): a = peak(a, f, db, q)
  if 'under' in c: # somebody bigger, standing right behind him
    import librosa; a = a + c['under'] * librosa.effects.pitch_shift(a, sr=SR, n_steps=-7, n_fft=1024)[:len(a)]
  if 'room' in c: # a big empty room, made of noise that dies away
    r = np.random.default_rng(7); n = int(SR * .9); ir = r.standard_normal(n) * np.exp(-np.arange(n) / (SR * .16)); ir = sosfilt(butter(1, [250, 3200], 'bandpass', fs=SR, output='sos'), ir); ir /= np.sqrt((ir ** 2).sum()); d = np.concatenate([a, np.zeros(int(SR * .45))]); a = d + c['room'] * np.concatenate([np.zeros(int(SR * .018)), fftconvolve(d, ir)])[:len(d)]
  n = int(SR * .006); a[:n] *= np.linspace(0, 1, n); n = min(len(a) // 3, int(SR * (.2 if 'room' in c else .05))); a[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
  e = level(a); g = .1 / np.sqrt((e[e > e.max() * .15] ** 2).mean()); a = a * g; m = np.abs(a) # everybody at the same height. What sticks out is bent, not cut
  return np.where(m < .5, a, np.sign(a) * (.5 + .4 * np.tanh((m - .5) / .4))).astype(np.float32)

PART, OF = map(int, os.environ.get('PART', '0/1').split('/')) # several at once, one thread each, is the quickest: PART=0/3 PART=1/3 PART=2/3
todo = [(w, t) for i, (w, t, *_) in enumerate(lines) if i % OF == PART and not os.path.exists(path(w, t))]; print(len(lines), 'lines,', len(todo), 'to record', flush=True)
if todo and not os.environ.get('PACK'): # PACK=1 only packs what there is
  import onnxruntime as ort; from kokoro_onnx import Kokoro; from misaki import en, espeak
  so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('THREADS', 1)); so.add_session_config_entry('session.intra_op.allow_spinning', '0'); K = Kokoro.from_session(ort.InferenceSession(MODEL + '/kokoro-v1.0.onnx', so, providers=['CPUExecutionProvider']), MODEL + '/voices-v1.0.bin'); G = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True)); ST = {w: sum(K.get_voice_style(k) * x for k, x in c['v'].items()) / sum(c['v'].values()) for w, c in CAST.items()}
  for i, (w, t) in enumerate(todo):
    c = CAST[w]; s = re.sub(r'\b(' + '|'.join(SAID) + r')\b', lambda m: f'[{m[0]}](/{SAID[m[0]]}/)', re.sub(r'\b[A-Z]{2,}\b', lambda m: m[0].capitalize() if m.start() == 0 else m[0].lower(), t)); ph = G(s)[0]
    a, _ = K.create(ph, voice=ST[w], speed=c['speed'] / c['pitch'], is_phonemes=True, trim=False)
    if c['pitch'] != 1: f = Fraction(1 / c['pitch']).limit_denominator(60); a = resample_poly(a, f.numerator, f.denominator)
    p = path(w, t); sf.write(p + '.tmp', finish(a, c), SR, format='WAV'); os.replace(p + '.tmp', p)
    if i % 50 == 0: print(i, w, t[:60], '|', ph[:60], flush=True)

if OF > 1: sys.exit()
# ---- all of it, small enough to send: Opus, about a quarter of a megabyte to a file, whoever speaks together stays together
RATE = os.environ.get('RATE', '14k'); OUT = os.path.join(ROOT, 'assets', 'voices')
def hsh(s):
  h = 2166136261
  for c in map(ord, s): h = ((h ^ c) * 16777619) & 0xffffffff
  return h
SOFT = {'marrow': 6, 'auntie': 3, 'w1': 2, 'w2': 2, 'tolla': 1.5} # whose s is sharp, and how much is taken off it
def squeeze(w_t):
  p = path(*w_t); k = SOFT.get(w_t[0], 0); o = f'{p[:-4]}.{RATE}.{k}.ogg'
  if not os.path.exists(o): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', p, '-af', f'treble=g=-{k}:f=5500', '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', RATE, '-vbr', 'on', '-application', 'voip', '-frame_duration', '60', '-page_duration', '20000000', '-fflags', '+bitexact', '-f', 'ogg', o + '.tmp'], check=True); os.replace(o + '.tmp', o)
  a, _ = sf.read(p, dtype='float32'); e = level(a, 240); q = e < e.max() * .03; r = []; s = None # where they draw breath
  for i, x in enumerate([*q, False]):
    if x and s is None: s = i
    if not x and s is not None:
      if i - s >= 9 and s > 0 and i < len(q): r += [s, i - s]
      s = None
  return open(o, 'rb').read(), round(len(a) / SR * 100), r
have = [x for x in lines if os.path.exists(path(*x[:2]))]; print(len(lines) - len(have), 'still without a take')
have.sort(key=lambda x: '' if x[2:] else x[0])
with ThreadPoolExecutor(4) as ex: made = list(ex.map(lambda x: squeeze(x[:2]), have))
packs, cur, key, seen = [], None, None, {}
for x, (b, T, r) in zip(have, made):
  k = 'all' if x[2:] else x[0]
  if k != key or len(cur[1]) > 240000: cur = [k, bytearray(), []]; packs.append(cur); key = k
  h = hsh(x[0] + '|' + x[1]); assert h not in seen or seen[h] == x[:2], ('two lines with one number', x, seen[h]); seen[h] = x[:2]; cur[1].extend(b); cur[2].append(' '.join([np.base_repr(h, 36).lower(), str(len(b)), str(T), *map(str, r)]))
os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + '/*.bin')]; rows = []; n = 0
for k, b, l in packs:
  name = k + '-' + hashlib.sha1(b).hexdigest()[:8]; open(f'{OUT}/{name}.bin', 'wb').write(b); rows.append(name + ':' + ';'.join(l)); n += len(b)
open(os.path.join(ROOT, 'src', 'voicelist.js'), 'w').write("// Made by tools/voices/render.py. Every recorded line: its number, how many bytes, how long in hundredths, and where the breaths are\nexport const LIST = `" + '\n'.join(rows) + "`;\n"); print(len(packs), 'files,', round(n / 1e6, 2), 'MB,', round(sum(m[1] for m in made) / 100), 'seconds')

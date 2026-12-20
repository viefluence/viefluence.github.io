"""Mix for Toaster-Exil: synthesized foley (from events.json) + dialogue (voices/) + score (music/score.wav, ducked under dialogue) + ambience → out/mix.wav
Foley helpers adapted from the Lemo-Opuscar scifi-toon demo (MIT). Usage: LIB=<library> python mix.py"""
import sys, os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, clack, whoosh, pop, ding, thump, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
LINES = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json')))}
rng = np.random.default_rng(5)
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))

def nz(d): return rng.standard_normal(len(t_(d)))
def brown_(d): w = np.cumsum(nz(d)); w -= np.linspace(w[0], w[-1], len(w)); return norm(hp(w, 20))
def sweep(f0, f1, d, curve=1.0): tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** curve); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def fade(x, a=.005, r=.02):
    n = len(x); x = x.copy(); A, R = min(n, int(a * SR)), min(n, int(r * SR)); x[:A] *= np.linspace(0, 1, A); x[n - R:] *= np.linspace(1, 0, R); return x
def bpsweep(x, f0, f1, q=.35):
    out = np.zeros_like(x); n = len(x)
    for i in range(0, n, 480):
        f = f0 * (f1 / f0) ** (i / n); s = bp(x[max(0, i - 2400):i + 480], f * (1 - q), min(f * (1 + q), 20000)); out[i:i + 480] = s[-len(out[i:i + 480]):]
    return out

# —— foley ——
def squeak(): d = .09; tt = t_(d); return norm(np.sin(2 * np.pi * (2000 + 500 * np.sin(2 * np.pi * 30 * tt)) * tt) * np.sin(np.pi * tt / d))
def tic(): d = .04; return norm(np.sin(2 * np.pi * 3200 * t_(d)) * env_exp(d, .008))
def cloth(): d = .3; return norm(lp(nz(d), 1500) * np.sin(np.pi * t_(d) / d) ** 2)
def portal_hum(d):
    tt = t_(d); lfo = np.sin(2 * np.pi * .9 * tt)
    x = np.sin(2 * np.pi * 55 * tt + 2 * np.sin(2 * np.pi * 3 * tt)) * .6 + np.sin(2 * np.pi * 110.7 * tt) * .25 + bp(nz(d), 300, 900) * (.5 + .3 * lfo) * .5
    x += np.sin(2 * np.pi * np.cumsum(420 + 60 * lfo) / SR) * .08
    return fade(norm(x), .05, .3)
def portal_close(): d = .5; tt = t_(d); x = bpsweep(nz(d), 300, 3000, .4)[::-1] * np.linspace(0, 1, len(tt)) ** 2; x[-int(.12 * SR):] += thump(1, 60)[:int(.12 * SR)]; return norm(np.concatenate([x, thump(1, 55) * .8]))
def portal_whoosh(): d = .4; x = bpsweep(nz(d), 400, 4000, .3) * np.sin(np.pi * t_(d) / d) ** 2; return norm(x + np.sin(2 * np.pi * np.cumsum(np.linspace(200, 900, len(x))) / SR) * np.sin(np.pi * t_(d) / d) * .3)
def boing(): d = .7; tt = t_(d); f = 180 * (1 + .35 * np.sin(2 * np.pi * 16 * tt) * np.exp(-tt / .25)) * (1 + .6 * np.exp(-tt / .04)); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .22))
def thud(): return norm(thump(1, 70) + np.pad(lp(nz(.15), 1200) * env_exp(.15, .03), (0, int(.2 * SR))))
def slide(): d = .4; tt = t_(d); return norm(bp(nz(d), 500, 2500) * (.6 + .4 * np.sin(2 * np.pi * 22 * tt)) * np.sin(np.pi * tt / d))
def squish(): d = .18; return norm(bpsweep(nz(d), 600, 2500, .5) * env_exp(d, .05))
def blip(): d = .05; return norm(np.sin(2 * np.pi * 1700 * t_(d)) * np.sin(np.pi * t_(d) / d))
def slap():   # wet fabric slap: noise burst + low thump
    d = .25; x = lp(nz(d), 3500) * env_exp(d, .025); th = thump(1, 90)[:len(x)]; x[:len(th)] += th * .6; return norm(x)
def riser(d): tt = t_(d); return fade(norm(bpsweep(nz(d), 300, 6000, .3) * (tt / d) ** 2), .01, .01)
def bell():   # wedding bell: inharmonic partials
    d = 2.2; tt = t_(d); f0 = 660
    x = sum(a * np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt / (1.2 / r ** .6)) for r, a in [(1, 1), (2.01, .6), (2.76, .45), (4.07, .3), (5.4, .2)])
    return norm(x * (1 + .1 * np.sin(2 * np.pi * 4 * tt)))
def rumble(d): tt = t_(d); return fade(norm(lp(nz(d), 180) + np.sin(2 * np.pi * 48 * tt) * .5), .01, .1)
def whip(): d = .25; return norm(bpsweep(nz(d), 6000, 800, .4) * np.sin(np.pi * t_(d) / d) ** .7)
def kazoo():   # buzzy nasal "wah-wah"
    d = .6; tt = t_(d); f = 330 * (1 + .03 * np.sin(2 * np.pi * 6 * tt)) * np.where(tt < .3, 1, .89)
    ph = np.cumsum(f) / SR; x = np.sign(np.sin(2 * np.pi * ph)) * .5 + np.sin(4 * np.pi * ph) * .3
    return fade(norm(bp(x, 400, 3500)) * np.minimum(1, tt / .02), .01, .08)
def slide_whistle(d):
    tt = t_(d); f = 700 + 1300 * np.sin(np.pi * tt / d * .5) ** 2 - 900 * np.clip((tt - d * .6) / (d * .4), 0, 1) ** 2
    return fade(norm(np.sin(2 * np.pi * np.cumsum(f) / SR) + .05 * nz(d)), .02, .08)
def pling():   # toaster pops: spring twang + bright ding
    d = 1.0; tt = t_(d)
    tw = np.sin(2 * np.pi * np.cumsum(900 * (1 + .4 * np.exp(-tt / .05)) * (1 + .03 * np.sin(2 * np.pi * 40 * tt))) / SR) * env_exp(d, .12)
    dg = (np.sin(2 * np.pi * 2093 * tt) + .4 * np.sin(2 * np.pi * 4186 * tt)) * env_exp(d, .35)
    x = tw * .7 + dg * .6; c = click(1.5)[:len(x)]; x[:len(c)] += c * .5; return norm(x)

FX = {'squeak': (squeak, .14), 'tic': (tic, .2), 'cloth': (cloth, .15), 'portalClose': (portal_close, .45), 'portalWhoosh': (portal_whoosh, .4),
      'pop': (lambda: pop(1), .35), 'boing': (boing, .35), 'thud': (thud, .5), 'slide': (slide, .25), 'squish': (squish, .3), 'blip': (blip, .3),
      'whoosh': (lambda: whoosh(.35), .4), 'slap': (slap, .7), 'bell': (bell, .3), 'whip': (whip, .45), 'kazoo': (kazoo, .3), 'ding': (lambda: ding(1), .25), 'pling': (pling, .6)}
for e in E['ev']:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0)
    if ty in FX: f, g = FX[ty]; add(sfxb, f() * v, t, g, float(rng.uniform(-.2, .2)))
    elif ty == 'portalHum': add(sfxb, portal_hum(e['d']) * v, t, .14)
    elif ty == 'riser': add(sfxb, riser(e['d']) * v, t, .3)
    elif ty == 'rumble': add(sfxb, rumble(e['d']) * v, t, .35)
    elif ty == 'slideWhistle': add(sfxb, slide_whistle(e['d']) * v, t, .22)

# —— ambience per world ——
def amb_lab(d, ticks=False):
    tt = t_(d); x = (np.sin(2 * np.pi * 120 * tt) + .5 * np.sin(2 * np.pi * 240 * tt) + .25 * np.sin(2 * np.pi * 360 * tt)) * .012 + lp(brown_(d), 300) * .03
    if ticks:
        for k in range(int(d)):
            s = int(k * SR); tk = hp(nz(.025), 2500) * env_exp(.025, .003) * (.08 if k % 2 else .06); x[s:s + len(tk)] += tk[:len(x) - s]
    return fade(x, .01, .02)
def amb_wind(d): return fade(lp(brown_(d), 700) * .04, .01, .02)
def amb_birds(d):
    x = amb_wind(d) * .6
    for k in range(int(d * 3)):
        c = sweep(2500 + rng.random() * 1500, 3500 + rng.random() * 2000, .07) * np.sin(np.pi * t_(.07) / .07) * .03; s = int(rng.random() * (d - .1) * SR); x[s:s + len(c)] += c
    return x
for e in E['ev']:
    if e['type'] != 'shot': continue
    t, d, n = e['t'], e['d'], e['name']
    if n in ('open', 'bennoCU1', 'ottoCU', 'bennoCU2', 'mayor'): add(amb, amb_lab(d), t, 1.0)
    elif n == 'end': add(amb, amb_lab(d, ticks=True), t, 1.2)
    elif n == 'socks': add(amb, amb_birds(d), t, 1.0)
    else: add(amb, amb_wind(d), t, .8)

# —— dialogue ——
for e in E['ev']:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    y = compress(y / np.abs(y).max(), .28, 3.2)
    y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * .12
    who = LINES[e['id']]['who']
    add(vob, y, e['t'], 1.0 if who == 'OTTO' else .92, .1 if who == 'OTTO' else -.1)
er = np.zeros(int(.09 * SR)); er[0] = 1
for dly, gdb in [(.011, .22), (.019, .16), (.031, .1), (.047, .07), (.067, .04)]: er[int(dly * SR)] += gdb
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)

# —— score + ducking ——
mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .65 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.3 * SR)), int(.15 * SR)), 0, 1)
mix = mus * .42 * duck[:, None] + sfxb * .8 + vob * 1.0 + amb * .9
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
def rms_db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f  rms %.1f dB | voice %.1f  music %.1f  sfx %.1f  amb %.1f' % (np.abs(mix).max(), rms_db(mix), rms_db(vob), rms_db(mus * .42 * duck[:, None]), rms_db(sfxb * .8), rms_db(amb)))

"""Voices: voices/raw/<id>.mp3 (ElevenLabs eleven_v4) → voices/<id>.wav (48 kHz, trimmed, processed per character)
+ voices/dur.json + voices/lips.json (mouth openness o and brightness b per 1/24 s).
OTTO (deadpan): light saturation + 180 Hz bump. BENNO (panic): presence boost.
Usage: python voice.py   (FFMPEG env var = ffmpeg binary)"""
import json, os, subprocess, numpy as np, soundfile as sf
from scipy.signal import lfilter, stft
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
FF = os.environ.get('FFMPEG', 'ffmpeg')
L = json.load(open(os.path.join(HERE, 'lines.json')))
dur, lips = {}, {}

def peq(x, f, gain_db, q=1.0):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)

def load(path):
    raw = subprocess.run([FF, '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

def trim(y, thr_db=-38, pad=.03):
    win = int(.01 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(win) / win, 'same'))
    on = np.where(20 * np.log10(e + 1e-9) > thr_db + 20 * np.log10(np.abs(y).max() + 1e-9))[0]
    a = max(0, on[0] - int(pad * SR)); b = min(len(y), on[-1] + int(pad * 2 * SR))
    y = y[a:b].copy(); f = int(.01 * SR); y[:f] *= np.linspace(0, 1, f); y[-f * 3:] *= np.linspace(1, 0, f * 3)
    return y

for l in L:
    y = trim(load(os.path.join(HERE, 'voices/raw', l['id'] + '.mp3')))
    y = y / (np.abs(y).max() + 1e-9) * .9
    if l['who'] == 'OTTO':
        sat = np.tanh(y * 2.4) / np.tanh(2.4); y = .75 * y + .25 * sat
        y = peq(y, 180, 2.5, .8); y = peq(y, 2800, -1.0, 1.0)
    else:
        y = peq(y, 3200, 2.0, .9)
    y = y / (np.abs(y).max() + 1e-9) * .9
    sf.write(os.path.join(HERE, 'voices', l['id'] + '.wav'), y.astype(np.float32), SR)
    dur[l['id']] = round(len(y) / SR, 3)
    hop = SR // 24
    f, _, Z = stft(y, SR, nperseg=2400, noverlap=2400 - hop, boundary='even', padded=True)
    S = np.abs(Z); rms = np.sqrt((S ** 2).mean(0)); p = np.percentile(rms, 95) + 1e-9
    cen = (S * f[:, None]).sum(0) / (S.sum(0) + 1e-9)
    lips[l['id']] = {'o': [round(float(np.clip((r / p - .1) / .8, 0, 1)), 2) for r in rms],
                     'b': [round(float(np.clip((c - 1200) / 2600, 0, 1)), 2) for c in cen]}
    print(l['id'], dur[l['id']])
json.dump(dur, open(os.path.join(HERE, 'voices/dur.json'), 'w'), indent=0)
json.dump(lips, open(os.path.join(HERE, 'voices/lips.json'), 'w'))

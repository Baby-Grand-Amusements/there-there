"""Small sound tools shared by voices.py and foley.py. Everything is mono float at 24 kHz unless it says otherwise."""
import os, subprocess, numpy as np, pyworld as pw
from scipy.signal import butter, sosfilt, fftconvolve
SR = 24000
rng = np.random.default_rng(307)

def filt(x, kind, f, order=2): return sosfilt(butter(order, np.array(f) / (SR / 2), kind, output='sos'), x)
def secs(t): return int(round(t * SR))
def silence(t): return np.zeros(secs(t))
def noise(n): return rng.normal(size=n)
def drift(n, hz, depth=1.0):
    """slow random wander, about hz changes a second"""
    k = max(4, int(n / SR * hz) + 4); return np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.normal(size=k)) * depth
def fade(x, a=.004, b=.02):
    x = x.copy(); a, b = min(secs(a), len(x) // 2), min(secs(b), len(x) // 2)
    if a: x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b: x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x
def put(bed, x, t, g=1.0):
    i = secs(t); n = min(len(x), len(bed) - i)
    if n > 0: bed[i:i + n] += g * x[:n]
    return bed
def level(x, db): return x * 10 ** (db / 20) / (np.abs(x).max() + 1e-9)
def room(x, wet=.12, t=.5, dark=3000):
    n = secs(t); ir = filt(noise(n) * np.exp(-np.arange(n) / (n / 6)), 'low', dark); ir /= np.sqrt((ir ** 2).sum())
    return np.concatenate([x, np.zeros(n)]) + wet * np.concatenate([fftconvolve(x, ir), [0]])[:len(x) + n]
def loop(x, t=.4):
    """fold the tail over the head so the end runs into the start"""
    n = secs(t); w = np.sin(np.linspace(0, np.pi / 2, n)); y = x[:-n].copy(); y[:n] = y[:n] * w + x[-n:] * np.cos(np.linspace(0, np.pi / 2, n)); return y
def handset(x, hiss=.004):
    """what the baby monitor's little speaker does to a sound"""
    y = filt(filt(x, 'high', 320, 2), 'low', 3300, 4); y = np.tanh(y / (np.abs(y).max() + 1e-9) * 2.2) / 1.2
    y = np.repeat(y[::3], 3)[:len(x)]; y = np.round(y * 90) / 90; y = filt(y, 'low', 3900, 2)
    return y + hiss * filt(noise(len(x)), 'band', (500, 4000))

# ---- WORLD vocoder: take a voice apart into pitch, shape and breathiness, then put it back differently
def analyse(x):
    f0, t = pw.harvest(x.astype(np.float64), SR, f0_floor=60, f0_ceil=600); sp = pw.cheaptrick(x.astype(np.float64), f0, t, SR); ap = pw.d4c(x.astype(np.float64), f0, t, SR); return f0, sp, ap
def synth(f0, sp, ap): return pw.synthesize(f0.astype(np.float64), np.ascontiguousarray(sp, np.float64), np.ascontiguousarray(np.clip(ap, 0, 1), np.float64), SR)
def shorten_throat(sp, k):
    """k above 1 moves every formant up, as if the speaker were smaller"""
    b = np.arange(sp.shape[1]); return np.stack([np.exp(np.interp(b / k, b, np.log(r + 1e-16))) for r in sp])
def frames(a, n):
    i = np.linspace(0, len(a) - 1, n); lo = np.floor(i).astype(int); hi = np.minimum(lo + 1, len(a) - 1); w = (i - lo).reshape(-1, *[1] * (a.ndim - 1)); return a[lo] * (1 - w) + a[hi] * w

def save(x, out, name, db=-3.0, rate='64k'):
    """x: mono (n,) or stereo (n, 2)"""
    x = level(np.asarray(x), db); ch = 1 if x.ndim == 1 else 2; path = os.path.join(out, name + '.mp3'); os.makedirs(out, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-b:a', rate, path], input=x.astype(np.float32).tobytes(), check=True)

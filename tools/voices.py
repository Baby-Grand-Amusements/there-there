"""Records the lines in js/lines.js with the Kokoro speech model, then reshapes them.
usage: voices.py KOKORO_DIR OUT_DIR [id ...]"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *
from kokoro_onnx import Kokoro
K = None
def speak(text, blend, speed):
    global K
    if K is None: K = Kokoro(os.path.join(sys.argv[1], 'kokoro-v1.0.onnx'), os.path.join(sys.argv[1], 'voices-v1.0.bin'))
    x, sr = K.create(text, voice=sum(w * K.get_voice_style(v) for v, w in blend.items()), speed=speed); assert sr == SR
    w = SR // 100; loud = np.flatnonzero(np.abs(x[:len(x) // w * w]).reshape(-1, w).max(1) > .012)   # the model leaves long silences at both ends
    return fade(x[max(loud[0] - 1, 0) * w:(loud[-1] + 6) * w].astype(np.float64), .004, .05)

CHILD = {'zf_xiaoyi': .35, 'af_jessica': .65}      # chosen by scanning blends for the one a sound classifier hears as a child
def child(text, speed=.86, pitch=285, throat=1.22, hush=0):      # the settings Dylan approved by ear
    f0, sp, ap = analyse(speak(text, CHILD, speed)); mid = np.median(f0[f0 > 0]); ap = ap ** .85
    return synth(np.where(f0 > 0, pitch * f0 / mid, 0), shorten_throat(sp, throat), ap + (1 - ap) * hush)

HOW = {'camera3': dict(speed=.78, pitch=268, hush=.2), 'quiet3': dict(speed=.93), 'no1': dict(speed=1.05, pitch=300), 'because3': dict(speed=.82), 'look9': dict(speed=.8, pitch=275)}
# Voices are kept dry. The game puts them in a room, or through the monitor.
def girl(t, id): return child(t, **HOW.get(id, {}))
def whisper(t, id):
    f0, sp, ap = analyse(speak(t, CHILD, .8)); return filt(synth(f0 * 0, shorten_throat(sp, 1.22), ap * 0 + 1), 'high', 350)          # no pitch at all: only breath
def you(t, id):
    f0, sp, ap = analyse(speak(t, {'am_michael': .5, 'af_heart': .5}, .72)); f0 = np.where(f0 > 0, 132 * (f0 / 132 + 1e-9) ** .6, 0)   # flattened, somewhere between a man and a woman
    return synth(f0, sp, ap)
def mother(t, id):
    f0, sp, ap = analyse(speak(t, {'af_heart': .7, 'af_nicole': .3}, .82)); return synth(f0 * .97, sp, ap + (1 - ap) * .55)             # hardly any voice left in it
def agent(t, id):
    call = []
    for i, part in enumerate(t.split('|')):
        if i: call.append(silence([0, 1.7, 2.1, 2.6][i % 4]))                       # she is listening to somebody
        call.append(speak(part.strip(), {'af_bella': .6, 'af_heart': .4}, 1.0))
    x = np.concatenate(call); y = filt(filt(x, 'high', 300, 3), 'low', 3400, 4); y = np.tanh(y * 5) / 5
    return y + .0009 * filt(noise(len(y)), 'band', (400, 3000))                  # line noise

if __name__ == '__main__':
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../js/lines.js'), encoding='utf8').read()
    LINES = json.loads(src[src.index('= {') + 2:src.rindex(';')])
    for id in sys.argv[3:] or LINES:
        who, text = LINES[id][:2]; save(globals()[who](text, id), sys.argv[2], id)

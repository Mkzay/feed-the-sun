"""Prints how loud each rendered sound is: python tools/playtest/loudness.py <folder>
loud = loudest 0.4 s (roughly LUFS), phone = the same through a small speaker, peak = must stay under -1, wide = side against middle."""
import sys, glob, os, numpy as np
SR = 24000
def shape(x, lo, order=2):
    f = np.fft.rfftfreq(len(x), 1 / SR); r = (f / lo) ** order; return np.fft.irfft(np.fft.rfft(x, axis=0) * (r / np.sqrt(1 + r * r))[:, None], len(x), axis=0)
def loud(x):
    p = (shape(x, 60) ** 2).sum(1); w = int(.4 * SR); c = np.concatenate([[0], np.cumsum(p)]); m = (c[w:] - c[:-w]) / w; return 10 * np.log10(m.max() + 1e-12), 10 * np.log10(np.median(m) + 1e-12)
print(f"{'sound':22}{'loud':>7}{'usual':>7}{'phone':>7}{'peak':>7}{'wide':>7}")
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.f32'))):
    x = np.fromfile(f, '<f4').reshape(-1, 2).astype(float); a, m = loud(x); mid, side = x.sum(1) / 2, (x[:, 0] - x[:, 1]) / 2
    print(f"{os.path.basename(f)[:-4]:22}{a:7.1f}{m if 'music' in f else float('nan'):7.1f}{loud(shape(x, 400, 4))[0]:7.1f}{20 * np.log10(abs(x).max() + 1e-9):7.1f}{10 * np.log10((side ** 2).sum() / ((mid ** 2).sum() + 1e-12) + 1e-9):7.1f}")

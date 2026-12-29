---
id: nyquist-sampling-aliasing
title: Nyquist sampling and aliasing
subject: Signal processing
about: A cosine wave sampled at discrete intervals alongside the lowest-frequency wave fitting those samples. Lower the sample rate below twice the signal frequency to see aliasing.
asks:
  - what is the nyquist rate and aliasing
  - why must you sample at twice the highest frequency
  - apparent frequency of a 5 Hz signal sampled at 6 Hz
  - wagon wheel effect sampling rate visual
  - nyquist shannon sampling theorem example
---
## inputs
freq = slider(1, 10, value=5, step=0.5, unit="Hz", label="Signal frequency")
rate = slider(2, 20, value=6, step=0.5, unit="Hz", label="Sample rate")

## work
nyquist = 2.0 * freq
rem = freq % rate
alias = rem if rem <= rate / 2.0 else rate - rem
aliased = 1 if rate < nyquist else 0

if rate > nyquist:
    status = "Above Nyquist rate: true frequency recovered."
elif rate == nyquist:
    status = "At the Nyquist limit: minimum rate for a cosine."
else:
    status = "Below Nyquist rate: signal aliases to a lower frequency."

ts = [round(i / 200.0, 4) for i in range(201)]
y_alias = [round(math.cos(2.0 * math.pi * alias * t), 4) for t in ts]
y_true = [round(math.cos(2.0 * math.pi * freq * t), 4) for t in ts]

t_samp = []
k = 0
while k / rate <= 1.0 + 1e-9:
    t_samp.append(round(k / rate, 5))
    k += 1
y_samp = [round(math.cos(2.0 * math.pi * freq * t), 4) for t in t_samp]

## chart
import matplotlib.pyplot as plt

ts = {{ ts }}
y_alias = {{ y_alias }}
y_true = {{ y_true }}
t_samp = {{ t_samp }}
y_samp = {{ y_samp }}

fig, ax = plt.subplots()
ax.plot(ts, y_alias, linewidth=2.2, label="Apparent wave")
ax.plot(ts, y_true, linestyle="--", alpha=0.55, label="True signal")
ax.scatter(t_samp, y_samp, zorder=5, label="Samples")
ax.set_xlim(0, 1)
ax.set_ylim(-1.25, 1.25)
ax.set_xlabel("Time (s)")
ax.set_ylabel("Signal (V)")
ax.legend()

## note aside
# {{ alias :.1f }} Hz apparent
True signal: {{ freq :.1f }} Hz · Nyquist rate: {{ nyquist :.1f }} Hz

{{ status }}

Pure cosine $\cos(2\pi f t)$, uniform sampling.

## checks
freq=5, rate=6 -> nyquist=10.0, alias=1.0, aliased=1
freq=5, rate=12 -> nyquist=10.0, alias=5.0, aliased=0
freq=6, rate=6 -> nyquist=12.0, alias=0.0, aliased=1
freq=10, rate=3 -> nyquist=20.0, alias=1.0, aliased=1

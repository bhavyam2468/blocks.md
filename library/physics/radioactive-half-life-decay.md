---
id: radioactive-half-life-decay
title: Half-life and radioactive decay
subject: Physics
about: How much of a decaying substance is left after some time. Set the starting amount, the half-life and the time that has passed.
asks:
  - how much is left after 3 half-lives
  - half-life formula with an example
  - a sample has a half-life of 5 days, how much remains after 10 days
  - radioactive decay curve
  - what does half-life mean
  - how long until only a quarter of the isotope remains
---
## inputs
start = slider(1, 1000, value=100, step=1, unit="g", label="Start")
half = slider(1, 30, value=5, step=1, unit="days", label="Half-life")
t = slider(0, 120, value=10, step=1, unit="days", label="Time")
## work
n = t / half
left = start * 0.5 ** n
hi = max(t, 5 * half)
xs = [round(hi * i / 100, 4) for i in range(101)]
ys = [round(start * 0.5 ** (v / half), 4) for v in xs]
## chart
import matplotlib.pyplot as plt
xs = {{ xs }}
ys = {{ ys }}
fig, ax = plt.subplots()
ax.plot(xs, ys)
ax.plot([{{ t }}], [{{ left :.4f }}], "o")
ax.plot([{{ t }}, {{ t }}], [0, {{ left :.4f }}], "--")
ax.set_xlabel("Time [days]")
ax.set_ylabel("Amount left [g]")
ax.set_ylim(0, {{ start }})
## note aside
# {{ left :.1f }} g left
{{ n :.2f }} half-lives have passed
{{ left / start * 100 :.1f }} % remains
$N=N_0\cdot 2^{-t/T}$
## checks
start=100, half=5, t=10 -> n=2.0, left=25.0
start=100, half=5, t=0 -> left=100.0
start=80, half=8, t=12 -> n=1.5, left=28.3
start=1000, half=30, t=120 -> n=4.0, left=62.5

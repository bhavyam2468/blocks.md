---
id: rc-charging-curve
title: RC charging curve
subject: Electric circuits
about: A capacitor charging through a resistor, with its voltage plotted over time. Change the resistance, capacitance and supply voltage to see the time constant and curve move.
asks:
  - how does a capacitor charge through a resistor
  - RC charging curve with time constant
  - capacitor voltage after one time constant
  - plot capacitor charging over time
  - what does RC time constant mean
---
## inputs
R = slider(1, 100, value=10, step=1, unit="kΩ", label="Resistance")
C = slider(10, 500, value=100, step=10, unit="µF", label="Capacitance")
V = slider(1, 24, value=12, step=1, unit="V", label="Supply voltage")

## work
tau = R * C / 1000
ts = [5 * tau * i / 100 for i in range(101)]
vs = [V * (1 - math.exp(-t / tau)) for t in ts]
v1 = V * (1 - math.exp(-1))
v5 = V * (1 - math.exp(-5))

## chart
t = {{ ts }}
v = {{ vs }}
fig, ax = plt.subplots()
ax.plot(t, v)
ax.set_xlabel("Time (s)")
ax.set_ylabel("Capacitor voltage (V)")

## note aside
# {{ tau :.3g }} s
time constant $RC$.
At $t=RC$, {{ v1 :.2f }} V.

## checks
R=10, C=100, V=12 -> tau=1, v1=7.59, v5=11.92
R=1, C=10, V=24 -> tau=0.01, v1=15.17
R=100, C=500, V=1 -> tau=50, v5=0.993
R=100, C=500, V=24 -> tau=50, v1=15.17

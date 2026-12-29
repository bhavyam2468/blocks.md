---
id: drug-dosing-steady-state
title: Repeated drug dosing and steady state
subject: Medicine
about: Drug amount in the body over 72 hours under repeated equal doses. Change dose, half-life, and dosing interval to see accumulation and steady-state peak and trough levels.
asks:
  - how does a medication reach steady state with repeated doses
  - drug accumulation factor from half-life and dosing interval
  - peak and trough levels for 200 mg every 8 hours with an 8 hour half-life
  - why does steady state take 4 to 5 half-lives
  - pharmacokinetics multiple dosing sawtooth curve
---
## inputs
dose = slider(50, 500, value=200, step=25, unit="mg", label="Dose")
halflife = slider(2, 16, value=8, step=1, unit="h", label="Half-life")
interval = slider(4, 24, value=8, step=2, unit="h", label="Dosing interval")

## work
r = 2.0 ** (-interval / halflife)
accum = 1.0 / (1.0 - r)
peak = dose * accum
trough = peak * r
mean = (dose * halflife) / (interval * math.log(2.0))
t97 = 5 * halflife

ts = []
amounts = []
level = 0.0
t_start = 0.0
steps_per = 20
while t_start < 72.0 - 1e-9:
    level = level + dose
    t_end = min(t_start + interval, 72.0)
    dt = (t_end - t_start) / steps_per
    for j in range(steps_per + 1):
        t = t_start + j * dt
        val = level * (2.0 ** (-(t - t_start) / halflife))
        ts.append(round(t, 4))
        amounts.append(round(val, 4))
    level = level * (2.0 ** (-(t_end - t_start) / halflife))
    t_start = t_end

ymax = round(peak * 1.12, 2)

## chart
import matplotlib.pyplot as plt

ts = {{ ts }}
amounts = {{ amounts }}

fig, ax = plt.subplots()
ax.plot(ts, amounts, linewidth=2.0, label="Drug in body")
ax.axhline({{ peak }}, linestyle="--", alpha=0.6, label="Steady-state peak")
ax.axhline({{ trough }}, linestyle=":", alpha=0.6, label="Steady-state trough")
ax.set_xlim(0, 72)
ax.set_ylim(0, {{ ymax }})
ax.set_xlabel("Time (h)")
ax.set_ylabel("Amount (mg)")
ax.legend()

## note aside
# {{ peak :.0f }} mg peak, {{ trough :.0f }} mg trough
at steady state ({{ accum :.2f }}x single dose).

Mean level: {{ mean :.0f }} mg · 97% steady state in {{ t97 }} h ($5t_{1/2}$).

One-compartment model: instant absorption, first-order elimination.

## checks
dose=200, halflife=8, interval=8 -> accum=2.0, peak=400.0, trough=200.0, t97=40
dose=100, halflife=4, interval=8 -> accum=1.33, peak=133.3, trough=33.3, t97=20
dose=100, halflife=12, interval=6 -> accum=3.41, peak=341.4, trough=241.4, t97=60
dose=50, halflife=2, interval=24 -> peak=50.0, trough=0.0, t97=10

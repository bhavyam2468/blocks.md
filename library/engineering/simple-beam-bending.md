---
id: simple-beam-bending
title: Simply supported beam reactions and moment
subject: Engineering
about: A beam on pin and roller supports carrying a point load, with its bending moment diagram. Change span, load, and load position to see support reactions and peak bending moment.
asks:
  - simply supported beam reaction forces and bending moment diagram
  - maximum bending moment of a beam with an off-center point load
  - how support reactions change as a load moves along a bridge
  - find RA RB and Mmax for an 8 m beam with 40 kN at midspan
  - static equilibrium of a beam with a concentrated load
---
## inputs
span = slider(4, 12, value=8, step=1, unit="m", label="Beam span")
load = slider(10, 100, value=50, step=5, unit="kN", label="Point load")
pos = slider(10, 90, value=25, step=5, unit="%", label="Load position")

## work
a = span * (pos / 100.0)
b = span - a
ra = load * (b / span)
rb = load * (a / span)
mmax = ra * a

w = 3.2 + 0.35 * span
xp = w * (pos / 100.0)
lp = 0.6 + 1.4 * (load / 100.0)
la = 0.35 + 1.4 * (ra / 100.0)
lb = 0.35 + 1.4 * (rb / 100.0)
py_top = 0.24 + lp
ay_bot = -0.45 - la
by_bot = -0.45 - lb

xs = [0.0, round(a, 4), float(span)]
ms = [0.0, round(mmax, 4), 0.0]
ymax = round(max(mmax * 1.2, 10.0), 2)

## figure
\coordinate (BL) at (0, 0);
\coordinate (TR) at ({{ w :.3f }}, 0.24);
\coordinate (PinA) at (0, 0);
\coordinate (PinAL) at (-0.22, -0.36);
\coordinate (PinAR) at (0.22, -0.36);
\coordinate (RollC) at ({{ w :.3f }}, -0.18);
\coordinate (LoadTop) at ({{ xp :.3f }}, {{ py_top :.3f }});
\coordinate (LoadTip) at ({{ xp :.3f }}, 0.24);
\coordinate (RABot) at (0, {{ ay_bot :.3f }});
\coordinate (RATip) at (0, -0.45);
\coordinate (RBBot) at ({{ w :.3f }}, {{ by_bot :.3f }});
\coordinate (RBTip) at ({{ w :.3f }}, -0.45);
\draw[thick] (BL) rectangle (TR);
\draw (PinAL) -- (PinA) -- (PinAR) -- (PinAL);
\draw (RollC) circle (0.18);
\draw[->, thick] (LoadTop) -- (LoadTip) node[above right] {$P$};
\draw[->, thick] (RABot) -- (RATip) node[left] {$R_A$};
\draw[->, thick] (RBBot) -- (RBTip) node[right] {$R_B$};

## note aside
# {{ mmax :.1f }} kN·m peak moment
under the load at $x = {{ a :.2f }}$ m.

$R_A = {{ ra :.1f }}$ kN · $R_B = {{ rb :.1f }}$ kN

$M_{\max} = \frac{P a (L - a)}{L}$, self-weight ignored.

## chart
import matplotlib.pyplot as plt

xs = {{ xs }}
ms = {{ ms }}

fig, ax = plt.subplots()
ax.plot(xs, ms, linewidth=2.2, label="Bending moment")
ax.fill_between(xs, ms, alpha=0.2)
ax.scatter([{{ a }}], [{{ mmax }}], zorder=5)
ax.set_xlim(0, {{ span }})
ax.set_ylim(0, {{ ymax }})
ax.set_xlabel("Position along beam (m)")
ax.set_ylabel("Moment (kN·m)")

## checks
span=8, load=40, pos=50 -> a=4.0, ra=20.0, rb=20.0, mmax=80.0
span=10, load=50, pos=20 -> a=2.0, ra=40.0, rb=10.0, mmax=80.0
span=4, load=10, pos=10 -> a=0.4, ra=9.0, rb=1.0, mmax=3.6
span=12, load=100, pos=90 -> a=10.8, ra=10.0, rb=90.0, mmax=108.0

---
id: hanging-spring-hookes-law
title: Mass on a spring, Hooke's law
subject: Physics
about: A mass hangs at rest from a spring. Set the mass and the spring constant to see how far the spring stretches, the weight and the energy stored.
asks:
  - how far does a spring stretch with a 1 kg mass
  - Hooke's law example with numbers
  - what is the spring constant k
  - extension of a spring under a weight
  - energy stored in a stretched spring
  - F = kx hanging mass problem
---
## inputs
m = slider(0.1, 2, value=0.5, step=0.1, unit="kg", label="Mass")
k = slider(10, 100, value=50, step=5, unit="N/m", label="Spring constant")
## work
force = m * 9.81
x = force / k
x_cm = x * 100
energy = 0.5 * k * x ** 2
yb = -(3 + 2 * x)
yb2 = yb - 1
yc = yb - 0.5
yw = yb2 - 1.2
## figure
\coordinate (A) at (0,0);
\coordinate (B) at (0,{{ yb :.3f }});
\draw[thick] (-1.2,0) -- (1.2,0);
\draw[thick, decorate, decoration=coil] (A) -- (B);
\draw[dashed] (-1,-3) -- (1,-3);
\draw (-0.6,{{ yb :.3f }}) rectangle (0.6,{{ yb2 :.3f }});
\node at (0,{{ yc :.3f }}) {$m$};
\draw[->, thick] (0,{{ yb2 :.3f }}) -- (0,{{ yw :.3f }}) node[below] {$mg$};
\draw[<->] (1.4,-3) -- (1.4,{{ yb :.3f }}) node[midway, right] {$x$};
## note aside
# {{ x_cm :.1f }} cm stretch
$x=\frac{mg}{k}$
Weight {{ force :.2f }} N
Stored energy {{ energy :.2f }} J
Ideal spring, at rest. g = 9.81 m/s².
## checks
m=1, k=100 -> x_cm=9.81, force=9.81, energy=0.48
m=2, k=10 -> x_cm=196.2, energy=19.2
m=0.5, k=50 -> x_cm=9.81, energy=0.24
m=0.1, k=100 -> force=0.98

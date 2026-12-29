---
id: atwood-machine-acceleration
title: Atwood machine acceleration
subject: Physics
about: Two masses hanging over an ideal pulley. Shows the tension in the string and acceleration of the system.
asks:
  - atwood machine acceleration formula
  - two masses on a pulley tension
  - acceleration of masses m1 and m2
  - tension in elevator pulley system
  - atwood machine physics problem
---
## inputs
m1 = slider(1, 10, value=3, step=1, unit="kg", label="Mass m1 (left)")
m2 = slider(1, 10, value=5, step=1, unit="kg", label="Mass m2 (right)")
## work
g = 9.8
accel = abs(m2 - m1) / (m1 + m2) * g
tension = (2.0 * m1 * m2 / (m1 + m2)) * g

diff = m2 - m1
y1_top = 1.6 + 0.08 * diff
y1_bot = y1_top - 0.7
y1_mid = (y1_top + y1_bot) / 2.0

y2_top = 1.6 - 0.08 * diff
y2_bot = y2_top - 0.7
y2_mid = (y2_top + y2_bot) / 2.0

t_arrow = min(1.2, tension / 40.0)
f1_arrow = min(1.2, m1 * g / 40.0)
f2_arrow = min(1.2, m2 * g / 40.0)

y1_t = y1_top + t_arrow
y1_w = y1_bot - f1_arrow
y2_t = y2_top + t_arrow
y2_w = y2_bot - f2_arrow

if m1 == m2:
    motion = "System in equilibrium"
elif m1 > m2:
    motion = "m1 accelerates down, m2 up"
else:
    motion = "m2 accelerates down, m1 up"
## figure
\draw[thick] (-0.8, 4.2) -- (0.8, 4.2);
\draw[thick] (0, 3.5) -- (0, 4.2);
\draw[thick] (0, 3.5) circle (0.8);
\fill (0, 3.5) circle (0.05);
\draw[thick] (-0.8, 3.5) arc (180:0:0.8);
\draw[thick] (-0.8, 3.5) -- (-0.8, {{y1_top:.2f}});
\draw[thick] (0.8, 3.5) -- (0.8, {{y2_top:.2f}});
\draw[thick] (-1.2, {{y1_bot:.2f}}) rectangle (-0.4, {{y1_top:.2f}});
\node at (-0.8, {{y1_mid:.2f}}) {$m_1$};
\draw[thick] (0.4, {{y2_bot:.2f}}) rectangle (1.2, {{y2_top:.2f}});
\node at (0.8, {{y2_mid:.2f}}) {$m_2$};
\draw[thick, ->] (-0.8, {{y1_top:.2f}}) -- (-0.8, {{y1_t:.2f}}) node[above left] {$T$};
\draw[thick, ->] (-0.8, {{y1_bot:.2f}}) -- (-0.8, {{y1_w:.2f}}) node[below left] {$m_1 g$};
\draw[thick, ->] (0.8, {{y2_top:.2f}}) -- (0.8, {{y2_t:.2f}}) node[above right] {$T$};
\draw[thick, ->] (0.8, {{y2_bot:.2f}}) -- (0.8, {{y2_w:.2f}}) node[below right] {$m_2 g$};
## note aside
# $a = {{accel:.2f}}\text{ m/s}^2$
$T = {{tension:.1f}}\text{ N}$

$a = \frac{|m_1 - m_2|}{m_1 + m_2} g$
$T = \frac{2 m_1 m_2}{m_1 + m_2} g$

{{motion}}
## checks
m1=5, m2=5 -> accel=0.0, tension=49.0
m1=3, m2=5 -> accel=2.45, tension=36.75
m1=1, m2=9 -> accel=7.84, tension=17.64
m1=2, m2=8 -> accel=5.88, tension=31.36

---
id: simple-pendulum-period
title: Period of a simple pendulum
subject: Physics
about: Period and frequency of a simple pendulum for small oscillations. Adjust the string length and celestial body gravity to see the period and restoring force.
asks:
  - period of a simple pendulum formula
  - how does pendulum length affect period
  - pendulum period on the moon vs earth
  - calculate pendulum frequency T = 2 pi sqrt(L/g)
  - simple harmonic motion pendulum
---
## inputs
L = slider(0.2, 5.0, value=1.0, step=0.1, unit="m", label="Length L")
body = choice("Earth", "Moon", "Mars", "Jupiter", value="Earth", label="Gravity")
## work
import math

g_map = {
    "Earth": 9.81,
    "Moon": 1.62,
    "Mars": 3.72,
    "Jupiter": 24.79,
}
g = g_map[body]

T = 2.0 * math.pi * math.sqrt(L / g)
f = 1.0 / T
T_round = round(T, 2)
f_round = round(f, 2)

theta_rad = math.radians(18)
rod_len = 2.8
bob_x = round(rod_len * math.sin(theta_rad), 2)
bob_y = round(-rod_len * math.cos(theta_rad), 2)

w_dy = -1.0
t_dx = round(-0.9 * math.sin(theta_rad), 2)
t_dy = round(0.9 * math.cos(theta_rad), 2)
## figure
\coordinate (O) at (0,0);
\coordinate (B) at ({{bob_x}}, {{bob_y}});
\coordinate (W) at ({{bob_x}}, {{bob_y + w_dy :.2f}});
\coordinate (T_end) at ({{bob_x + t_dx :.2f}}, {{bob_y + t_dy :.2f}});
\draw[thick] (-1.5,0) -- (1.5,0);
\fill (-1.5,0) rectangle (1.5,0.15);
\draw[dashed] (0,0) -- (0,-3.2);
\draw[thick] (O) -- (B) node[midway,above right] {$L={{L}}\text{ m}$};
\fill (B) circle (0.2);
\draw[->] (B) -- (W) node[below] {$mg$};
\draw[->] (B) -- (T_end) node[above left] {$T$};
## note aside
# T = {{T_round}} s (f = {{f_round}} Hz)
$T = 2\pi\sqrt{\frac{L}{g}}$
On {{body}} ($g = {{g}}\text{ m/s}^2$). Mass does not change the period. Assumes small angle ($\theta \le 15^\circ$).
## checks
L=1.0, body="Earth" -> T_round=2.01, f_round=0.50
L=1.0, body="Moon" -> T_round=4.94, f_round=0.20
L=4.0, body="Earth" -> T_round=4.01, f_round=0.25
L=0.5, body="Jupiter" -> T_round=0.89, f_round=1.12

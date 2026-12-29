---
id: vector-addition-components
title: Vector addition by components
subject: Mathematics
about: Addition of two vectors in two dimensions. Shows components, the head-to-tail polygon, and resultant vector magnitude and angle.
asks:
  - add two vectors by components
  - resultant vector calculator
  - vector addition head to tail method
  - find magnitude and angle of vector sum
  - vector sum of A and B
---
## inputs
ax = slider(-5, 5, value=4, step=1, label="Ax")
ay = slider(-5, 5, value=1, step=1, label="Ay")
bx = slider(-5, 5, value=-1, step=1, label="Bx")
by = slider(-5, 5, value=3, step=1, label="By")
## work
import math

rx = ax + bx
ry = ay + by
mag_r = math.hypot(rx, ry)
angle_r = math.degrees(math.atan2(ry, rx)) if mag_r > 0 else 0.0

tip_ax = ax
tip_ay = ay
tip_bx = ax + bx
tip_by = ay + by
## figure
\draw[thin, dashed] (-6, 0) -- (6, 0);
\draw[thin, dashed] (0, -6) -- (0, 6);
\draw[thick, ->] (0, 0) -- ({{tip_ax}}, {{tip_ay}}) node[midway, above left] {$\vec{A}$};
\draw[thick, dashed, ->] ({{tip_ax}}, {{tip_ay}}) -- ({{tip_bx}}, {{tip_by}}) node[midway, above right] {$\vec{B}$};
\draw[very thick, ->] (0, 0) -- ({{rx}}, {{ry}}) node[midway, below right] {$\vec{R}$};
## note aside
# $|\vec{R}| = {{mag_r:.2f}}$
$\vec{R} = ({{rx}}, {{ry}})$
Angle $\theta = {{angle_r:.1f}}^\circ$

$R_x = A_x + B_x = {{ax}} + ({{bx}}) = {{rx}}$
$R_y = A_y + B_y = {{ay}} + ({{by}}) = {{ry}}$
## checks
ax=4, ay=1, bx=-1, by=3 -> rx=3, ry=4, mag_r=5.0, angle_r=53.1
ax=3, ay=0, bx=0, by=4 -> rx=3, ry=4, mag_r=5.0, angle_r=53.1
ax=-2, ay=2, bx=2, by=-2 -> rx=0, ry=0, mag_r=0.0, angle_r=0.0
ax=0, ay=3, bx=4, by=-3 -> rx=4, ry=0, mag_r=4.0, angle_r=0.0

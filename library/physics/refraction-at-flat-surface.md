---
id: refraction-at-flat-surface
title: Refraction from air into a medium
subject: Physics
about: A light ray entering a flat medium from air, with the bent ray and refracted angle. Change the medium index or the incident angle to see Snell's law in action.
asks:
  - how much does light bend entering glass
  - snell's law at 30 degrees into water
  - angle of refraction for n equals 1.5
  - light ray from air into a denser medium
  - why does light bend toward the normal
---
## inputs
n2 = slider(1, 2.5, value=1.5, step=0.1, label="Second medium n")
angle = slider(0, 80, value=45, step=5, unit="°", label="Incident angle")
## work
n1 = 1.0
sin2 = n1 * math.sin(math.radians(angle)) / n2
theta2 = math.degrees(math.asin(sin2))
## figure
\coordinate (O) at (0,0);
\coordinate (P) at ({-3*sin({{angle}})},{3*cos({{angle}})});
\coordinate (Q) at ({3*sin({{theta2}})},{-3*cos({{theta2}})});
\coordinate (N1) at (0,3.5);
\coordinate (N2) at (0,-3.5);
\coordinate (B1) at (-4,0);
\coordinate (B2) at (4,0);
\draw[dashed] (N2) -- (N1);
\draw (B1) -- (B2);
\draw[->] (P) -- (O);
\draw[->] (O) -- (Q);
\draw (0,0.8) arc (90:{{90+angle}}:0.8);
\draw (0,-0.8) arc (270:{{270+theta2}}:0.8);
\node at (-3.3,2.5) {air};
\node at (3.3,-2.5) {$n_2$};
\node at ({-1.1*sin({{angle/2}})},{1.1*cos({{angle/2}})}) {$\theta_1$};
\node at ({1.1*sin({{theta2/2}})},{-1.1*cos({{theta2/2}})}) {$\theta_2$};
## note
# {{ theta2 :.1f }}° from the normal

$n_1\sin\theta_1=n_2\sin\theta_2$, with air $n_1=1$. Light entering a denser medium bends toward the normal. Flat interface.
## checks
n2=1, angle=45 -> theta2=45.0
n2=1.5, angle=30 -> theta2=19.47
n2=2, angle=30 -> theta2=14.48
n2=1.5, angle=0 -> theta2=0.0
n2=1, angle=80 -> theta2=80.0

---
id: right-triangle-ratios
title: Sine, cosine and tangent in a right triangle
subject: Mathematics
about: A right triangle whose angle and longest side you set, with the lengths of the other two sides and the three ratios.
asks:
  - what are sin cos and tan
  - sides of a right triangle from an angle and the hypotenuse
  - opposite adjacent hypotenuse
  - trigonometric ratios with a triangle
---
## inputs
angle = slider(10, 80, value=35, unit="°", label="Angle")
c = slider(1, 20, value=10, label="Hypotenuse")

## work
a = math.radians(angle)
opposite = c * math.sin(a)
adjacent = c * math.cos(a)

## figure
\coordinate (A) at (0,0);
\coordinate (C) at ({5*cos({{angle}})},0);
\coordinate (B) at ({5*cos({{angle}})},{5*sin({{angle}})});
\draw[thick] (A) -- (C) node[midway, below] {adjacent {{adjacent:.2f}}} -- (B) node[midway, right] {opposite {{opposite:.2f}}} -- cycle;
\node[above left] at ($(A)!0.5!(B)$) { {{c}} };
\draw ({5*cos({{angle}})-0.3},0) -- ({5*cos({{angle}})-0.3},0.3) -- ({5*cos({{angle}})},0.3);
\draw (0.8,0) arc (0:{{angle}}:0.8);

## table aside
| ratio | sides | value |
|---|---|---|
| sin {{angle}}° | opposite / hypotenuse | {{math.sin(a):.3f}} |
| cos {{angle}}° | adjacent / hypotenuse | {{math.cos(a):.3f}} |
| tan {{angle}}° | opposite / adjacent | {{math.tan(a):.3f}} |

## checks
angle=30, c=10 -> opposite=5, adjacent=8.66
angle=45, c=10 -> opposite=7.07, adjacent=7.07
angle=60, c=4 -> opposite=3.46, adjacent=2

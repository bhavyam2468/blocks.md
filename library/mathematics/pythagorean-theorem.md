---
id: pythagorean-theorem
title: Pythagorean theorem on a triangle
subject: Mathematics
about: A right triangle with squares on its three sides. Change the two short sides to see the hypotenuse and the areas grow.
asks:
  - pythagorean theorem a^2 + b^2 = c^2
  - hypotenuse of a right triangle formula
  - 3 4 5 triangle hypotenuse length
  - squares on the sides of a right triangle
---
## inputs
a = slider(1, 5, value=3, step=0.5, unit="cm", label="Side a")
b = slider(1, 5, value=4, step=0.5, unit="cm", label="Side b")

## work
c = math.sqrt(a * a + b * b)
area_a = a * a
area_b = b * b
area_c = c * c
ax = 0.6 * a
bx = 0.6 * b
nax = -ax
nbx = -bx
cx = 0.6 * b
cy = 0.6 * (a + b)
dx = 0.6 * (a + b)
dy = 0.6 * a

## figure
\draw[thick] (0,0) rectangle ({{ax}},{{nax}});
\draw[thick] (0,0) rectangle ({{nbx}},{{bx}});
\draw[thick] ({{ax}},0) -- (0,{{bx}}) -- ({{cx}},{{cy}}) -- ({{dx}},{{dy}}) -- cycle;
\draw[thick] (0,0) -- ({{ax}},0) -- (0,{{bx}}) -- cycle;
\draw (0.35,0) -- (0.35,0.35) -- (0,0.35);
\node[below] at ({{ax/2}},-0.15) {$a$};
\node[left] at (-0.15,{{bx/2}}) {$b$};
\node[above right] at ({{ax/2}},{{bx/2}}) {$c$};

## note aside
# $c$ = {{c:.1f}} cm
$a^2+b^2=c^2$: {{area_a:.1f}} + {{area_b:.1f}} = {{area_c:.1f}}

## checks
a=3, b=4 -> c=5, area_c=25
a=2, b=3 -> c=3.6, area_c=13
a=1, b=1 -> c=1.4, area_c=2
a=5, b=5 -> c=7.1, area_c=50

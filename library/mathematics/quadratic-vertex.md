---
id: quadratic-vertex
title: Vertex of a parabola
subject: Mathematics
about: A parabola y = ax^2 + bx + c with its vertex marked. Change a, b and c to see the vertex move and the curve turn.
asks:
  - vertex of a parabola formula
  - how to find the vertex of a quadratic function
  - parabola y = x^2 - 4x + 3 vertex
  - what does b do to a parabola graph
---
## inputs
a = slider(0.5, 3, value=1, step=0.5, label="a")
b = slider(-6, 6, value=-4, step=0.5, label="b")
c = slider(-5, 5, value=3, step=0.5, label="c")

## work
h = -b / (2 * a)
k = a * h * h + b * h + c

## graph
y={{a}}x^2+({{b}})x+({{c}})
({{h}},{{k}})

## note aside
# Vertex ({{h:.1f}}, {{k:.1f}})
$h=-\frac{b}{2a}$, $k=ah^2+bh+c$.

## checks
a=1, b=-4, c=3 -> h=2, k=-1
a=2, b=4, c=1 -> h=-1, k=-1
a=0.5, b=3, c=-2 -> h=-3, k=-6.5
a=3, b=6, c=5 -> h=-1, k=2

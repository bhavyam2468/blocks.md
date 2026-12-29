---
id: block-on-incline
title: Block on a rough incline
subject: Physics
about: The forces on a block on a slope with friction. Change the angle, the mass and the friction coefficient to see when it starts to slide and how fast it speeds up.
asks:
  - free body diagram of a block on an inclined plane
  - when does a box start to slide down a ramp
  - normal force and friction on a slope
  - acceleration down a rough incline
  - angle of repose
---
## inputs
angle = slider(5, 50, value=30, unit="°", label="Angle")
m = slider(1, 20, value=5, unit="kg", label="Mass")
mu = slider(0, 1, step=0.05, value=0.3, label="$\\mu$")

## work
a = math.radians(angle)
weight = m * 9.8
normal = weight * math.cos(a)
pull = weight * math.sin(a)
friction = min(mu * normal, pull)
speeding = (pull - friction) / m
slides = speeding > 0.000001

## figure
\def\a{ {{angle}} }
\coordinate (O) at (0,0);
\coordinate (P) at ({6*cos(\a)},{6*sin(\a)});
\coordinate (Q) at ({6*cos(\a)},0);
\draw[thick] (O) -- (P) -- (Q) -- cycle;
\draw (1.1,0) arc (0:\a:1.1);
\node at ({1.65*cos(\a/2)},{1.65*sin(\a/2)}) {${{angle}}^\circ$};
\begin{scope}[shift={({3.6*cos(\a)},{3.6*sin(\a)})}, rotate=\a]
\draw[thick] (-0.6,0) rectangle (0.6,0.8);
\draw[->, very thick] (0,0.8) -- (0,{0.8+1.7*cos(\a)}) node[above] {$N$};
\draw[->, very thick] (0.6,0.2) -- ({0.6+{{1.7*friction/weight+0.25:.3f}}},0.2) node[right] {$f$};
\end{scope}
\draw[->, very thick] ({3.6*cos(\a)-0.4*sin(\a)},{3.6*sin(\a)+0.4*cos(\a)}) -- ++(0,-1.5) node[below] {$mg$};

## note aside
# {{ f"a = {speeding:.2f} m/s²" if slides else "It stays put" }}
$N = mg\cos\theta =$ {{normal:.1f}} N
$f =$ {{friction:.1f}} N of at most {{mu*normal:.1f}} N
$mg\sin\theta =$ {{pull:.1f}} N pulls it down

## checks
angle=30, m=5, mu=0 -> speeding=4.9, normal=42.4
angle=30, m=5, mu=0.3 -> friction=12.7, speeding=2.35
angle=10, m=5, mu=0.5 -> speeding=0

// Finished drawings to start from. A small model knows TikZ but not where things go: left to itself it
// draws gravity pointing up. So the common ones are here, right, with the angle or the sizes on top where
// they can be changed, and the model changes the words.

const put = (name, about, code) => ({ name, about, code: code.trim() });

export default [
  put("incline", "a block on an inclined plane with its forces: weight, normal force, friction", String.raw`
\def\a{30}
\draw (0,0) -- (6,0) -- (6,{6*tan(\a)}) -- cycle;
\draw[->, thin] (1.1,0) arc (0:\a:1.1);
\node at ({\a/2}:1.5) {$\theta$};
\begin{scope}[rotate=\a]
  \draw[fill=gray!20] (3,0) rectangle (4.2,0.9);
  \coordinate (M) at (3.6,0.45);
  \draw[->, very thick] (M) -- ++(0,2) node[above] {$N$};
  % Friction points up the slope, because the block would slide down.
  \draw[->, very thick] (M) -- ++(1.8,0) node[above right] {$f$};
\end{scope}
\draw[->, very thick] (M) -- ++(0,-2.4) node[below] {$mg$};
`),
  put("components", "a block on an incline with its weight split into parts along and into the slope", String.raw`
\def\a{30}
\draw (0,0) -- (6,0) -- (6,{6*tan(\a)}) -- cycle;
\draw[->, thin] (1.1,0) arc (0:\a:1.1);
\node at ({\a/2}:1.5) {$\theta$};
\begin{scope}[rotate=\a]
  \draw[fill=gray!20] (3,0) rectangle (4.2,0.9);
  \coordinate (M) at (3.6,0.45);
  \draw[->, dashed] (M) -- ++({-2.6*sin(\a)},0) node[left] {$mg\sin\theta$};
  \draw[->, dashed] (M) -- ++(0,{-2.6*cos(\a)}) node[below right] {$mg\cos\theta$};
\end{scope}
\draw[->, very thick] (M) -- ++(0,-2.6) node[below left] {$mg$};
`),
  put("block", "a block on level ground that is pushed or pulled, with all its forces (free body diagram)", String.raw`
\draw (-3,0) -- (3.6,0);
\draw[fill=gray!20] (-0.9,0) rectangle (0.9,1.2);
\node at (0,0.6) {$m$};
\draw[->, very thick] (0,1.2) -- (0,2.7) node[above] {$N$};
\draw[->, very thick] (0,0) -- (0,-1.5) node[below] {$mg$};
\draw[->, very thick] (0.9,0.6) -- (2.9,0.6) node[right] {$F$};
\draw[->, very thick] (-0.9,0.6) -- (-2.1,0.6) node[left] {$f$};
`),
  put("atwood", "two masses hanging over a pulley (Atwood machine)", String.raw`
\draw (-1.6,4.6) -- (1.6,4.6);
\draw (0,4.6) -- (0,3.6);
\draw[fill=gray!10] (0,3.6) circle (0.7);
\fill (0,3.6) circle (0.06);
\draw (-0.7,3.6) -- (-0.7,1.9);
\draw (0.7,3.6) -- (0.7,1.1);
\draw[fill=gray!20] (-1.15,1.1) rectangle (-0.25,1.9);
\node at (-0.7,1.5) {$m_1$};
\draw[fill=gray!20] (0.2,0.1) rectangle (1.2,1.1);
\node at (0.7,0.6) {$m_2$};
\draw[->, very thick] (-0.7,1.9) -- (-0.7,2.9) node[left] {$T$};
\draw[->, very thick] (0.7,1.1) -- (0.7,2.1) node[right] {$T$};
\draw[->, very thick] (-0.7,1.1) -- (-0.7,0.1) node[left] {$m_1 g$};
\draw[->, very thick] (0.7,0.1) -- (0.7,-1.3) node[right] {$m_2 g$};
`),
  put("table", "a block on a table tied over a pulley to a hanging mass", String.raw`
\draw (0,0) -- (5,0) -- (5,-3);
\draw[fill=gray!20] (1,0) rectangle (2.2,0.8);
\node at (1.6,0.4) {$m_1$};
\draw (2.2,0.4) -- (5.3,0.4);
\draw[fill=gray!10] (5.3,0.05) circle (0.35);
\fill (5.3,0.05) circle (0.05);
\draw (5.65,0.05) -- (5.65,-1.4);
\draw[fill=gray!20] (5.2,-2.2) rectangle (6.1,-1.4);
\node at (5.65,-1.8) {$m_2$};
\draw[->, very thick] (2.2,0.4) -- (3.6,0.4) node[above] {$T$};
\draw[->, very thick] (5.65,-2.2) -- (5.65,-3.4) node[right] {$m_2 g$};
`),
  put("spring", "a mass on a spring, stretched from where it rests", String.raw`
\draw (0,-0.6) -- (0,1.2);
\draw (0,-0.6) -- (7,-0.6);
\draw[decorate, decoration={coil}] (0,0) -- (3.4,0);
\draw[fill=gray!20] (3.4,-0.6) rectangle (4.6,0.6);
\node at (4,0) {$m$};
\draw[dashed] (2.6,-0.6) -- (2.6,1.6);
\draw[->, thin] (2.6,1.3) -- (4,1.3) node[midway, above] {$x$};
\draw[dashed] (4,0.6) -- (4,1.6);
\draw[->, very thick] (3.4,0.25) -- (1.9,0.25) node[above] {$F = -kx$};
`),
  put("pendulum", "a pendulum with the tension and the weight on its bob", String.raw`
\def\a{30}
\def\l{4}
\draw (-1.4,0) -- (1.4,0);
\draw[dashed] (0,0) -- (0,{-\l-0.4});
\draw (0,0) -- ({\l*sin(\a)},{-\l*cos(\a)}) node[midway, right] {$L$};
\coordinate (B) at ({\l*sin(\a)},{-\l*cos(\a)});
\draw[thin] (0,-1.2) arc (-90:{-90+\a}:1.2);
\node at ({-90+\a/2}:1.6) {$\theta$};
\draw[->, very thick] (B) -- ++({90+\a}:1.5) node[left] {$T$};
\draw[->, very thick] (B) -- ++(0,-1.6) node[below] {$mg$};
\draw[fill=gray!20] (B) circle (0.28);
`),
  put("projectile", "the path of something thrown, with its velocity split into parts", String.raw`
\draw[->, thin] (0,0) -- (7.2,0) node[right] {$x$};
\draw[->, thin] (0,0) -- (0,3.6) node[above] {$y$};
\draw[dashed] plot[domain=0:6.4] (\x, {\x - \x*\x/6.4});
\draw[->, very thick] (0,0) -- (1.8,1.8) node[above] {$v_0$};
\draw[->, thick] (0,0) -- (1.8,0) node[below] {$v_0\cos\theta$};
\draw[->, thick] (0,0) -- (0,1.8) node[left] {$v_0\sin\theta$};
\draw[thin] (0.8,0) arc (0:45:0.8);
\node at (22:1.15) {$\theta$};
\fill (3.2,1.6) circle (0.08);
\draw[->, thick] (3.2,1.6) -- (4.6,1.6) node[right] {$v_x$};
\draw[<->, thin] (3.2,0) -- (3.2,1.5) node[midway, right] {$H$};
\draw[<->, thin] (0,-0.9) -- (6.4,-0.9) node[midway, below] {$R$};
`),
  put("vectors", "adding two vectors with a parallelogram", String.raw`
\coordinate (O) at (0,0);
\coordinate (A) at (4,0.8);
\coordinate (B) at (1.4,2.8);
\coordinate (R) at ($(A)+(B)$);
\draw[dashed] (A) -- (R);
\draw[dashed] (B) -- (R);
\draw[->, very thick] (O) -- (A) node[below right] {$\vec{A}$};
\draw[->, very thick] (O) -- (B) node[above left] {$\vec{B}$};
\draw[->, very thick] (O) -- (R) node[above right] {$\vec{A}+\vec{B}$};
\pic[draw, "$\theta$", angle radius=0.8cm] {angle = A--O--B};
`),
  put("split", "one vector split into its x and y parts", String.raw`
\def\a{40}
\def\r{4.6}
\draw[->, thin] (0,0) -- (5,0) node[right] {$x$};
\draw[->, thin] (0,0) -- (0,3.8) node[above] {$y$};
\draw[->, very thick] (0,0) -- (\a:\r) node[above right] {$\vec{F}$};
\draw[->, thick] (0,0) -- ({\r*cos(\a)},0) node[below] {$F_x = F\cos\theta$};
\draw[->, thick] (0,0) -- (0,{\r*sin(\a)}) node[left] {$F_y = F\sin\theta$};
\draw[dashed] (\a:\r) -- ({\r*cos(\a)},0);
\draw[dashed] (\a:\r) -- (0,{\r*sin(\a)});
\draw[thin] (0.9,0) arc (0:\a:0.9);
\node at ({\a/2}:1.3) {$\theta$};
`),
  put("triangle", "a right triangle with its sides and an angle named (Pythagoras, sine and cosine)", String.raw`
\coordinate (A) at (0,0);
\coordinate (B) at (5,0);
\coordinate (C) at (5,3.2);
\draw[thick] (A) -- (B) node[midway, below] {adjacent} -- (C) node[midway, right] {opposite} -- cycle;
\node at (2.2,2) {hypotenuse};
\pic[draw] {right angle = C--B--A};
\pic[draw, "$\theta$", angle radius=0.9cm] {angle = B--A--C};
`),
  put("ladder", "a ladder leaning on a wall with its forces", String.raw`
\draw (0,0) -- (0,5);
\draw (0,0) -- (4.6,0);
\draw[very thick] (2.6,0) -- (0,4.2);
\draw[->, very thick] (0,4.2) -- (1.6,4.2) node[right] {$N_w$};
\draw[->, very thick] (2.6,0) -- (2.6,1.8) node[right] {$N_g$};
\draw[->, very thick] (2.6,0) -- (1.2,0) node[below] {$f$};
\draw[->, very thick] (1.3,2.1) -- (1.3,0.5) node[left] {$mg$};
\draw[thin] (2.1,0) arc (180:121.8:0.5);
\node at (1.95,0.42) {$\theta$};
`),
  put("lens", "a convex lens making a real image, with its rays", String.raw`
\draw[thin] (-5.4,0) -- (5.4,0);
\draw[fill=gray!10] (0,-1.9) .. controls (0.45,-0.7) and (0.45,0.7) .. (0,1.9) .. controls (-0.45,0.7) and (-0.45,-0.7) .. (0,-1.9) -- cycle;
\fill (-2,0) circle (0.06) node[below] {$F$};
\fill (2,0) circle (0.06) node[below] {$F'$};
\draw[->, very thick] (-4,0) -- (-4,1.2) node[above] {object};
\draw[->, very thick] (4,0) -- (4,-1.2) node[below] {image};
\draw (-4,1.2) -- (0,1.2) -- (4,-1.2);
\draw (-4,1.2) -- (4,-1.2);
\draw (-4,1.2) -- (0,-1.2) -- (4,-1.2);
`),
  put("mirror", "a ray of light reflected by a flat mirror", String.raw`
\draw[very thick] (-3,0) -- (3,0);
\draw[dashed] (0,0) -- (0,3) node[above] {normal};
\draw[->, thick] (-2.4,2.4) -- (0,0) node[near start, left] {incident ray};
\draw[->, thick] (0,0) -- (2.4,2.4) node[near end, right] {reflected ray};
\draw[thin] (0,1) arc (90:135:1);
\draw[thin] (0,1) arc (90:45:1);
\node at (112.5:1.4) {$i$};
\node at (67.5:1.4) {$r$};
`),
  put("refraction", "a ray of light bending as it passes from one material into another", String.raw`
\draw (-3.4,0) -- (3.4,0);
\draw[dashed] (0,-2.8) -- (0,2.8);
\draw[->, thick] (-2.4,2.4) -- (0,0);
\draw[->, thick] (0,0) -- (1.45,-2.6);
\draw[thin] (0,0.9) arc (90:135:0.9);
\draw[thin] (0,-0.9) arc (-90:-60.9:0.9);
\node at (112.5:1.3) {$\theta_1$};
\node at (-75:1.3) {$\theta_2$};
\node at (2.7,0.5) {$n_1$};
\node at (2.7,-0.5) {$n_2$};
`),
  put("series", "a circuit with a battery and resistors in series, one after another", String.raw`
\draw (0,0) to[battery, l=$V$] (0,3);
\draw (0,3) to[R, l=$R_1$] (3,3);
\draw (3,3) to[R, l=$R_2$] (6,3);
\draw (6,3) -- (6,0) -- (0,0);
\draw[->, thick] (3.8,0) -- (2.2,0) node[midway, below] {$I$};
`),
  put("parallel", "a circuit with a battery and resistors in parallel, side by side", String.raw`
\draw (0,0) to[battery, l=$V$] (0,3);
\draw (0,3) -- (5.4,3);
\draw (0,0) -- (5.4,0);
\draw (2.7,3) to[R, l=$R_1$] (2.7,0);
\draw (5.4,3) to[R, l=$R_2$] (5.4,0);
\fill (2.7,3) circle (0.07);
\fill (2.7,0) circle (0.07);
\draw[->, thick] (0.6,3) -- (1.9,3) node[midway, above] {$I$};
`),
  put("circle", "something moving in a circle, with its velocity and the force to the middle", String.raw`
\def\a{35}
\draw (0,0) circle (2.4);
\fill (0,0) circle (0.06);
\coordinate (P) at (\a:2.4);
\draw[dashed] (0,0) -- (P) node[midway, below right] {$r$};
\draw[->, very thick] (P) -- ++({\a+90}:1.9) node[above] {$v$};
\draw[->, very thick] (P) -- ++({\a+180}:1.3) node[above left] {$F_c$};
\draw[fill=gray!20] (P) circle (0.2);
`),
  put("collision", "two things before and after they collide", String.raw`
\draw (-3.4,0) -- (3.4,0);
\draw[fill=gray!20] (-2.8,0) rectangle (-1.6,0.9);
\node at (-2.2,0.45) {$m_1$};
\draw[fill=gray!20] (1.4,0) rectangle (2.6,0.9);
\node at (2,0.45) {$m_2$};
\draw[->, very thick] (-1.6,0.45) -- (-0.3,0.45) node[above] {$v_1$};
\draw[->, very thick] (1.4,0.45) -- (0.5,0.45) node[above] {$v_2$};
\node at (0,1.7) {before};
\draw (-3.4,-3) -- (3.4,-3);
\draw[fill=gray!20] (-1.2,-3) rectangle (0,-2.1);
\node at (-0.6,-2.55) {$m_1$};
\draw[fill=gray!20] (0,-3) rectangle (1.2,-2.1);
\node at (0.6,-2.55) {$m_2$};
\draw[->, very thick] (1.2,-2.55) -- (2.4,-2.55) node[above] {$v'$};
\node at (0,-1.3) {after};
`),
  put("hanging", "a weight hanging from two ropes at angles", String.raw`
\def\a{35}
\def\b{55}
\draw (-3.6,0) -- (3.4,0);
\coordinate (O) at (0,-2.2);
\draw (O) -- ({-2.2/tan(\a)},0);
\draw (O) -- ({2.2/tan(\b)},0);
\draw[->, very thick] (O) -- ++({180-\a}:1.5) node[below left] {$T_1$};
\draw[->, very thick] (O) -- ++(\b:1.7) node[right] {$T_2$};
\draw (O) -- (0,-3);
\draw[fill=gray!20] (-0.5,-3.8) rectangle (0.5,-3);
\node at (0,-3.4) {$m$};
\draw[->, very thick] (0,-3.8) -- (0,-5.1) node[right] {$mg$};
`),
];

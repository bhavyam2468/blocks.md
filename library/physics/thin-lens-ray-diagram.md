---
id: thin-lens-ray-diagram
title: Ray diagram for a thin lens
subject: Physics
about: Ray diagram for a converging or diverging thin lens. Move the object between 3F, 2F, 1.5F, F and 0.5F to see where the image forms and how big it is.
asks:
  - ray diagram for a convex lens
  - where is the image when the object is inside the focal length
  - how does a magnifying glass make things look bigger
  - image formed by a concave lens
  - object at 2F of a converging lens
  - real or virtual image, upright or inverted
---
## inputs
lens = choice("converging", "diverging", value="converging", label="lens")
place = choice("3F", "2F", "1.5F", "F", "0.5F", value="3F", label="object at")
## work
r = {"3F": 3, "2F": 2, "1.5F": 1.5, "F": 1, "0.5F": 0.5}[place]
f = 2.0
h = 1.2
F = f if lens == "converging" else -f
far = r * f
ox = -far
inv = 1 / F - 1 / far
if abs(inv) < 1e-9:
    di = 0
    m = 0
    kind = "none"
    head = "No image"
    size = "The rays leave parallel and never meet."
    where = ""
else:
    di = 1 / inv
    m = -di / far
    kind = "real" if di > 0 else "virtual"
    head = kind.capitalize() + ", " + ("upright" if m > 0 else "inverted")
    size = f"{abs(m):.2f} times the object's height."
    where = f"Image {abs(di) / f:.2f} f from the lens, " + ("on the far side." if di > 0 else "on the object's side.")
di_f = di / f
x1 = 6.5 if F > 0 else 3.3
y1 = h - h * x1 / F
x2 = min(6.5, 2.5 * far)
y2 = -h * x2 / far
tip = m * h
ax = di if di < 0 else 0
ay = tip if di < 0 else h
bx = di if di < 0 else ox
by = tip if di < 0 else h
if lens == "converging":
    glass = r"\draw[thick] (0,0) ellipse (0.2 and 3);"
    sign = "f is positive for this lens."
else:
    glass = r"\draw[thick] (-0.25,3) -- (0.25,3) .. controls (0.02,1) and (0.02,-1) .. (0.25,-3) -- (-0.25,-3) .. controls (-0.02,-1) and (-0.02,1) .. (-0.25,3);"
    sign = "f is negative for this lens."
image = ""
mark = ""
if kind != "none":
    image = r"\draw[->, very thick] (%.3f,0) -- (%.3f,%.3f);" % (di, di, tip)
    if lens == "diverging":
        mark = r"\node at (%.3f,-0.6) {image};" % di
    elif m > 0:
        mark = r"\node[above] at (%.3f,%.3f) {image};" % (di, tip)
    else:
        mark = r"\node[below] at (%.3f,%.3f) {image};" % (di, tip)
## figure
\coordinate (T) at ({{ox}},{{h}});
\coordinate (L) at (0,{{h}});
\coordinate (O) at (0,0);
\draw (-6.5,0) -- (6.5,0);
{{ glass }}
\fill (-4,0) circle (0.06) node[below] {2F};
\fill (-2,0) circle (0.06) node[below] {F};
\fill (2,0) circle (0.06) node[below] {F};
\fill (4,0) circle (0.06) node[below] {2F};
\draw[->, very thick] ({{ox}},0) -- (T) node[above] {object};
\draw (T) -- (L) -- ({{x1}},{{y1}});
\draw (T) -- (O) -- ({{x2}},{{y2}});
\draw[dashed] (L) -- ({{ax}},{{ay}});
\draw[dashed] (T) -- ({{bx}},{{by}});
{{ image }}
{{ mark }}
## note
# {{head}}
{{size}}
{{where}}
$\frac{1}{d_o}+\frac{1}{d_i}=\frac{1}{f}$
{{sign}}
## checks
lens="converging", place="3F" -> m=-0.50, di_f=1.50, kind="real"
lens="converging", place="1.5F" -> m=-2.00, di_f=3.00
lens="converging", place="0.5F" -> m=2.00, di_f=-1.00, kind="virtual"
lens="converging", place="F" -> kind="none"
lens="diverging", place="F" -> m=0.50, di_f=-0.50, kind="virtual"

---
id: strong-acid-base-titration
title: Titration curve, strong acid and base
subject: Chemistry
about: pH curve for 25 mL of HCl titrated with NaOH. Set both concentrations and the volume of base added to move along the curve to the equivalence point.
asks:
  - titration curve of HCl with NaOH
  - why does the pH jump suddenly near the equivalence point
  - pH after adding 20 mL of 0.1 M NaOH to 25 mL of 0.1 M HCl
  - strong acid strong base titration graph
  - how much base to neutralise the acid
---
## inputs
ca = slider(0.05, 0.2, value=0.1, step=0.05, unit="mol/L", label="acid")
cb = slider(0.1, 0.5, value=0.1, step=0.05, unit="mol/L", label="base")
vb = slider(0, 60, value=10, step=0.5, unit="mL", label="base added")
## work
va = 25
def ph(v):
    x = (ca * va - cb * v) / (va + v)
    big = (abs(x) + math.sqrt(x * x + 4e-14)) / 2
    p = -math.log10(big)
    return p if x >= 0 else 14 - p
veq = ca * va / cb
xs = [i * 0.25 for i in range(241)]
xs += [veq + d for d in [-0.1, -0.03, -0.01, 0, 0.01, 0.03, 0.1]]
xs = sorted(xs)
ys = [ph(x) for x in xs]
pH = ph(vb)
if abs(vb - veq) < 0.001:
    state = "Equivalence point: neutral."
elif vb < veq:
    state = "Acid is left over."
else:
    state = "Base is left over."
## chart
plt.plot({{ xs }}, {{ ys }})
plt.scatter([{{ vb }}], [{{ pH }}], s=60)
plt.axvline({{ veq }}, linestyle="--", linewidth=1)
plt.xlim(0, 60)
plt.ylim(0, 14)
plt.xlabel("base added (mL)")
plt.ylabel("pH")
## note aside
# pH {{ pH :.2f }}
{{state}}
Equivalence at {{ veq :.1f }} mL.

25 mL HCl with NaOH, at 25 °C.
## checks
ca=0.1, cb=0.1, vb=0 -> pH=1.00, veq=25.0
ca=0.1, cb=0.1, vb=25 -> pH=7.00
ca=0.1, cb=0.1, vb=50 -> pH=12.52
ca=0.2, cb=0.1, vb=0 -> pH=0.70, veq=50.0

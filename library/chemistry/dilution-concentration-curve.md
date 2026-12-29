---
id: dilution-concentration-curve
title: Diluting a solution
subject: Chemistry
about: Concentration after adding water to a solution. Change the starting concentration, starting volume, or water added to see the new molarity and the dilution curve.
asks:
  - how does dilution change molarity
  - concentration after adding water
  - c1v1 equals c2v2 example
  - dilute 2 molar solution to twice its volume
  - final concentration of a solution diluted with water
---
## inputs
C1 = slider(0.1, 5, value=2, step=0.1, unit="M", label="Starting concentration")
V1 = slider(0.1, 2, value=1, step=0.1, unit="L", label="Starting volume")
water = slider(0, 10, value=1, step=0.5, unit="L", label="Water added")
## work
added = [10 * i / 100 for i in range(101)]
concs = [C1 * V1 / (V1 + x) for x in added]
C2 = C1 * V1 / (V1 + water)
total = V1 + water
## chart
import matplotlib.pyplot as plt

x = {{ added }}
y = {{ concs }}
plt.plot(x, y)
plt.axvline({{ water }}, linestyle="--")
plt.plot([{{ water }}], [{{ C2 }}], "o")
plt.xlabel("Water added (L)")
plt.ylabel("Concentration (M)")
## note
# {{ C2 :.3g }} M after adding water

$C_2=\frac{C_1V_1}{V_1+V}$. Total volume is {{ total :.1f }} L. The amount of solute stays the same.
## checks
C1=2, V1=1, water=1 -> C2=1, total=2
C1=1, V1=0.5, water=1.5 -> C2=0.25, total=2
C1=2, V1=1, water=0 -> C2=2, total=1
C1=5, V1=2, water=10 -> C2=0.8333, total=12

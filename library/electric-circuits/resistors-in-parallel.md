---
id: resistors-in-parallel
title: Two resistors in parallel
subject: Electric circuits
about: A source across two parallel resistors, with equivalent resistance and branch currents. Change the voltage or either resistance to see how the current splits.
asks:
  - how to add two resistors in parallel
  - equivalent resistance of 3 ohm and 6 ohm
  - why is parallel resistance less than either resistor
  - current through each resistor in parallel
  - formula for parallel resistors
---
## inputs
V = slider(1, 24, value=12, step=1, unit="V", label="Supply voltage")
R1 = slider(1, 100, value=3, step=1, unit="Ω", label="Resistance 1")
R2 = slider(1, 100, value=6, step=1, unit="Ω", label="Resistance 2")
## work
Rp = 1 / (1 / R1 + 1 / R2)
Itot = V / Rp
I1 = V / R1
I2 = V / R2
bar_names = ["Total", "R1", "R2"]
bar_currents = [Itot, I1, I2]
## figure
\coordinate (Lb) at (0,0);
\coordinate (Lt) at (0,4);
\coordinate (Vb) at (0,1.7);
\coordinate (Vt) at (0,2.3);
\coordinate (T1) at (4,4);
\coordinate (T2) at (6,4);
\coordinate (B1) at (4,0);
\coordinate (B2) at (6,0);
\coordinate (R1b) at (4,1.55);
\coordinate (R1t) at (4,2.45);
\coordinate (R2b) at (6,1.55);
\coordinate (R2t) at (6,2.45);
\draw (Lb) -- (Vb);
\draw (-0.35,1.7) -- (0.35,1.7);
\draw (-0.2,2.3) -- (0.2,2.3);
\draw (Vt) -- (Lt);
\draw (Lt) -- (T2);
\draw (Lb) -- (B2);
\draw (B1) -- (R1b);
\draw (3.75,1.55) rectangle (4.25,2.45);
\draw (R1t) -- (T1);
\draw (B2) -- (R2b);
\draw (5.75,1.55) rectangle (6.25,2.45);
\draw (R2t) -- (T2);
\node[left] at (0,2) {$V$};
\node[left] at (4,2) {$R_1$};
\node[right] at (6,2) {$R_2$};
## note aside
# {{ Rp :.2f }} Ω equivalent

$R_p = \frac{1}{1/R_1+1/R_2}$. Total current is {{ Itot :.2f }} A: {{ I1 :.2f }} A and {{ I2 :.2f }} A in the branches.
## chart
import matplotlib.pyplot as plt

x = {{ bar_names }}
y = {{ bar_currents }}
plt.bar(x, y)
plt.ylabel("Current (A)")
## checks
V=6, R1=2, R2=2 -> Rp=1, Itot=6, I1=3, I2=3
V=12, R1=3, R2=6 -> Rp=2, Itot=6, I1=4, I2=2
V=1, R1=100, R2=100 -> Rp=50, Itot=0.02

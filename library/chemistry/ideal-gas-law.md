---
id: ideal-gas-law
title: Ideal gas law
subject: Chemistry
about: How the pressure of an ideal gas depends on its volume at a fixed temperature. Set the amount, the temperature and the volume and read the pressure.
asks:
  - ideal gas law PV = nRT
  - pressure of a gas when the volume changes
  - Boyle's law graph
  - what does heating do to the pressure of a gas
---
## inputs
n = slider(0.5, 5, step=0.1, value=1, unit="mol", label="Amount")
T = slider(200, 600, step=1, value=298, unit="K", label="Temperature")
V = slider(5, 50, step=0.5, value=24, unit="L", label="Volume")

## work
P = n * 8.314 * T / V
c = n * 8.314 * T

## graph
y = {{c}} / x {4 < x < 52}
({{V}}, {{P}})

## note aside
# {{P:.0f}} kPa
{{P / 101.325:.2f}} atm at {{T - 273.15:.0f}} °C

$PV = nRT$
Twice the volume, half the pressure.

## checks
n=1, T=273, V=22.5 -> P=100.9
n=2, T=300, V=10 -> P=498.8
n=1, T=600, V=50 -> P=99.8

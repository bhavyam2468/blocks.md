---
id: ohms-law-line
title: Ohm's law line
subject: Electric circuits
about: Current through a resistor against voltage, with the operating point marked. Change resistance to tilt the line and voltage to slide the point.
asks:
  - how does current change with voltage
  - ohm's law graph for a resistor
  - current through a resistor at a given voltage
  - what does resistance do to the slope of an IV curve
  - find current from V and R
---
## inputs
V = slider(0, 24, value=12, step=1, unit="V", label="Voltage")
R = slider(1, 50, value=10, step=1, unit="Ω", label="Resistance")

## work
I = V / R

## graph
y = x / {{ R }}
({{ V }}, {{ I }})

## note aside
# {{ I :.2f }} A
$I = V/R$

## checks
V=12, R=10 -> I=1.2
V=24, R=50 -> I=0.48
V=0, R=1 -> I=0
V=24, R=1 -> I=24

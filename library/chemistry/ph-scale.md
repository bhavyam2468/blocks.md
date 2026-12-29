---
id: ph-scale
title: pH from hydrogen ion concentration
subject: Chemistry
about: pH is minus the log of hydrogen ion concentration. Set the concentration to see the pH and whether the solution is acidic or basic.
asks:
  - how to calculate pH from concentration
  - pH of 0.01 M HCl solution
  - what is the pH scale acidic basic
  - hydrogen ion concentration to pH conversion
---
## inputs
e = slider(0, 12, value=2, step=1, label="Exponent")

## work
conc = 10 ** (-e)
ph = e
kind = "acidic" if ph < 7 else "basic" if ph > 7 else "neutral"
row = "| " + " | ".join((f"**{i}**" if i == ph else str(i) for i in range(15))) + " |"

## table
{{row}}

## note aside
# pH = {{ph:.0f}}
$[H^+] = 10^{-{{e}}}$ mol/L, the solution is {{kind}}.

## checks
e=2 -> ph=2, conc=0.01
e=7 -> ph=7
e=12 -> ph=12
e=0 -> ph=0, conc=1

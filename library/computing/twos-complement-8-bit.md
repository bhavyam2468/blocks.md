---
id: twos-complement-8-bit
title: Two's complement in 8 bits
subject: Computer science
about: Shows how a whole number from -128 to 127 is bits in 8 bits, with flip and add one for negatives and the place values that sum back to it.
asks:
  - what is -42 in two's complement
  - how are negative numbers bits in binary
  - flip the bits and add one
  - 8 bit signed integer representation of -1
  - why does a signed byte go from -128 to 127
---
## inputs
n = slider(-128, 127, value=-42, step=1, label="number")
## work
v = int(n)
def eight(x):
    return [(x >> k) & 1 for k in range(7, -1, -1)]
mag = abs(v)
unsigned = v % 256
size = eight(mag)
res = eight(unsigned)
bits = "".join(str(b) for b in res)
hexa = format(unsigned, "02X")
weights = [-128, 64, 32, 16, 8, 4, 2, 1]
terms = [str(w) for w, b in zip(weights, res) if b]
total = " + ".join(terms) if terms else "0"
flip = [str(1 - b) for b in size] if v < 0 else ["–"] * 8
last = "add 1" if v < 0 else "bits"
r0 = "| _place_ | " + " | ".join("_" + str(w) + "_" for w in weights) + " |"
r1 = "| _" + str(mag) + "_ | " + " | ".join(str(b) for b in size) + " |"
r2 = "| _flip_ | " + " | ".join(flip) + " |"
r3 = "| _" + last + "_ | " + " | ".join("**1**" if b else "0" for b in res) + " |"
## table
{{ r0 }}
{{ r1 }}
{{ r2 }}
{{ r3 }}
## note
# {{v}} = {{bits}}
{{total}} = {{v}}
Hex {{hexa}}. Read as unsigned it is {{unsigned}}.
## checks
n=-42 -> bits="11010110", unsigned=214, hexa="D6"
n=-1 -> bits="11111111", unsigned=255
n=-128 -> bits="10000000", unsigned=128
n=127 -> bits="01111111", unsigned=127
n=0 -> bits="00000000", total="0"

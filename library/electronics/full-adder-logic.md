---
id: full-adder-logic
title: Full adder from logic gates
subject: Digital electronics
about: A 1-bit full adder with carry-in, sum, and carry-out built from XOR, AND, and OR gates. Toggle inputs to trace the sum and carry bits.
asks:
  - full adder circuit diagram
  - 1 bit full adder truth table
  - add two bits with carry in
  - logic gates for sum and carry out
  - full adder verilog gates
---
## inputs
A = switch(0)
B = switch(0)
Cin = switch(0)
## logic
input A, B, Cin;
output Sum, Cout;
xor g1(s1, A, B);
xor g2(Sum, s1, Cin);
and g3(c1, A, B);
and g4(c2, s1, Cin);
or g5(Cout, c1, c2);
## table
| A | B | Cin | Sum | Cout |
|---|---|-----|-----|------|
| 0 | 0 | 0 | 0 | 0 |
| 0 | 0 | 1 | 1 | 0 |
| 0 | 1 | 0 | 1 | 0 |
| 0 | 1 | 1 | 0 | 1 |
| 1 | 0 | 0 | 1 | 0 |
| 1 | 0 | 1 | 0 | 1 |
| 1 | 1 | 0 | 0 | 1 |
| 1 | 1 | 1 | 1 | 1 |
## note aside
# {{A}} + {{B}} + {{Cin}} = {{Cout}}{{Sum}}
in binary. Sum is $A \oplus B \oplus C_{in}$; carry out is $(A \cdot B) + (C_{in} \cdot (A \oplus B))$.
## checks
A=0, B=0, Cin=0 -> Sum=0, Cout=0
A=1, B=0, Cin=0 -> Sum=1, Cout=0
A=1, B=1, Cin=0 -> Sum=0, Cout=1
A=1, B=1, Cin=1 -> Sum=1, Cout=1

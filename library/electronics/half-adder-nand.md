---
id: half-adder-nand
title: Half adder from NAND gates
subject: Digital electronics
about: A half adder built only from five NAND gates, with its truth table. Press A and B to see the ones run through to sum and carry.
asks:
  - half adder using only nand gates
  - implement a half adder with NAND
  - how do you add two bits with universal gates
  - circuit for sum and carry of A and B
  - truth table of a half adder
---
## inputs
A = switch(1)
B = switch(0)

## logic
input A, B;
output Sum, Carry;
nand n1(w1, A, B);
nand n2(w2, A, w1);
nand n3(w3, B, w1);
nand n4(Sum, w2, w3);
nand n5(Carry, w1, w1);

## table
| A | B | Sum | Carry |
|---|---|-----|-------|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

## note aside
# {{A}} + {{B}} = {{Carry}}{{Sum}}
in binary. Sum is A XOR B, carry is A AND B.

## checks
A=0, B=0 -> Sum=0, Carry=0
A=1, B=0 -> Sum=1, Carry=0
A=1, B=1 -> Sum=0, Carry=1

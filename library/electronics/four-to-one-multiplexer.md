---
id: four-to-one-multiplexer
title: 4-to-1 multiplexer
subject: Digital electronics
about: A multiplexer from AND, OR and NOT gates. The two select lines pick which of the four data inputs reaches the output.
asks:
  - 4 to 1 multiplexer circuit
  - how does a mux select an input
  - data selector with two select lines
  - 4x1 MUX using basic gates
---
## inputs
D0 = switch(0)
D1 = switch(1)
D2 = switch(0)
D3 = switch(0)
S1 = switch(0)
S0 = switch(1)

## work
picked = 2 * S1 + S0

## logic
input D0, D1, D2, D3, S1, S0;
output Y;
not n1(ns1, S1);
not n0(ns0, S0);
and g0(y0, D0, ns1, ns0);
and g1(y1, D1, ns1, S0);
and g2(y2, D2, S1, ns0);
and g3(y3, D3, S1, S0);
or o1(Y, y0, y1, y2, y3);

## table
| S1 | S0 | Y follows |
|----|----|-----------|
| 0 | 0 | D0 |
| 0 | 1 | D1 |
| 1 | 0 | D2 |
| 1 | 1 | D3 |

## note aside
# Y = D{{picked}} = {{Y}}
The select lines spell {{picked}} in binary, so only that AND gate can open.

## checks
D0=1, D1=0, S1=0, S0=0 -> Y=1, picked=0
D1=0, D2=1, S1=1, S0=0 -> Y=1, picked=2
D3=0, D2=1, S1=1, S0=1 -> Y=0, picked=3

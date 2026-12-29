---
id: big-o-growth
title: How fast algorithms grow
subject: Computer science
about: Four growth curves for the same input size n. Change n to see linear, quadratic and exponential costs pull apart.
asks:
  - big O n squared vs n log n chart
  - how fast does n^2 grow compared to n
  - exponential vs polynomial growth graph
  - algorithm complexity comparison chart
---
## inputs
n = slider(1, 10, value=8, step=1, label="n")

## work
xs = [i for i in range(1, 11)]
lin = [x for x in xs]
nlogn = [x * math.log2(x) if x > 1 else 0 for x in xs]
quad = [x * x for x in xs]
exp = [2 ** x for x in xs]
vn = n
vlog = n * math.log2(n) if n > 1 else 0
vquad = n * n
vexp = 2 ** n

## chart
xs = {{xs}}
plt.plot(xs, {{lin}}, label="n")
plt.plot(xs, {{nlogn}}, label="n log n")
plt.plot(xs, {{quad}}, label="n^2")
plt.plot(xs, {{exp}}, label="2^n")
plt.scatter([{{n}}], [{{vquad}}])
plt.xlabel("n")
plt.ylabel("operations")
plt.legend()

## note aside
# At n = {{n}}, n^2 = {{vquad}}
n = {{vn}}, n log n = {{vlog:.1f}}, 2^n = {{vexp}}

## checks
n=10 -> vquad=100, vexp=1024
n=5 -> vquad=25, vexp=32, vlog=11.6
n=1 -> vquad=1, vexp=2, vlog=0
n=8 -> vquad=64, vexp=256

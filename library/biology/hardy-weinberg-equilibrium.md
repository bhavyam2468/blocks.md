---
id: hardy-weinberg-equilibrium
title: Hardy-Weinberg genotype frequencies
subject: Biology
about: Genotype frequencies p squared, 2pq, and q squared across all dominant allele frequencies. Move p to see how recessive alleles stay hidden in carriers when q is small.
asks:
  - hardy weinberg equilibrium graph of p2 2pq q2
  - why are there more carriers than affected people for a recessive trait
  - find genotype frequencies when p is 0.8
  - maximum frequency of heterozygotes in a population
  - how allele frequency sets AA Aa and aa shares
---
## inputs
p = slider(0.05, 0.95, value=0.80, step=0.05, label="Dominant allele p")

## work
q = 1.0 - p
AA = 100.0 * p * p
Aa = 100.0 * 2.0 * p * q
aa = 100.0 * q * q
ratio = (2.0 * p) / q
ps = [round(i / 100.0, 4) for i in range(101)]
het_curve = [round(100.0 * 2.0 * x * (1.0 - x), 4) for x in ps]
dom_curve = [round(100.0 * x * x, 4) for x in ps]
rec_curve = [round(100.0 * (1.0 - x) * (1.0 - x), 4) for x in ps]

## chart
import matplotlib.pyplot as plt

ps = {{ ps }}
het_curve = {{ het_curve }}
dom_curve = {{ dom_curve }}
rec_curve = {{ rec_curve }}

fig, ax = plt.subplots()
ax.plot(ps, het_curve, linewidth=2.2, label="Aa (2pq)")
ax.plot(ps, dom_curve, label="AA (p²)")
ax.plot(ps, rec_curve, label="aa (q²)")
ax.axvline({{ p }}, linestyle="--", alpha=0.5)
ax.scatter([{{ p }}, {{ p }}, {{ p }}], [{{ Aa }}, {{ AA }}, {{ aa }}], zorder=5)
ax.set_xlim(0, 1)
ax.set_ylim(0, 100)
ax.set_xlabel("Dominant allele frequency p")
ax.set_ylabel("Genotype share (%)")
ax.legend()

## note aside
# {{ Aa :.1f }}% carriers (Aa)
$p = {{ p :.2f }}, \; q = {{ q :.2f }}$

$p^2$: {{ AA :.1f }}% (AA) · $q^2$: {{ aa :.1f }}% (aa)
{{ ratio :.1f }} carriers for every aa individual.

Assumes random mating, large population, no selection or mutation.

## checks
p=0.50 -> q=0.50, AA=25.0, Aa=50.0, aa=25.0, ratio=2.0
p=0.80 -> q=0.20, AA=64.0, Aa=32.0, aa=4.0, ratio=8.0
p=0.95 -> q=0.05, AA=90.25, Aa=9.5, aa=0.25, ratio=38.0
p=0.05 -> q=0.95, AA=0.25, Aa=9.5, aa=90.25

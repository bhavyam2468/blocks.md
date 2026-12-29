---
id: compound-interest-growth
title: Compound interest over the years
subject: Finance
about: What a sum grows to at a yearly rate, against simple interest. Set the sum, the rate, the years and how often interest is added.
asks:
  - how does compound interest grow
  - compound versus simple interest
  - what will my savings be worth in 20 years
  - difference between yearly and monthly compounding
---
## inputs
start = slider(100, 10000, step=100, value=1000, label="You put in")
rate = slider(0.5, 15, step=0.5, value=7, unit="%", label="Rate")
years = slider(2, 40, value=20, label="Years")
often = choice("yearly", "monthly", "daily", label="Added")

## work
n = {"yearly": 1, "monthly": 12, "daily": 365}[often]
r = rate / 100
at = [i for i in range(years + 1)]
compound = [round(start * (1 + r / n) ** (n * t), 2) for t in at]
simple = [round(start * (1 + r * t), 2) for t in at]
end = compound[-1]

## chart
import matplotlib.pyplot as plt
plt.plot({{at}}, {{compound}}, label="Compound")
plt.plot({{at}}, {{simple}}, label="Simple")
plt.xlabel("Years")
plt.ylabel("Worth")
plt.legend()

## note aside
# {{end:,.0f}}
after {{years}} years, {{end - simple[-1]:,.0f}} more than with simple interest

$A = P(1 + \frac{r}{n})^{nt}$

## checks
start=1000, rate=7, years=20, often="yearly" -> end=3869.68
start=1000, rate=5, years=10, often="monthly" -> end=1647.01
start=1000, rate=10, years=2 -> end=1210, simple[-1]=1200

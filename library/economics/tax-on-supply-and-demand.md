---
id: tax-on-supply-and-demand
title: Who pays a tax: supply and demand
subject: Economics
about: Supply and demand lines with a per unit tax. Change the tax and how steep each line is to see the new prices, who bears the tax and the deadweight loss.
asks:
  - who actually pays a tax, buyers or sellers
  - supply and demand graph with a per unit tax
  - deadweight loss of a tax explained
  - how does elasticity affect tax incidence
  - what happens to price and quantity when the government taxes a good
---
## inputs
tax = slider(0, 40, value=20, step=2, label="tax per unit")
b = slider(0.5, 2, value=1, step=0.25, label="demand steepness")
d = slider(0.5, 2, value=1, step=0.25, label="supply steepness")
## work
q0 = 80 / (b + d)
p0 = 100 - b * q0
q = (80 - tax) / (b + d)
pb = 100 - b * q
ps = pb - tax
buyers = 100 * b / (b + d)
revenue = tax * q
dwl = 0.5 * tax * (q0 - q)
dend = 100 - 100 * b
send = 20 + 100 * d
## chart
plt.plot([0, 100], [100, {{ dend }}], label="demand")
plt.plot([0, 100], [20, {{ send }}], label="supply")
plt.fill_between([0, {{ q }}], [{{ ps }}, {{ ps }}], [{{ pb }}, {{ pb }}], alpha=0.3, label="tax raised")
plt.fill([{{ q }}, {{ q0 }}, {{ q }}], [{{ pb }}, {{ p0 }}, {{ ps }}], alpha=0.6, label="lost")
plt.scatter([{{ q }}, {{ q }}], [{{ pb }}, {{ ps }}])
plt.xlim(0, 100)
plt.ylim(0, 120)
plt.xlabel("quantity (units)")
plt.ylabel("price per unit")
plt.legend()
## note aside
# Buyers bear {{ buyers :.0f }}%
Buyers pay {{ pb :.1f }}
Sellers keep {{ ps :.1f }}
Sold: {{ q :.1f }}, was {{ q0 :.1f }}

Tax raised {{ revenue :.0f }}
Deadweight loss {{ dwl :.0f }}

The steeper side bears more.
## checks
tax=20, b=1, d=1 -> q0=40.0, q=30.0, pb=70.0, ps=50.0, revenue=600, dwl=100
tax=0, b=1, d=1 -> q=40.0, pb=60.0, revenue=0, dwl=0
tax=20, b=2, d=0.5 -> p0=36.0, pb=52.0, ps=32.0, buyers=80

---
id: supply-demand-equilibrium
title: Supply and demand market equilibrium
subject: Economics
about: Linear supply and demand curves with a per-unit tax. Shows equilibrium price, quantity, consumer and producer price, and tax revenue.
asks:
  - supply and demand equilibrium price
  - effect of tax on equilibrium quantity
  - market clearing price and quantity
  - deadweight loss and tax incidence
  - supply curve meets demand curve
---
## inputs
demand_shift = slider(-20, 20, value=0, step=5, label="Demand shift")
supply_shift = slider(-20, 20, value=0, step=5, label="Supply shift")
tax = slider(0, 10, value=0, step=2, unit="$", label="Per-unit tax")
## work
p_buyer = 20.0 + 0.25 * (demand_shift - supply_shift) + 0.5 * tax
p_seller = p_buyer - tax
q_star = (100.0 + demand_shift) - 2.0 * p_buyer
tax_revenue = tax * q_star

qs = [0, 20, 40, 60, 80, 100]
p_dem = [(100.0 + demand_shift - q) / 2.0 for q in qs]
p_sup = [(q - 20.0 - supply_shift) / 2.0 + tax for q in qs]
## chart
import matplotlib.pyplot as plt

qs = {{qs}}
p_dem = {{p_dem}}
p_sup = {{p_sup}}
q_star = {{q_star}}
p_buyer = {{p_buyer}}
p_seller = {{p_seller}}
tax = {{tax}}

fig, ax = plt.subplots()
ax.plot(qs, p_dem, label="Demand", color="tab:blue", lw=2)
ax.plot(qs, p_sup, label="Supply", color="tab:orange", lw=2)
ax.plot(q_star, p_buyer, "o", color="tab:red", markersize=7)

if tax > 0:
    ax.plot(q_star, p_seller, "s", color="tab:green", markersize=6)
    ax.vlines(q_star, p_seller, p_buyer, colors="tab:red", linestyles="dashed", lw=1.5)

ax.set_xlim(0, 100)
ax.set_ylim(0, 60)
ax.set_xlabel("Quantity")
ax.set_ylabel("Price ($)")
ax.legend(loc="upper right")
ax.grid(True, alpha=0.3)
## note aside
# $Q^* = {{q_star:.0f}}\text{ units}$
Buyer price: ${{p_buyer:.2f}}
Seller price: ${{p_seller:.2f}}

Tax revenue: ${{tax_revenue:.0f}}
## checks
demand_shift=0, supply_shift=0, tax=0 -> q_star=60.0, p_buyer=20.0, p_seller=20.0
demand_shift=0, supply_shift=0, tax=4 -> q_star=56.0, p_buyer=22.0, tax_revenue=224.0
demand_shift=20, supply_shift=0, tax=0 -> q_star=70.0, p_buyer=25.0, p_seller=25.0
demand_shift=-20, supply_shift=0, tax=6 -> q_star=44.0, p_buyer=18.0, tax_revenue=264.0

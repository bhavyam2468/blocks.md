---
id: loan-monthly-payment
title: Loan payment and how much is interest
subject: Finance
about: The fixed monthly payment on a loan, and for each year how much of what you pay is interest and how much is principal. Set the amount, the yearly rate and the years.
asks:
  - monthly payment on a 200000 mortgage at 6 percent for 30 years
  - how much interest will I pay in total on a loan
  - loan amortization schedule
  - why is most of my early payment interest
  - car loan payment calculator
  - how does a longer term change what I pay
---
## inputs
amount = slider(1000, 1000000, value=200000, step=1000, unit="USD", label="Loan")
rate = slider(0, 20, value=6, step=0.1, unit="% a year", label="Rate")
years = slider(1, 40, value=30, step=1, unit="years", label="Term")
## work
n = years * 12
r = rate / 1200
pay = amount / n if r == 0 else amount * r / (1 - (1 + r) ** (-n))
bal = amount
yrs = []
ints = []
prins = []
for y in range(years):
    i_sum = 0.0
    p_sum = 0.0
    for m in range(12):
        i = bal * r
        p = pay - i
        bal = bal - p
        i_sum = i_sum + i
        p_sum = p_sum + p
    yrs.append(y + 1)
    ints.append(round(i_sum, 2))
    prins.append(round(p_sum, 2))
interest = round(pay * n - amount, 2)
## chart
import matplotlib.pyplot as plt
yrs = {{ yrs }}
ints = {{ ints }}
prins = {{ prins }}
fig, ax = plt.subplots()
ax.bar(yrs, ints, label="Interest")
ax.bar(yrs, prins, bottom=ints, label="Principal")
ax.set_xlabel("Year")
ax.set_ylabel("Paid per year [USD]")
ax.legend()
## note aside
# {{ pay :,.2f }} USD a month
{{ interest :,.0f }} USD interest in all
$M=P\frac{r}{1-(1+r)^{-n}}$
r is the monthly rate, n the number of months. Fixed rate.
## checks
amount=200000, rate=6, years=30 -> pay=1199.10
amount=10000, rate=5, years=5 -> pay=188.71
amount=200000, rate=0, years=20 -> pay=833.33, interest=0.0
amount=10000, rate=5, years=5 -> interest>1300

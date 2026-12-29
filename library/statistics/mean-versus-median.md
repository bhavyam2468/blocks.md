---
id: mean-versus-median
title: Mean and median of your numbers
subject: Statistics
about: Sorts a typed list, marks the middle and draws the mean and median over the values. Change the numbers to see how one outlier pulls the mean.
asks:
  - difference between mean and median
  - how do outliers affect the average
  - find the median of 3, 4, 4, 5, 6, 7, 30
  - why is median income used instead of average income
  - how to get the median with an even number of values
---
## inputs
data = numbers(3, 4, 4, 5, 6, 7, 30, most=12, label="numbers")
## work
xs = sorted(data)
n = len(xs)
total = sum(xs)
avg = total / n
mid = [n // 2] if n % 2 else [n // 2 - 1, n // 2]
med = sum(xs[i] for i in mid) / len(mid)
def show(x):
    return str(int(x)) if x == int(x) else str(x)
row = "| " + " | ".join("**" + show(x) + "**" if i in mid else show(x) for i, x in enumerate(xs)) + " |"
places = list(range(1, n + 1))
how = "The middle value." if n % 2 else "Halfway between the two middle values."
## table
{{ row }}
## chart
plt.bar({{ places }}, {{ xs }}, alpha=0.5)
plt.axhline({{ avg }}, label="mean")
plt.axhline({{ med }}, linestyle="--", label="median")
plt.xlabel("place in order")
plt.ylabel("value")
plt.legend()
## note aside
# Median {{ med :g }}
# Mean {{ avg :.2f }}
{{how}}
Mean is the sum {{ total :g }} divided by {{n}}.
## checks
data=[3,4,4,5,6,7,30] -> avg=8.43, med=5
data=[10,1,3,2] -> avg=4.0, med=2.5
data=[9] -> avg=9, med=9
data=[8,2] -> avg=5, med=5

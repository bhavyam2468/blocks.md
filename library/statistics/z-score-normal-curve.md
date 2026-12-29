---
id: z-score-normal-curve
title: Z-score and percentile on a normal curve
subject: Statistics
about: A normal curve with the area below one value shaded. Set the mean, the standard deviation and the value to get its z-score and the share of results at or below it.
asks:
  - how do I find the z-score of a value
  - what percentile is a score of 130 when the mean is 100 and sd is 15
  - what percent of a normal distribution lies below z
  - how many standard deviations above the mean is my result
  - area under the bell curve to the left of x
  - is my exam mark in the top ten percent
---
## inputs
mean = slider(0, 200, value=100, step=1, label="Mean")
sd = slider(1, 50, value=15, step=1, label="Standard deviation")
score = slider(0, 200, value=130, step=1, label="Value")
## work
z = (score - mean) / sd
pct = 50 * (1 + math.erf(z / math.sqrt(2)))
lo = min(mean - 4 * sd, score - sd)
hi = max(mean + 4 * sd, score + sd)
xs = [round(lo + (hi - lo) * i / 200, 4) for i in range(201)]
ys = [round(math.exp(-0.5 * ((v - mean) / sd) ** 2) / (sd * math.sqrt(2 * math.pi)), 6) for v in xs]
## chart
import matplotlib.pyplot as plt
xs = np.array({{ xs }})
ys = np.array({{ ys }})
cut = {{ score }}
fig, ax = plt.subplots()
ax.plot(xs, ys)
ax.fill_between(xs, ys, where=xs <= cut, alpha=0.4)
ax.axvline(cut, linestyle="--")
ax.set_xlabel("Value")
ax.set_ylabel("Density [1/unit]")
## note
# {{ pct :.1f }} % at or below
$z=\frac{x-\mu}{\sigma}$
**z = {{ z :.2f }}**
Assumes a normal distribution.
## checks
mean=100, sd=15, score=130 -> z=2.0, pct=97.7
mean=100, sd=15, score=100 -> z=0.0, pct=50.0
mean=100, sd=15, score=85 -> z=-1.0, pct=15.9
mean=70, sd=10, score=85 -> z=1.5, pct=93.3

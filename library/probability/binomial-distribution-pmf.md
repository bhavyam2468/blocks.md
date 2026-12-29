---
id: binomial-distribution-pmf
title: Binomial distribution PMF
subject: Probability
about: Probability mass function of the binomial distribution B(n, p). Highlights P(X = k) with expected value and standard deviation.
asks:
  - binomial distribution formula and graph
  - probability of k successes in n trials
  - binomial pmf bar chart
  - expected value and variance of binomial
  - coin toss probability distribution
---
## inputs
n = slider(1, 20, value=10, step=1, label="Trials n")
p = slider(0.05, 0.95, value=0.5, step=0.05, label="Success probability p")
k = slider(0, 20, value=5, step=1, label="Successes k")
## work
import math

mean = n * p
variance = n * p * (1.0 - p)
std_dev = math.sqrt(variance)

probs = []
for x in range(n + 1):
    comb = math.comb(n, x)
    prob_x = comb * (p ** x) * ((1.0 - p) ** (n - x))
    probs.append(prob_x)

p_k = probs[k] if k <= n else 0.0

xs = list(range(n + 1))
bar_colors = ["tab:red" if x == k else "tab:blue" for x in xs]
## chart
import matplotlib.pyplot as plt

xs = {{xs}}
probs = {{probs}}
colors = {{bar_colors}}
mean = {{mean}}

fig, ax = plt.subplots()
ax.bar(xs, probs, color=colors, width=0.7, edgecolor="black", alpha=0.8)
ax.axvline(mean, color="black", linestyle="--", lw=1.5, label=f"Mean = {mean:.1f}")

ax.set_xticks(xs)
ax.set_xlabel("Number of successes (x)")
ax.set_ylabel("Probability P(X = x)")
ax.set_ylim(0, max(probs) * 1.25)
ax.legend(loc="upper right")
ax.grid(True, axis="y", alpha=0.3)
## note aside
# $P(X = {{k}}) = {{p_k:.4f}}$
Mean $\mu = n p = {{mean:.2f}}$
Std dev $\sigma = \sqrt{n p (1-p)} = {{std_dev:.2f}}$

$P(X = k) = \binom{n}{k} p^k (1-p)^{n-k}$
## checks
n=10, p=0.5, k=5 -> p_k=0.2461, mean=5.0, variance=2.5
n=4, p=0.5, k=2 -> p_k=0.375, mean=2.0, std_dev=1.0
n=5, p=0.2, k=0 -> p_k=0.3277, mean=1.0, variance=0.8
n=5, p=0.5, k=10 -> p_k=0.0

---
id: dice-sum-probabilities
title: Chance of a sum when rolling dice
subject: Probability
about: The chance of each total when you roll one to six dice. Pick the number of dice and a sum to see how many of the possible rolls give it.
asks:
  - why is 7 the most likely sum with two dice
  - probability of rolling a 10 with three dice
  - how many ways to make a sum with dice
  - distribution of the sum of two dice
  - what are the odds of rolling 21 with six dice
  - chance of getting a total of 12 on two dice
---
## inputs
dice = slider(1, 6, value=2, step=1, label="Dice")
target = slider(1, 36, value=7, step=1, label="Sum")
## work
counts = [1]
for _ in range(dice):
    new = [0] * (len(counts) + 6)
    for si, c in enumerate(counts):
        if c:
            for f in range(1, 7):
                new[si + f] += c
    counts = new
total = 6 ** dice
sums = list(range(dice, 6 * dice + 1))
tgt = min(max(target, dice), 6 * dice)
ways = counts[tgt]
p = ways / total * 100
avg = 3.5 * dice
hit = [round(counts[s] / total * 100, 4) if s == tgt else 0 for s in sums]
rest = [round(counts[s] / total * 100, 4) if s != tgt else 0 for s in sums]
## chart
import matplotlib.pyplot as plt
sums = {{ sums }}
hit = {{ hit }}
rest = {{ rest }}
fig, ax = plt.subplots()
ax.bar(sums, hit)
ax.bar(sums, rest)
ax.set_xlabel("Sum")
ax.set_ylabel("Chance [%]")
## note aside
# {{ p :.1f }} % for a sum of {{ tgt }}
{{ ways }} of {{ total }} rolls
Average sum {{ avg :.1f }}
Fair dice. A sum outside the possible range moves to the nearest one.
## checks
dice=2, target=7 -> ways=6, p=16.7, tgt=7
dice=1, target=20 -> tgt=6, p=16.7
dice=3, target=10 -> ways=27, p=12.5
dice=6, target=21 -> ways=4332, p=9.3
dice=2, target=1 -> tgt=2, ways=1, p=2.8

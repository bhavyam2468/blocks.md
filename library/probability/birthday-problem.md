---
id: birthday-problem
title: Birthday problem
subject: Probability
about: The chance that at least two people in a group share a birthday, drawn against group size. Move the group size to see the chance and where it crosses half.
asks:
  - chance two people share a birthday
  - how many people for a 50% chance of same birthday
  - birthday paradox probability
  - probability of a shared birthday in a class
  - chance of no shared birthday among 23 people
---
## inputs
n = slider(1, 60, value=23, step=1, unit="people", label="Group size")

## work
ns = list(range(1, 61))
ps = []
for k in ns:
    same = 1.0
    for i in range(k):
        same *= (365 - i) / 365
    ps.append(1 - same)
p = ps[int(n) - 1]
pct = 100 * p
ps_pct = [100 * q for q in ps]

## chart
people = {{ ns }}
chance = {{ ps_pct }}
n = {{ n }}
pct = {{ pct }}
fig, ax = plt.subplots()
ax.plot(people, chance)
ax.scatter([n], [pct])
ax.set_xlabel("People")
ax.set_ylabel("Chance (%)")
ax.set_xlim(0, 60)
ax.set_ylim(0, 100)

## note aside
# {{ pct :.1f }}%
chance two of {{ n }} share a birthday.
In a 365-day year.

## checks
n=1 -> p=0
n=2 -> p=0.0027
n=10 -> p=0.1169
n=23 -> p=0.5073
n=50 -> p=0.9704
n=60 -> p=0.9941

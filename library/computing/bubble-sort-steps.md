---
id: bubble-sort-steps
title: Bubble sort, one comparison at a time
subject: Computer science
about: Bubble sort on a list you type. Each step compares two neighbours and swaps them if the left one is bigger. Numbers struck out are already in place.
asks:
  - how does bubble sort work
  - bubble sort step by step on 5 3 8 1
  - show the passes of bubble sort
  - when does bubble sort swap two elements
  - trace bubble sort by hand
  - sort a list by swapping neighbours
---
## inputs
nums = numbers(5, 3, 8, 1, most=8, label="Numbers")
step = steps("stops", label="Step")
## work
arr = list(nums)
n = len(arr)
states = [(list(arr), -1, -1, "Press play")]
for end in range(n - 1, 0, -1):
    for j in range(end):
        a = arr[j]
        b = arr[j + 1]
        if a > b:
            arr[j] = b
            arr[j + 1] = a
            msg = f"Compare {a:g} and {b:g}: swap"
        else:
            msg = f"Compare {a:g} and {b:g}: keep"
        states.append((list(arr), j, end, msg))
total = max(1, len(states) - 1)
stops = len(states)
idx = min(step, len(states) - 1)
cur, jj, ee, msg = states[idx]
fin = idx == len(states) - 1
cells = []
for i, v in enumerate(cur):
    t = f"{v:g}"
    if fin:
        t = f"~~{t}~~"
    elif jj >= 0 and (i == jj or i == jj + 1):
        t = f"**{t}**"
    elif jj >= 0 and i > ee:
        t = f"~~{t}~~"
    cells.append(t)
row = "| " + " | ".join(cells) + " |"
first = cur[0]
end_value = cur[-1]
## table
{{ row }}
## note
# {{ msg }}
{{ idx }} of {{ total }} comparisons
Swap when the left number is bigger.
## checks
nums=[5,3,8], step=0 -> total=3, first=5
nums=[5,3,8], step=1 -> first=3
nums=[3,2,1], step=3 -> first=1, end_value=3
nums=[4], step=0 -> total=1, first=4

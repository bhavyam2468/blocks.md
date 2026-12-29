---
id: binary-search-steps
title: Binary search, step by step
subject: Computer science
about: Binary search on a sorted list of your own numbers. Go through it one look at a time and see which half is thrown away.
asks:
  - how does binary search work
  - trace binary search for a target in a sorted array
  - low mid high pointers in binary search
  - why is binary search log n
---
## inputs
xs = numbers(3, 8, 12, 17, 21, 26, 30, 38, 44, 51, label="List")
target = slider(0, 60, step=1, value=38, label="Look for")
i = steps("count")

## work
xs = sorted(xs)
lo = 0
hi = len(xs) - 1
looks = []
while lo <= hi:
    mid = (lo + hi) // 2
    looks.append((lo, mid, hi))
    if xs[mid] == target:
        break
    if xs[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
count = len(looks)
now = looks[min(i, count - 1)]
found = xs[now[1]] == target
last = i >= count - 1
cells = []
for k, x in enumerate(xs):
    if k == now[1]:
        cells.append(f"**{x}**")
    elif k < now[0] or k > now[2]:
        cells.append(f"~~{x}~~")
    else:
        cells.append(str(x))
row = "| " + " | ".join(cells) + " |"
if found:
    says = f"{target} is here, after {i + 1} looks"
elif last:
    says = f"{target} isn't in the list"
elif xs[now[1]] < target:
    says = f"{xs[now[1]]} is too small: leave the left half"
else:
    says = f"{xs[now[1]]} is too big: leave the right half"

## table
{{row}}

## note
**{{says}}**
At most {{ int(math.log2(len(xs))) + 1 }} looks for {{len(xs)}} numbers.

## checks
target=38 -> count=2
target=21 -> count=1
target=5 -> count=3, looks[0][1]=4
xs=[1, 2, 3], target=2 -> count=1

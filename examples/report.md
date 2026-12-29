# The year the shop paid for itself

We opened in January with a loan, one oven and no idea how much bread a street eats. By December the loan was gone. Here is how that went, month by month, and what I'd do differently.

## Bread carried it, coffee saved it

```python chart: Takings by month, in thousands
import matplotlib.pyplot as plt
months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
bread = [3.1, 3.4, 4.0, 4.6, 4.9, 4.4, 3.8, 3.6, 5.1, 5.8, 6.2, 7.4]
coffee = [0.4, 0.6, 0.9, 1.4, 2.1, 2.9, 3.3, 3.4, 2.8, 2.6, 2.7, 3.0]
plt.plot(months, bread, label="Bread")
plt.plot(months, coffee, label="Coffee")
plt.legend()
```

Nobody buys a warm loaf in July. Sales of bread fell by a third over the summer while the oven cost the same to run, and in the first week of August we took less than the rent. What kept the lights on was iced coffee, which we'd only started selling because a regular asked.

```live compound-interest-growth aside: What the loan would have cost if we'd let it run
start=8000
rate=9
years=5
```

The loan was 8,000 at nine percent. I'd planned to take five years over it. Then I moved the slider on this and saw what five years does, and we put every good week into paying it down.

If you're reading this as a page, you can move it too. On paper it shows the numbers I started from.

## How a morning runs

```mermaid
flowchart LR
A[Dough out at 4] --> B[First bake]
B --> C{Rain?}
C -->|yes| D[Half the baguettes]
C -->|no| E[Full second bake]
D --> F[Doors at 7]
E --> F
```

That one question about rain is worth about 60 a week. On wet days we used to throw away a third of the second bake. Now I look at the sky first.

## Next year

| | This year | Next year |
|---|---:|---:|
| Loaves a day | 140 | 180 |
| People working | 2 | 3 |
| Days closed | 11 | 25 |

The last row matters most to me.

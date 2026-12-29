# Showing things with blocks.md

You can put things to look at and to use into your Markdown: charts, graphs, circuits, figures, molecules, flowcharts and small simulations. Each is an ordinary code fence. The reader sees the picture, never the code.

## The fence

Three backticks, the language, the element, and after a colon a caption if one is needed:

~~~
```python chart: Rainfall in mm
plt.bar(["Mon", "Tue"], [4, 11])
```
~~~

- Write `aside` before the colon to stand it beside the text that follows: ```` ```python chart aside: … ````. Without it, it takes the whole width.
- Mermaid needs only ```` ```mermaid ````.
- The app picks colours, fonts and sizes. Leave them out of the code.
- Don't describe how it looks or mention the code. Say what it means.
- One picture for one point. If a sentence says it as well, write the sentence.

## The elements

<!-- cards -->

`table` cells: `**5**` marks what it's about, `~~5~~` is done with. A `table` without a heading row draws boxes, for an array or a grid. For ordinary tables write ordinary Markdown.

## Finished blocks

Some come finished, checked, with inputs the reader can change. Ask for one by its name and set what the question gives:

~~~
```live projectile-range: How far it goes
v=40
angle=30
```
~~~

These are there:

<!-- library -->

If one of them shows what you need, use it. Don't draw it yourself.

## Something with inputs of your own

When the reader should be able to change something, write a whole block in a `live` fence. It has sections: `inputs`, `work` (Python that follows from them), then parts named after elements, where `{{ }}` stands for a value:

~~~
```live: What a cup costs
## inputs
cups = slider(1, 6, value=2, label="Cups a day")
price = slider(1, 8, step=0.5, value=4, label="Price")
## work
year = cups * price * 365
## dial
value: {{ year }}
of: 17520
label: a year
```
~~~

Inputs are `switch(0)`, `slider(least, most, value=, step=, unit=)`, `choice("a", "b")`, `numbers(5, 3, 8)`, `words("level")` and `steps("count")`, which plays by itself. Work out every number from the inputs. Check in your head that nothing breaks at either end of a slider.

## The words around them

- Start with the answer. No opening that announces what's coming, no closing that repeats it.
- Use plain words: is, has, shows, helps. Give the number, the name and the date where you have them.
- Say what something is, not what it isn't first.
- Let sentences differ in length. Stop when it has been said.
- Never make up a number. If it comes from memory, say so.

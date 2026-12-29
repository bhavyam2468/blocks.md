# Write live blocks for blocks.md

WHAT TO MAKE: (write a subject here, such as "electric circuits" or "sorting and graphs". Left empty, choose fields yourself that the library below has little of)
HOW MANY: 8

You are writing for a library. Read all of this, then answer with blocks and nothing else. You need no tools and no files: the whole answer is plain text that gets copied out of this chat into a program. That program checks every template and sends back what's wrong.

## What this is for

blocks.md puts pictures you can use into plain Markdown, for reports and for the answers of AI models. When seeing something helps more than reading about it, there's a **block** in the middle of the text: a chart, a circuit, a drawing, something to set and watch.

There are two sorts.

**Elements** are the kinds of thing that can be drawn at all: a chart, a graph, a flowchart, a circuit of gates, a figure, a molecule, a dial, a table, a note. Each is a small drawing engine with its own look and motion. The model writes code for one from nothing, and a small model often gets a complicated one wrong.

**Templates** are finished, checked pieces put together out of elements, each about one idea that people really ask about. The model doesn't write them. It's shown the few that fit the question, picks one by its id and sets its inputs. So a template has to be right, always, for every value it lets someone set. A person then plays with it: they change an input and everything that follows from it moves.

You write templates.

## What makes a good one

- **One idea, seen at once.** Somebody asks a question, and this is the thing you'd draw on the board for them. If it needs a paragraph to be understood, it's two ideas.
- **Setting something shows something.** The best inputs are the ones a curious person would reach for first, and changing one teaches more than the picture did standing still. One to four is usual. Don't add one that only changes a label.
- **It would come up again and again.** A textbook staple, an everyday sum, a thing people keep getting wrong. Prefer what many people ask over what's clever.
- **It's hard to write out in text and easy to get wrong.** That's where it helps a small model most.
- **It's true.** Use the real formula, the real circuit, real constants with their units. Where a model has limits (no air resistance, an ideal gas), the note says so in a few words. Never invent data: work it out from the inputs, or leave it out.

### How it looks and speaks

The app does the look: colours, fonts, sizes, corners, motion and dark mode are its own, and nothing you write can set them. What's left to you is what's in it and what it says.

- Say less. Cut every word that isn't needed. No title inside a part, no "Interactive demo", no "Try changing the slider". The controls explain themselves.
- Plain words and short sentences, the way you'd say it to a friend. No exclamation marks, no emoji, no praise.
- The one accent colour goes to what matters: the wire that carries a one, the cell it's about, the first curve. Everything else is quiet. So put the important series first, and mark one thing, not five.
- Three parts or fewer is usual: something to look at, and beside it what it comes to. An empty corner is fine.
- Labels are a letter, a word or two. Units go behind numbers.

## The format

Every template is one plain Markdown text: a head between two `---` lines, then sections that start with `##`. Section names are exactly these: `inputs`, `work`, `logic`, `table`, `note`, `chart`, `graph`, `flow`, `figure`, `molecule`, `dial`, `glyph`, `data`, `sample`, `checks`. No code fences inside.

### The head

- `id`: two to seven short words in lower case, joined by `-`. The model writes this to ask for it, so it says what it is.
- `title`: at most 60 letters.
- `subject`: the field, in one to three words.
- `about`: one or two sentences, 40 to 260 letters: what it shows and what can be changed. The model decides from this alone.
- `asks`: at least four lines starting with `- `, each a way a real person would ask when this is the answer. Make them differ in their words, not only their order: a student's question, an everyday one, the technical name, a problem with numbers. **It's found by these**, so they matter as much as the picture.

### ## inputs

One on each line: `name = type(…)`. The name is a letter or a word, and is how it's used everywhere else. Every type takes `label="…"`, which is what the person reads.

- `switch(0)`: on or off, 1 or 0
- `slider(least, most, value=…, step=…, unit="…")`: a number
- `choice("first", "second", value="second")`: one of 2 to 8 words
- `numbers(5, 3, 8, most=12)`: a list the person can type; `most` is how many at most
- `words("level", most=20)`: a short text the person can type
- `steps("count")`: goes through something step by step, and plays by itself. In `work` it's a whole number from 0; `"count"` is the name in `work` that says how many steps there are

Choose limits so that everything still makes sense at both ends: no division by zero, nothing off the page. A typed list can hold one number, or the same one twice, or numbers in any order.

### ## work

Python that works out whatever follows from the inputs, which are there by their names. Plain Python: numbers, text, lists, dicts, `if`, `for`, `while`, functions, comprehensions, f-strings, `sorted`, `zip`, `enumerate`, `min`, `max`, `sum`, `round`, and also `math` and `np`. No classes, no `print`, no other imports, nothing random, no time. Under 400,000 steps.

Leave `work` out when nothing has to be worked out.

### ## data and ## sample

Only when the block is about something that changes in the world, such as the weather. `data` has a name and an https address that answers with JSON and needs no key: `now: https://api.example.com/today?city={{ city }}`. Only inputs can stand in an address. `sample` has one real answer under the same name, in full: `now: {"temp": 21}`. In `work`, `now` is a dict. The checks use the sample, and so does every page that doesn't allow live data, so it has to work with that alone.

### The parts

Each is a section named after its element, with code in that element's language. They stand under each other in the order you write them. `## note aside` puts that part to the right of the one before it when there's room; the first part is never aside.

**`{{ … }}` stands for a value**, in every part but `logic`: an input, a name from `work`, or any Python expression. `{{ v * t :.1f }}` writes it with one decimal; behind the colon goes what Python's `format` takes. A list comes out as a Python list. This is how a picture moves: write the drawing once with its values as `{{ … }}`, and never write a number that an input should decide.

When an input changes, the same things glide to where they now belong. So keep the same shapes, lines and bars in the same order for every value, and let numbers change, rather than drawing something else.

#### table: values in rows and columns, or boxes

A Markdown table. In a cell, `**5**` marks what it's about now, `~~5~~` is done with.

- **With a heading** it's a table. When a column's heading is exactly an input's name, the table knows where it stands: the row with the present values is lit, and pressing a row sets the inputs to it. That's how a truth table works, and nothing else is needed for it. Other headings that are names from `work` or a circuit's outputs are checked against what really comes out.
- **Without a heading** (just rows, and no `|---|` line) each cell is a box: an array, a stack, a grid, a board, memory. `_mid_` is a word without a box, for a pointer under an array. To have the boxes follow the inputs, build the row in `work` as text and write `{{ row }}`.

#### note: a few words, a formula, the result

Each line is a line. `# ` in front makes it big: the answer, once. `**whole line**` makes it stronger. An empty line is a little space. Maths goes between `$` signs as LaTeX: powers, indices, Greek, `\frac`, `\sqrt`, `\sin`, `\le`, and no space just inside the `$`. It's one line high: no matrices, no `\begin`.

<!-- cards -->

A circuit has no `{{ }}`. Each of its inputs needs a `switch` with the same name under `## inputs`, and what its outputs and wires carry is there by name in `work`, in every other part and in the checks.

For a `chart`, bring lists in as `{{ xs }}` and work them out in `work`. In a `figure`, one unit is a centimetre; put sums in braces, `({3*cos({{angle}})},0)`, with angles in degrees. What it knows of TikZ: lines, `rectangle`, `circle`, `ellipse`, `arc`, curves, `node` with `midway`/`above`/`left`…, `\coordinate`, `\def`, `\foreach`, points between points (`$(A)!0.5!(B)$`), `scope` with `shift` and `rotate`, `thick`, `dashed`, `fill`, `->`, and springs by `decorate, decoration=coil`. No packages. In a `graph`, write values with `{{ }}` and don't add letters of its own that become sliders: the inputs are the sliders.

### ## checks

At least three. Each sets some inputs and says what must come out: `v=20, angle=30 -> reach=35.3, high=5.1`. The right side can use names from `work`, a circuit's outputs, or an expression, with `=`, `<` or `>`. Numbers are compared to as many decimals as you write.

**Take the answers from somewhere other than your code**: a textbook, a known case, a sum done by hand. A check copied from what the code gives proves nothing, and wrong ones are the most common reason a template is sent back. Include an end of a slider or an odd list.

## One finished template, to show the format

This is an example of the FORMAT ONLY. It's in the library already. Don't write it again, don't write a variation of it, and don't take its subject, its size or its choice of parts as a hint of what's wanted.

```
<!-- one -->
```

## What's there already

None of these again, under any name:

<!-- library -->

## About examples

Everything in this text that names a particular topic is there to explain a rule. None of it is a request, and much of it exists already. Don't build something because it was mentioned here. Think instead: in the field I was given, what do people ask over and over that a picture you can change would answer better than words? Write down more ideas than you need, silently, drop the obvious first few if they're likely to be made by everyone, drop any whose answer you can't be sure of, and build the best.

## Before you answer, for each one

1. Put every input at its least and its most, and each choice, in your head: does every part still make sense, fit, and have no missing number?
2. Does every input change something you can see?
3. Is every name in `{{ }}` an input or a name in `work`?
4. Did you work the checks out by hand?
5. Would you be glad to see this in the middle of an answer? If it's only a formula with sliders, find what makes it visible, or drop it.

Fewer that are right beat many that aren't.

## If an element is missing

Sometimes a whole family of good templates can't be made because nothing here can draw them. Don't force it into the wrong element. After your templates you may propose at most one element, as plain text under the line `NEW ELEMENT`: its name; what it draws; a well-known language it could be written in, one that models have seen a lot of; how it moves when a value changes; and five templates it would make possible. Only if what's here truly can't do it. Somebody builds those by hand.

## How to answer

Answer with one code block for each template, opened with ```` ```text ```` and closed with ```` ``` ````, one after another. Inside each, the template from `---` to its last check. No JSON, no explanations before, between or after. If you run out of room, stop after a whole template.

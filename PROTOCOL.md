# The protocol, version 0.1

This is for people who want to write their own reader. It's short because Markdown already did most of the work.

## 1. A picture is a code fence

~~~
```<language> <element> [aside]: <caption>
code
```
~~~

- `<language>` is what a code fence always had. A reader that knows nothing of this shows the code, coloured.
- `<element>` is one word in lower case: `chart`, `graph`, `flow`, `figure`, `logic`, `molecule`, `table`, `note`, `dial`, `glyph`, or one that was registered.
- `aside` asks for a place beside the text that follows. A reader may ignore it.
- The caption goes to the end of the line and may be left out with its colon.
- `mermaid`, `desmos`, `tikz` and `smiles` alone are enough, since they can only be one thing. `python` alone stays code.

| Element | Language |
|---|---|
| chart | Python with matplotlib calls |
| graph | lines as typed into Desmos |
| flow | Mermaid flowcharts |
| figure | TikZ statements |
| logic | structural Verilog |
| molecule | common names, or `name: SMILES` |
| table, note, dial, glyph | a few lines of text, described in [prompts/full.md](prompts/full.md) |

A reader takes as much of each language as it can draw and says what it couldn't. It runs none of it as a program of its own: no `eval`, no import, no network.

## 2. A block with inputs is a `live` fence

By its name, with the values it's set to:

~~~
```live projectile-range: How far it goes
v=40
angle=30
```
~~~

Or whole, right there. [prompts/blocks.md](prompts/blocks.md) describes every section: `inputs`, `data`, `sample`, `work`, the parts, `checks`.

A name that isn't in the reader's library is said to be missing. A value that doesn't fit is left as it was.

## 3. What a reader promises

1. **Nothing half-made looks finished.** While text is still coming in, a drawing may show what's there so far. A live block waits until it's whole.
2. **What breaks says so** in the place where it stands, and shows its code. The rest of the document isn't touched.
3. **Same text, same picture.** Nothing random, no clock. Live data is the one exception.
4. **Live data is off until the host allows it.** Then only over https, without cookies. The sample stands in until the answer is there, and if none comes.
5. **Colours belong to the reader.** What the code says about colours, fonts and sizes is skipped.
6. **It works without a mouse.** Every input can be reached and changed from the keyboard, and every drawing has a sentence for people who can't see it.

## 4. What an element is

An object with `name`, `about`, `lang`, `card`, `read` and `shapes`. `read` turns code into a model and says what's wrong with it. `shapes` turns the model into a list of plain shapes with ids. The renderer moves a shape to its new place when the same id comes back somewhere else. [CONTRIBUTING.md](CONTRIBUTING.md) builds one from start to end.

## 5. Versions

Until 1.0 this may still change. A document never has to say which version it's written for. When something has to go, readers keep understanding the old way for at least a year.

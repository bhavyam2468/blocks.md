<div align="center">

<h1>BlocksUI</h1>

**Blocks for Markdown. Write three backticks, get a picture that works.**

<picture><source media="(prefers-color-scheme: dark)" srcset="media/hero-dark.svg"><img alt="Three lines of text ask for a projectile, and its path moves as the angle in the text changes" src="media/hero-light.svg"></picture>

</div>

Every chat app and every Markdown file already has code fences. BlocksUI gives them one more trick: write `python chart` behind the backticks and there's a chart. Write `live projectile-range` and there's a thing you can play with.

The text on the left is all a model has to write. It's Markdown before, and it's still Markdown after.

```bash
curl -LO https://github.com/bhavyam2468/blocksui/raw/main/dist/blocksui.pyz
python3 blocksui.pyz report.md -o report.pdf --dark
```

That's one file and it needs nothing but Python. With Node there's `npx`; it asks for `--allow-git=all` because BlocksUI comes straight from GitHub and isn't on npm yet.

## Press something

GitHub doesn't run scripts in a README. This half adder works anyway.

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="media/play/half-adder-10-dark.svg"><img alt="A half adder with A on and B off: the sum is 1 and the carry 0" src="media/play/half-adder-10-light.svg"></picture>

**[Turn A off](play/half-adder/00.md)** or **[turn B on](play/half-adder/11.md)**

</div>

In a page of your own it answers under your finger, and so does its truth table: press a row and the circuit goes there. The source is [one Markdown file](library/electronics/half-adder-nand.md). The wires were laid by the renderer. Nobody drew them.

## Who are you?

<details>
<summary><b>I've never used a terminal.</b> I just want good-looking reports.</summary>
<br>

You need Python, which Macs and most Linux computers have (on Windows, get it from the Microsoft Store), and Chrome or Edge.

1. Download [blocksui.pyz](https://github.com/bhavyam2468/blocksui/raw/main/dist/blocksui.pyz). It's a single file and there's nothing to install.
2. Ask any AI chat for a report, and paste [this text](prompts/full.md) in front of your question. Save the answer as `report.md` beside the file you downloaded.
3. Open a terminal in that folder. On Windows, type `cmd` in the folder's address bar. On a Mac, right-click the folder and pick "New Terminal at Folder". Then type:

   ```bash
   python3 blocksui.pyz report.md -o report.pdf
   ```

   On Windows it's `python` instead of `python3`.

That's your PDF. Put `--dark` behind it for a dark one. End it in `.html` instead and you get a page whose sliders move, in one file you can send to anybody.

</details>

<details>
<summary><b>I use an AI that has skills,</b> such as Claude.</summary>
<br>

Copy the folder [skill/blocksui](skill/blocksui) to where your skills are. For Claude Code that's `~/.claude/skills/`. Then ask for a report.

The skill brings the renderer along, so nothing else is needed. It also teaches the model [how to write](skill/blocksui/references/writing.md) so that it doesn't sound like one, and [which picture to pick](skill/blocksui/references/design.md) for which point.

Apps that speak MCP take this instead:

```json
{ "mcpServers": { "blocksui": { "command": "npx", "args": ["-y", "--allow-git=all", "github:bhavyam2468/blocksui", "mcp"] } } }
```

</details>

<details>
<summary><b>I have a chat app.</b></summary>
<br>

One script and one line for each piece of the answer:

```html
<script src="https://cdn.jsdelivr.net/gh/bhavyam2468/blocksui/dist/blocksui.js"></script>
<script>
  const doc = blocksui.render(element, "", { library: "https://cdn.jsdelivr.net/gh/bhavyam2468/blocksui/dist/library.json" });
  // every time more has come in:
  doc.update(answerSoFar, { live: true });
</script>
```

Charts build up while the model is still typing them. It's a web component too, `<blocks-ui>`, and there's a [React wrapper](integrations/react.jsx). [examples/chat.html](examples/chat.html) is a whole chat in one short file that talks to Ollama or any server like it.

Tell the model what it can do with [prompts/small.md](prompts/small.md) if it's one that runs on a laptop, or [prompts/full.md](prompts/full.md) if it has room. With `offered(question, library)` from `blocksui/find` you add only the finished blocks that fit the question.

</details>

<details>
<summary><b>I write Python.</b></summary>
<br>

```bash
pip install "git+https://github.com/bhavyam2468/blocksui#subdirectory=python"
```

```python
import blocksui

blocksui.save(markdown, "report.pdf", look="dark", theme="harbour")
```

It has no dependencies. The PDF is printed by the Chrome, Edge, Brave or Chromium you already have.

</details>

<details>
<summary><b>I want to add something.</b></summary>
<br>

A block needs no code: any AI can write one from [this prompt](prompts/blocks.md), and a checker tells it what to fix. A theme is five lines. An element is one file with two functions. [CONTRIBUTING.md](CONTRIBUTING.md) goes through all of them.

</details>

## What it draws

The code is in languages that models have seen a million times. There's no schema to learn, and none to explain in the prompt.

<table>
<tr>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-chart-dark.svg"><img alt="Bars showing orders from Monday to Saturday" src="media/element-chart-light.svg"></picture><br><b>chart</b><br><sub>from matplotlib</sub></td>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-graph-dark.svg"><img alt="A wave that dies down under its envelope" src="media/element-graph-light.svg"></picture><br><b>graph</b><br><sub>from Desmos</sub></td>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-flow-dark.svg"><img alt="A flowchart about whether the tests pass" src="media/element-flow-light.svg"></picture><br><b>flow</b><br><sub>from Mermaid</sub></td>
</tr>
<tr>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-figure-dark.svg"><img alt="A circle with its radius and sine" src="media/element-figure-light.svg"></picture><br><b>figure</b><br><sub>from TikZ</sub></td>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-logic-dark.svg"><img alt="Three gates between inputs and an output" src="media/element-logic-light.svg"></picture><br><b>logic</b><br><sub>from Verilog</sub></td>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-molecule-dark.svg"><img alt="The structure of caffeine" src="media/element-molecule-light.svg"></picture><br><b>molecule</b><br><sub>from its name</sub></td>
</tr>
<tr>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-table-dark.svg"><img alt="Five boxes, the first one marked" src="media/element-table-light.svg"></picture><br><b>table</b><br><sub>from a Markdown table</sub></td>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-dial-dark.svg"><img alt="A ring filled to 73 percent" src="media/element-dial-light.svg"></picture><br><b>dial</b><br><sub>from four lines of text</sub></td>
<td align="center" width="33%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/element-glyph-dark.svg"><img alt="Sun, cloud, rain and storm" src="media/element-glyph-light.svg"></picture><br><b>glyph</b><br><sub>from one word</sub></td>
</tr>
</table>

None of those libraries is in here. Each element reads the part of the language that matters for a picture and draws it in one common hand, so a circuit and a chart on the same page look like they belong together. The whole thing is one script of 134 KB, zipped.

## Some do something

A **live block** has inputs. A bit of Python works out what follows, and every part redraws itself.

<table>
<tr>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/search-dark.svg"><img alt="Binary search going through a list step by step" src="media/search-light.svg"></picture></td>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="media/weather-dark.svg"><img alt="The weather in Delhi with the next five days" src="media/weather-light.svg"></picture></td>
</tr>
<tr>
<td align="center"><sub><a href="library/computing/binary-search-steps.md">Binary search</a>, step by step, with your own list</sub></td>
<td align="center"><sub><a href="library/weather/city-weather-card.md">Weather</a> from a free API, live if you allow it</sub></td>
</tr>
</table>

Here is a complete one:

````markdown
```live: How many share a birthday?
## inputs
n = slider(2, 60, value=23, label="People")
## work
same = 1
for i in range(n):
    same *= (365 - i) / 365
## dial
value: {{ 100 * (1 - same) }}
label: chance
unit: %
```
````

The Python runs in a small interpreter of our own. It can't open a file, reach the network or run forever.

## Reports, on white and on black


![Two pages of a report about a bakery, once light and once dark](media/report.png)

That's [this file](examples/report.md), and one command:

```bash
npx --allow-git=all github:bhavyam2468/blocksui examples/report.md -o report.pdf --both
```

## Five lines to make it yours

![The same chart in five themes, light and dark](media/themes.svg)

```css
:root {
  --blocks-ink: light-dark(#12222e, #dfeaf0);
  --blocks-paper: light-dark(#f7fafb, #0b151c);
  --blocks-accent: light-dark(#0b6e99, #4fb8e0);
  --blocks-font: "Google Sans", system-ui, sans-serif;
  --blocks-radius: 8px;
}
```

Everything else is worked out from these in [theme/globals.css](theme/globals.css). Your app's own colours fit in there as they are.

## It checks its own work

A wrong diagram is worse than none, and models draw wrong ones with great confidence. So every block in the library brings a few answers that were worked out somewhere else, and the checker holds it to them:

```
$ npx --allow-git=all github:bhavyam2468/blocksui lint answer.md
not right  my-half-adder
    Line 27: In the table, A=1, B=1 says Sum is 1, but it comes out as 0.
    Line 41: With A=1, B=1, Sum is 0, not 1. Either the check or the sums are wrong.
```

That one had a wrong row and a wrong check, on purpose. The checker also moves every slider to both ends, at three widths, and says when two labels stand on each other. What it says is written for the model, so you can paste it back.

There's a second checker, for words. `npx --allow-git=all github:bhavyam2468/blocksui prose report.md` finds the habits that make a text sound generated. This README has to pass it, or the tests fail.

## Next to the others

These are good projects with other goals. I read their documentation in December 2026; tell me if something here has changed.

| | BlocksUI | [OpenUI](https://github.com/thesysdev/openui) | [C1](https://docs.thesys.dev/) | [json-render](https://github.com/vercel-labs/json-render) |
|---|---|---|---|---|
| What the model writes | Markdown and languages it knows | OpenUI Lang | what the C1 API gives back | JSON, checked against your catalog |
| Set up before the first picture | a script tag or one command | a component library and a renderer | an account and a React SDK | a catalog and a registry |
| Opened in any other editor | a readable document | its own language | not meant for that | JSON |
| Works without a server or account | yes | yes | no, it's a hosted API | yes |
| Simulations with inputs | in the document itself | with components you build | with its components | with components you build |
| Checks if the content is true | yes, against known answers | checks the form | not looked into | checks the form |
| PDF | built in, light and dark | not found | not looked into | through its react-pdf renderer |
| Buttons, forms and whole screens | no | **yes** | **yes** | **yes** |
| Your own design system's components | no | **yes** | **yes** | **yes** |
| Native iOS and Android | not yet | **yes** | not looked into | **yes**, with React Native |

So if the model should build your app's interface, take one of those. If it should explain something, or write a report that people keep, this is made for that. A fence is also just text: in ten years it will still open.

## Where else it could live

An e-paper frame with tomorrow's weather. A widget on a phone. A Discord bot that answers with pictures, a worksheet with sliders, a PDF that lands in your inbox on Mondays. [IDEAS.md](IDEAS.md) has a list, sorted by what runs today and what's waiting for somebody.

This one runs today:

```bash
npx --allow-git=all github:bhavyam2468/blocksui svg city-weather-card city=Tokyo --live -o weather.svg
```

## Open places

The library has {{ blocks }} blocks. It should have a thousand. Good ones to begin with are the things you've explained more than twice.

- [Add a block](CONTRIBUTING.md#1-a-block-written-by-you-or-by-a-model), no code needed
- [Add a theme](CONTRIBUTING.md#2-a-theme), five lines
- [Add an element](CONTRIBUTING.md#3-an-element), one file
- [Write a reader](PROTOCOL.md) for a place we haven't thought of

## What it can't do yet

It's version 0.1. Formulas inside drawings are one line high (in the text around them, bring KaTeX and it's used). Mermaid means flowcharts, for now. matplotlib means the charts people make most, and not every option they have. An exact name is needed for a molecule, or its SMILES. When something isn't understood, the fence says so and shows its code.

## License

MIT, for the code and the library. The fonts are under the SIL Open Font License.

<div align="center"><br>

<picture><source media="(prefers-color-scheme: dark)" srcset="media/birthdays-dark.svg"><img alt="The chance of a shared birthday rising with the size of the group" src="media/birthdays-light.svg"></picture>

<sub>23 people are enough. <a href="library/probability/birthday-problem.md">See why.</a></sub>

</div>

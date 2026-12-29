---
name: blocksui
description: Makes good-looking reports, explainers and answers with charts, circuits, diagrams, molecules and simulations the reader can change, as a web page or a light or dark PDF. Use it when somebody asks for a report, a write-up, a PDF, a chart, a diagram, an interactive explanation, or wants something shown rather than described.
license: MIT
---

# Reports and pictures with BlocksUI

You write one Markdown file. Pictures are code fences in languages you know: matplotlib, Mermaid, TikZ, Desmos, Verilog. One command turns the file into a page or a PDF.

## Do this

1. **Find out what's being asked.** Who reads it, and what do they do afterwards? If that's unclear and changes the result, ask one question.
2. **Get the facts first.** Read the files, look up the numbers, keep the links. A number without a source is left out or marked as an estimate.
3. **Read [references/format.md](references/format.md)** before you write a fence. It has every element and the finished blocks.
4. **Write the file.** The rules for words are in [references/writing.md](references/writing.md), those for looks in [references/design.md](references/design.md). Read both for anything longer than a page.
5. **Make it:**

   ```bash
   python scripts/blocksui.pyz report.md -o report.pdf
   ```

   Add `--dark` for a dark one or `--both` for two. `-o report.html` makes a page the reader can use, with everything in one file. `--theme` takes vermilion, harbour, fern, broadsheet, phosphor or a CSS file. With Node, `npx --allow-git=all github:bhavyam2468/blocksui` does the same.
6. **Look at it.** Open the result, or make a picture with `-o look.png`. A block that didn't work says why, right where it stands. Put that right and make it again.
7. **Check the words:** `python scripts/blocksui.pyz report.md --prose`. Go through what it finds. It's a list of habits, so use judgement, and don't twist a good sentence to please it.
8. Hand over the file and say in a sentence or two what's in it.

A PDF needs Chrome, Edge, Brave or Chromium on the computer. Without one, make the page.

## In a chat app

If the app shows BlocksUI by itself, write the fences straight into your answer. No file and no command.

## New blocks

To add a finished block to a library, read [references/new-blocks.md](references/new-blocks.md) and check it with `--lint`.

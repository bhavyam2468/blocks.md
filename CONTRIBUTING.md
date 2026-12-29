# Adding to BlocksUI

There are four doors in. The first needs no code and no setup.

## 1. A block, written by you or by a model

1. Copy [prompts/blocks.md](prompts/blocks.md) into any AI chat. Put your subject on its third line.
2. Save the answer as `answer.md` and check it:

   ```bash
   npx --allow-git=all github:bhavyam2468/blocksui lint answer.md
   ```

   Without Node, `python blocksui.pyz answer.md --lint` does the same.
3. If something isn't right, the reasons are written so that you can paste them straight back to the model.
4. Put each block in `library/<subject>/<id>.md` and open a pull request. No command line at hand? Paste it into a [new issue](../../issues/new?template=block.yml) and somebody will do the rest.

The checker tries every slider at both ends and in the middle, at three widths. It looks for words on top of each other, inputs that change nothing, truth tables that don't match their circuit, and blocks that exist already. What it can't judge is whether the block is worth having. That's what review is for: **would you be glad to find this in the middle of an answer?**

Work out the checks by hand or take them from a textbook. A check copied from the block's own output proves nothing.

## 2. A theme

Five lines of CSS in `theme/themes/<name>.css`. Copy one that's there. Try it in light and dark:

```bash
npx --allow-git=all github:bhavyam2468/blocksui examples/report.md --theme theme/themes/yours.css
```

Text needs a contrast of 4.5 to 1 against the paper, in both.

## 3. An element

An element is a folder with one file that says two things: how to read the code, and which shapes it makes. [elements/dial/kind.mjs](elements/dial/kind.mjs) is a complete one in about 60 lines.

```js
import { register } from "blocksui/browser";

register({
  name: "dots",
  about: "a number as that many dots",
  lang: "text",
  card: "You write one whole number, up to 100.",

  // The reader is also the checker. Give back what you understood, and say what's wrong so that a model can fix it.
  read(code, { done }) {
    const n = parseInt(code, 10), fine = n > 0 && n <= 100;
    return { code, model: { n }, empty: !fine, faults: done && !fine ? [{ line: 0, say: "Write a number from 1 to 100.", hides: true }] : [] };
  },

  // Plain shapes with ids. When n changes, the dots that stay stay, and new ones arrive.
  shapes({ n }, { width }) {
    const across = Math.floor(width / 20);
    return {
      height: Math.ceil(n / across) * 20,
      says: `${n} dots`,
      shapes: Array.from({ length: n }, (_, i) => ({ type: "dot", id: `d${i}`, x: 10 + (i % across) * 20, y: 10 + Math.floor(i / across) * 20, r: 6, fill: "hot", after: i * 12 })),
    };
  },
});
```

After that, ```` ```text dots ```` works everywhere, and so does `## dots` as a part of a live block. Shapes are `line`, `path`, `rect`, `dot` and `text`; their fields are listed at the top of [elements/kit/draw.mjs](elements/kit/draw.mjs). Colours are never named, only how strong the ink is: `"ink"`, `"soft"`, `"faint"`, a number from 0 to 1, or `"hot"` for the accent.

A few rules keep them all one family:

- `read` is called while the code is still being typed. It has to be quick and may never throw.
- No `eval`, no network, no clock.
- Pick a language models already know. If you have to invent one, keep it to a few `key: value` lines.
- It has to look right from 260 to 900 pixels wide.

## 4. The code itself

```bash
git clone https://github.com/bhavyam2468/blocksui
cd blocksui
npm install
npm test
```

`npm run build` writes `dist/`. `npm run media` draws the README's pictures again (it wants `pyftsubset` from Python's fonttools for their letters, and does without if it isn't there). There's no framework and one development dependency, esbuild.

`README.md` is written from `README.src.md`, and the prompts from the `.src.md` files beside them, so that they always name what's really there. Change the sources.

Files say at their top what they do and how they're called. Keep that when you add one.

## Things that need somebody

- Swift and Kotlin views, so that a phone can draw a block without a web view
- A Mermaid sequence diagram, a timeline and a map as elements
- KaTeX inside drawings; at the moment a formula there is one line high
- Names of molecules beyond the common ones
- Blocks for history, music and languages, where there are none yet
- A VS Code preview and an Obsidian plugin

Pick one, or bring your own. If it's bigger than an afternoon, open an issue first, so that nobody does it twice.

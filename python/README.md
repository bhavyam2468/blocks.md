# blocks.md for Python

Markdown with charts, circuits and simulations in it, as a page or a PDF. There's nothing else to install.

```python
import blocksmd

blocksmd.save(markdown, "report.pdf", look="dark")
```

Or from a terminal: `python -m blocksmd report.md -o report.pdf`. The PDF is printed by whichever of Chrome, Edge, Brave or Chromium you have. An HTML file needs none of them.

`blocksmd.prompt()` is what to tell a model so that it writes these by itself.

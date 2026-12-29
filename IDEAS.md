# Things to make with it

Everything here is a start, not a product. "Runs today" means the command or the code below works with what's in this repo. "Yours to build" means somebody would have to.

## Runs today

**The weather on your desk.** One line in a timer, and a picture that's always fresh. Use it as a wallpaper corner, on an old tablet or on an e-paper frame.

```bash
npx --allow-git=all github:bhavyam2468/blocksui svg city-weather-card city=Tokyo --live -o weather.svg
```

**A report that writes itself on Monday.** Any script that can print Markdown can print a PDF.

```python
import blocksui

rows = [("Mon", 12), ("Tue", 19), ("Wed", 9)]
blocksui.save(f"""
# Last week

```python chart: Orders
plt.bar({[d for d, _ in rows]}, {[n for _, n in rows]})
```

Best day: {max(rows, key=lambda r: r[1])[0]}.
""", "week.pdf")
```

**A README that shows its own numbers.** Draw an SVG in a GitHub Action and commit it. Every picture in ours is made like that ([scripts/media.mjs](scripts/media.mjs)).

**Homework with sliders.** Write the sheet in Markdown, hand out one HTML file. It works offline and on a phone.

**Slides for one point.** `blocksui point.md --dark -o point.png` and it's a picture for any deck.

**A currency card, a pollen card, an "is it a good night for stars" card.** Copy [city-weather-card](library/weather/city-weather-card.md), change the address under `## data`, put one real answer under `## sample`.

## Yours to build

**A widget on a phone.** On iOS, Scriptable can load an SVG through a web view and show it as an image. On Android, a small app can fetch the same SVG and set it in a RemoteViews widget. Draw it on a server or a Raspberry Pi with `blocksui svg`, or go further and write a native renderer: an element only gives back lines, paths, rectangles, dots and text, so there are five things to draw.

**A bot that answers with pictures.** Discord, Slack and Telegram take PNGs. `blocksui answer.md -o answer.png` is the whole middle part.

**A physics lab for one classroom.** Twenty live blocks, a shared page, and the values everyone chose saved through `onset`.

**A notebook.** The blocks already know which value follows from which. Let one block's result be another one's input.

**A teacher that sets the slider.** `doc` reports what the reader changed. Send that to the model and it can say "now try 60 degrees".

**A sound element.** Same `read`, but `shapes` with a play button and a few oscillators.

Made something? Open a pull request that adds a line and a link here.

"""Markdown with live blocks in it, as a page or a PDF. Nothing to install besides this.

    import blocksmd
    blocksmd.html(markdown)                       the page, as text
    blocksmd.save(markdown, "report.pdf")         or report.html; look="dark", theme="fern"
    blocksmd.lint(text)                           what's wrong with the blocks somebody wrote
    blocksmd.prompt()                             what to tell a model so that it can write them
    blocksmd.library()                            the finished blocks, {id: text}

A page needs nothing else. A PDF is printed by whichever of Chrome, Edge, Brave or Chromium is on the computer.
"""

from __future__ import annotations

import html as _html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from importlib import resources
from pathlib import Path

__version__ = "0.1.0"
__all__ = ["html", "save", "lint", "prose", "prompt", "library", "themes"]


def _asset(name: str) -> str:
    return resources.files(__package__).joinpath("assets", *name.split("/")).read_text(encoding="utf-8")


def library() -> dict[str, str]:
    return json.loads(_asset("library.json"))


def themes() -> list[str]:
    return sorted(f.name[:-4] for f in resources.files(__package__).joinpath("assets", "themes").iterdir())


def prompt(size: str = "full") -> str:
    """"full" for a model with room, "small" for one that runs on a laptop, "blocks" to have it write new ones."""
    return _asset(f"prompts/{size}.md")


def _css(theme: str | None) -> str:
    if not theme:
        return _asset("globals.css")
    if theme in themes():
        return _asset("globals.css") + "\n" + _asset(f"themes/{theme}.css")
    if Path(theme).is_file():
        return _asset("globals.css") + "\n" + Path(theme).read_text(encoding="utf-8")
    raise ValueError(f'There is no theme "{theme}". There are: {", ".join(themes())}. A CSS file of your own works too.')


def html(markdown: str, *, look: str = "auto", theme: str | None = None, live: bool | list[str] = False, still: bool = False, paper: str = "A4", blocks: dict[str, str] | None = None, _print: bool = False) -> str:
    """One page with everything in it. live: whether blocks may fetch data, or the hosts they may ask."""
    sheet = next((p for p in ("A4", "Letter", "A5") if p.lower() == paper.lower()), None)
    if not sheet:
        raise ValueError("Paper is A4, Letter or A5.")
    shelf = {**library(), **(blocks or {})}
    asked = re.findall(r"^ {0,3}(?:`{3,}|~{3,})\s*live\s+([a-z0-9-]+)", markdown, re.M)
    title = re.search(r"^\s*#\s+(.+)$", re.sub(r"^(```|~~~).*?^\1", "", markdown, flags=re.M | re.S), re.M)
    source = {"markdown": markdown, "library": {i: shelf[i] for i in asked if i in shelf}, "data": live, "still": still, "theme": look}
    fill = {
        "theme": look, "paper": sheet, "sheet": f' data-paper="{sheet}"' if _print else "", "title": _html.escape(title[1] if title else "Report"), "fonts": _asset("fonts.css"), "globals": _css(theme),
        "script": re.sub(r"</(script)", r"<\\/\1", _asset("blocks-md.js"), flags=re.I).replace("<!--", "<\\!--"),
        "source": json.dumps(source).replace("<", "\\u003c"),
    }
    return re.sub(r"\{\{(\w+)\}\}", lambda m: fill.get(m[1], m[0]), _asset("page.html"))


def _browser() -> str:
    own = os.environ.get("BLOCKSMD_BROWSER")
    if own:
        return own
    if sys.platform == "darwin":
        places = [f"/Applications/{n}.app/Contents/MacOS/{n}" for n in ("Google Chrome", "Chromium", "Microsoft Edge", "Brave Browser")]
    elif sys.platform == "win32":
        places = [os.path.join(os.environ.get(v, ""), p) for v in ("ProgramFiles", "ProgramFiles(x86)", "LocalAppData") for p in (r"Google\Chrome\Application\chrome.exe", r"Microsoft\Edge\Application\msedge.exe", r"BraveSoftware\Brave-Browser\Application\brave.exe")]
    else:
        places = ["google-chrome-stable", "google-chrome", "chromium", "chromium-browser", "microsoft-edge", "brave-browser", "brave"]
    for p in places:
        found = p if os.path.isabs(p) and os.path.exists(p) else shutil.which(p)
        if found:
            return found
    raise RuntimeError("A PDF is printed by a browser, and none was found. Install Chrome, Edge or Chromium, or say where it is in BLOCKSMD_BROWSER. A page needs none: save it as .html.")


def _headless(page: str, *args: str) -> str:
    with tempfile.TemporaryDirectory(prefix="blocks-md-", ignore_cleanup_errors=True) as folder:
        file = Path(folder, "page.html")
        file.write_text(page, encoding="utf-8")
        done = subprocess.run([_browser(), "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", f"--user-data-dir={folder}/profile", "--virtual-time-budget=12000", *args, file.as_uri()], capture_output=True, text=True, encoding="utf-8", timeout=60)
        if done.returncode:
            raise RuntimeError(f"The browser stopped: {(done.stderr.strip().splitlines() or ['it did not say why'])[-1]}")
        return done.stdout


def save(markdown: str, file: str | os.PathLike, **options) -> Path:
    """Writes report.html, report.pdf or report.png, whichever the name ends in. Takes what html() takes."""
    to = Path(file).resolve()
    if to.suffix.lower() in (".html", ".htm"):
        to.write_text(html(markdown, **options), encoding="utf-8")
        return to
    if to.suffix.lower() == ".pdf":
        options["look"] = "dark" if options.get("look") == "dark" else "light"
        _headless(html(markdown, still=True, _print=True, **options), "--no-pdf-header-footer", f"--print-to-pdf={to}")
    elif to.suffix.lower() == ".png":
        _headless(html(markdown, still=True, **options), "--window-size=800,1000", "--force-device-scale-factor=2", f"--screenshot={to}")
    else:
        raise ValueError(f"It can become .html, .pdf or .png, not {to.suffix or to.name!r}.")
    return to


def _asked(call: str, text: str):
    page = f'<!doctype html><meta charset="utf-8"><body><pre id="said"></pre><script>{re.sub(r"</(script)", r"<\\/\1", _asset("blocks-md.js"), flags=re.I).replace("<!--", "<\\!--")}</script><script>const text = {json.dumps(text).replace("<", "\\u003c")}; document.getElementById("said").textContent = "SAID" + JSON.stringify({call}) + "DIAS";</script>'
    said = re.search(r"SAID(.*?)DIAS</pre>", _headless(page, "--dump-dom"), re.S)
    if not said:
        raise RuntimeError("The browser gave no answer.")
    return json.loads(_html.unescape(said[1]))


def lint(text: str) -> list[dict]:
    """Every template in the text, whatever is said around them: [{"id", "title", "wrong": [...]}]"""
    return _asked("blocksmd.split(text).map((t) => { const { id, title, wrong } = blocksmd.lint(t); return { id, title, wrong }; })", text)


def prose(text: str) -> dict:
    """What sounds like a machine wrote it: {"score", "found": [{"line", "what", "say", "text"}]}"""
    return _asked("blocksmd.prose(text)", text)

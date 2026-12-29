"""python -m blocksmd report.md -o report.pdf --dark"""

import argparse
import sys
from pathlib import Path

import blocksmd


def main() -> int:
    it = argparse.ArgumentParser(prog="blocks-md", description="Turns Markdown with live blocks into a page or a PDF.")
    it.add_argument("file", nargs="?", help="the Markdown file, or - to read what is piped in")
    it.add_argument("-o", "--out", help="report.html, report.pdf or report.png")
    it.add_argument("--dark", action="store_true")
    it.add_argument("--light", action="store_true")
    it.add_argument("--both", action="store_true", help="two PDFs, a light and a dark one")
    it.add_argument("--theme", help=f"{', '.join(blocksmd.themes())}, or a CSS file")
    it.add_argument("--paper", default="A4")
    it.add_argument("--live", action="store_true", help="blocks may fetch live data")
    it.add_argument("--list", action="store_true", help="the blocks you can ask for by name")
    it.add_argument("--prompt", choices=["full", "small", "blocks"], help="what to tell a model")
    it.add_argument("--lint", action="store_true", help="check the blocks in the file")
    it.add_argument("--prose", action="store_true", help="find what sounds like a machine wrote it")
    a = it.parse_args()
    if a.prompt:
        sys.stdout.reconfigure(encoding="utf-8")
        print(blocksmd.prompt(a.prompt))
        return 0
    if a.list:
        print("\n".join(blocksmd.library()))
        return 0
    if not a.file:
        it.print_help()
        return 0
    try:
        text = sys.stdin.read() if a.file == "-" else Path(a.file).read_text(encoding="utf-8")
        if a.lint:
            all_ = blocksmd.lint(text)
            for t in all_:
                print(f"{'not right' if t['wrong'] else 'fine     '}  {t['id']}", *(f"    {w}" for w in t["wrong"]), sep="\n")
            return int(any(t["wrong"] for t in all_))
        if a.prose:
            said = blocksmd.prose(text)
            print(*(f"{f['line']}  {f['what']}: \"{f['text']}\"  {f['say']}" for f in said["found"]), f"{len(said['found'])} found, {said['score']} for every hundred words.", sep="\n")
            return 0
        out = Path(a.out or ("page.html" if a.file == "-" else Path(a.file).with_suffix(".html")))
        options = {"theme": a.theme, "live": a.live, "paper": a.paper}
        looks = [("light", out.with_name(f"{out.stem}-light{out.suffix}")), ("dark", out.with_name(f"{out.stem}-dark{out.suffix}"))] if a.both else [("dark" if a.dark else "light" if a.light else "auto", out)]
        for look, to in looks:
            print(blocksmd.save(text, to, look=look, **options))
        return 0
    except (OSError, ValueError, RuntimeError) as e:
        print(e, file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

#!/bin/sh
# One file that is the whole Python version: python blocksui.pyz report.md -o report.pdf
set -e
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
cp -r python/blocksui "$tmp/"
rm -rf "$tmp/blocksui/__pycache__"
python3 -m zipapp "$tmp" -m "blocksui.__main__:main" -c -o dist/blocksui.pyz
mkdir -p skill/blocksui/scripts && cp dist/blocksui.pyz skill/blocksui/scripts/
rm -r "$tmp"

#!/bin/sh
# One file that is the whole Python version: python blocks-md.pyz report.md -o report.pdf
set -e
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
cp -r python/blocksmd "$tmp/"
rm -rf "$tmp/blocksmd/__pycache__"
python3 -m zipapp "$tmp" -m "blocksmd.__main__:main" -c -o dist/blocks-md.pyz
mkdir -p skill/blocks-md/scripts && cp dist/blocks-md.pyz skill/blocks-md/scripts/
rm -r "$tmp"

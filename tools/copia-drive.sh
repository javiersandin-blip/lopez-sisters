#!/bin/bash
# Copies the source code (never node_modules or dist) to the project folder in Drive.
set -e
cd "$(dirname "$0")/.."
DEST="${1:?Usage: npm run copia -- <destination folder>}"
mkdir -p "$DEST"
rsync -a --delete --exclude node_modules --exclude dist --exclude .git --exclude .DS_Store --exclude __pycache__ --exclude .claude ./ "$DEST/"
echo "Copied to $DEST"

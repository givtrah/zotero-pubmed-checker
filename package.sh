#!/usr/bin/env bash
# Package the extension into a zip file for store submission.
set -euo pipefail

VERSION=$(node -p "require('./manifest.json').version")
ZIP="dist/zotero-pubmed-checker-${VERSION}.zip"

mkdir -p dist

if [ -f "$ZIP" ]; then
  echo "Removing existing $ZIP"
  rm "$ZIP"
fi

# Include only extension files
FILES=(
  manifest.json
  background.js
  content-script.js
  content-style.css
  popup.js
  popup.html
  popup.css
  icons/icon-16.png
  icons/icon-48.png
  icons/icon-128.png
  icons/icon.png
)

zip "$ZIP" "${FILES[@]}"

echo "Packed to $ZIP ($(du -h "$ZIP" | cut -f1))"

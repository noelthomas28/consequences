#!/bin/sh
# Checks that every script parses and nothing personal is readable, then puts the current state online.
# Usage: sh tools/publish.sh "What changed"     (the message is public, so nothing personal in it)
set -e
cd "$(dirname "$0")/.."
git remote get-url origin >/dev/null 2>&1 || { echo "Not published: this folder isn't connected to GitHub yet."; exit 1; }
for f in js/*.js tools/*.mjs; do node --input-type=module --check < "$f"; done
node tools/check.mjs "${1:-Update the department}"
git add -A
git commit -q -m "${1:-Update the department}" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git push -q
echo "Published: $(git log --oneline -1)"

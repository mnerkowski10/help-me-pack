#!/usr/bin/env bash
# Tests, builds, and puts the result on the gh-pages branch. Runs on your own machine, so it uses no GitHub build minutes.
set -euo pipefail
cd "$(dirname "$0")/.."
timeout 300 npm test
timeout 120 npm run build
export GIT_INDEX_FILE="$(mktemp -u)"
git --work-tree=dist add -A -f .
tree=$(git write-tree); rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
parent=$(git rev-parse -q --verify refs/heads/gh-pages || true)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Site from $(git rev-parse --short HEAD)")
git update-ref refs/heads/gh-pages "$commit"
timeout 200 git push origin main gh-pages

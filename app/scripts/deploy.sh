#!/bin/sh
# Publish build/ to the gh-pages branch, which GitHub Pages serves at the domain in
# static/CNAME. One fresh commit each time: the site is rebuilt whole, so the branch
# keeps no history. Run `npm run build` first (it reads Postgres: see README).
set -eu
cd "$(dirname "$0")/.."
[ -f build/index.html ] || { echo 'No build/: run npm run build first.' >&2; exit 1; }

remote=$(git remote get-url origin)
name=$(git config user.name)
email=$(git config user.email)
source=$(git rev-parse --short HEAD)$(git diff --quiet HEAD -- . || echo '+changes')

cd build
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "Deploy $source"
git push -q -f "$remote" gh-pages
rm -rf .git
echo "Deployed $source to gh-pages."

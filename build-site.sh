#!/bin/sh
set -eu
cd "$(dirname "$0")"
(cd apps/world-feed && npm ci && npm run build)
mkdir -p docs/app
cp -R website/. docs/
python3 package-harness.py
touch docs/.nojekyll
# Keep the two films in docs/ untouched. Replace only the generated app.
test -f apps/world-feed/dist/index.html
rm -rf docs/app/assets
cp -R apps/world-feed/dist/. docs/app/

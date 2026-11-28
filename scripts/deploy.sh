#!/usr/bin/env bash
# 部署：先拉取后台发布过的内容，再构建并推送到 gh-pages
set -euo pipefail
cd "$(dirname "$0")/.."
export GIT_HTTP_VERSION=HTTP/1.1
git pull --rebase origin main
npm run build
touch dist/.nojekyll
cd dist
git init -q -b gh-pages
git add -A
git commit -qm "deploy: $(date '+%Y-%m-%d %H:%M')"
git push -f https://github.com/Windwingslab/windwings-products.git gh-pages
echo "✓ 已部署"

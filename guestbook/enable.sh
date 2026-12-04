#!/bin/sh
set -eu
cd "$(dirname "$0")"
npx wrangler@4 login
npx wrangler@4 deploy
npx wrangler@4 secret put GH_CONTENTS_TOKEN
curl -fsS --retry 5 --retry-all-errors --retry-delay 2 -o /dev/null \
  -H 'Origin: https://ninjaduck7.github.io' \
  https://surrender-station-guestbook.zyf230822.workers.dev/comments
printf '%s\n' '评论读取正常，请刷新网站并发表第一条留言。'

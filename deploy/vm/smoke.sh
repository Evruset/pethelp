#!/usr/bin/env bash
set -euo pipefail
probe() {
  local actual
  actual=$(curl --noproxy '*' --max-time 10 -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$1")
  [[ $actual == "$2" ]] || { echo "$1 returned $actual, expected $2" >&2; exit 1; }
}
probe 13000/v1/health 200
probe 13000/docs 404
probe 13001/forbidden 200
probe 13001/api/dev/local-session 404
probe 18175/ 200
probe 18175/api/catalog 200
echo 'VM smoke checks passed'

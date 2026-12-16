#!/bin/zsh
set -e
cd "${0:A:h}/web"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if curl -fsS http://127.0.0.1:5180/ 2>/dev/null | grep -q '<title>Plop Town'; then
 open http://127.0.0.1:5180/
else
 npm run dev -- --port 5180 --strictPort --open
fi

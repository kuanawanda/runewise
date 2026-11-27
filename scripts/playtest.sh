#!/bin/bash
# Builds the level prototypes and runs scripts/bot.js through them in headless Chrome.
# Needs a Chrome/Chromium headless binary: set CHROME=/path/to/chrome-headless-shell (or chrome).
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build >/dev/null && node scripts/inline.mjs >/dev/null
python3 - <<'PY'
html = open('dist/runewise-levels.html').read()
html = html.replace('<div id="app"></div>', '<div id="app"></div><script>window.__RW_TEST__ = true;</script>', 1)
html = html.replace('</body>', '<script>' + open('scripts/bot.js').read() + '</script></body>', 1)
open('dist/playtest.html', 'w').write(html)
PY
"${CHROME:?set CHROME to a headless Chrome binary}" --headless --disable-gpu --hide-scrollbars --window-size=1280,1000 \
  --enable-logging=stderr --v=0 --virtual-time-budget=400000 --screenshot="${SHOT:-dist/playtest.png}" \
  "file://$PWD/dist/playtest.html" 2>&1 | grep -o 'BOT.*' | sed 's/", source.*//'

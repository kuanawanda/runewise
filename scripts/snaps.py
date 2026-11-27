"""Builds snapshot pages (dist/snap-<name>.html) that drive the prototypes into a mid-level state.
Usage: python3 scripts/snaps.py  (after vite build + scripts/inline.mjs), then screenshot each page."""
html = open('dist/runewise-levels.html').read()
bot = open('scripts/snap.js').read()
for v in ['reading', 'algebra', 'lore']:
    page = html.replace('<div id="app"></div>', f'<div id="app"></div><script>window.__RW_TEST__=true;window.__SNAP="{v}";</script>', 1)
    page = page.replace('</body>', '<script>' + bot + '</script></body>', 1)
    open(f'dist/snap-{v}.html', 'w').write(page)
print('ok')

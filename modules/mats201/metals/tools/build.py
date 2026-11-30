"""Inline common/theme.css and common/kit.js into each src/*.html -> dist/*.html.
Edit the theme once in common/theme.css, then run: python3 tools/build.py"""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
theme = (root / 'common/theme.css').read_text()
kit = (root / 'common/kit.js').read_text()
head = ('<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">')
names = sys.argv[1:] or [p.stem for p in sorted((root / 'src').glob('*.html'))]
for n in names:
    s = (root / 'src' / f'{n}.html').read_text()
    s = s.replace('<!--HEAD-->', head).replace('/*THEME*/', theme).replace('/*KIT*/', kit)
    (root / 'dist' / f'{n}.html').write_text(s)
    print('built', n, len(s))

# MATS201 metals simulations: source

- `common/theme.css`: every colour, font and spacing token, in the block marked THEME TOKENS at the top. Edit it once to restyle all ten pages.
- `common/kit.js`: shared helpers (number formatting, erf/erfc/erfinv, SVG axes).
- `src/*.html`: one file per simulation (model, controls, text).
- `tools/build.py`: inlines the theme and kit into each page. Run `python3 tools/build.py`; the self-contained pages go to `dist/`.
- `dist/*.html`: finished single-file pages. Open them in any browser, or upload them to the VLE.

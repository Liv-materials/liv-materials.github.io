"""Build the Liverpool Materials teaching site into _site/ (what GitHub Pages serves).

Site layout produced:
  _site/index.html                    welcome page, one card per module
  _site/<module>/index.html           module page, one card per simulation
  _site/<module>/<set>/<page>.html    the simulations themselves

Each module is a folder in modules/ with a module.json describing it (see
modules/mats201/module.json). To add a module, add a folder and push. Within a
module, card titles, tags and descriptions are read from the pages themselves.

Run locally:  python3 tools/build_site.py   then serve _site/ (see README)
"""
import datetime, html, json, pathlib, re, shutil, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
site = root / '_site'
e = html.escape

TEMPLATE = (root / 'tools/page.template.html').read_text(encoding='utf-8')
THEME = (root / 'common/site-theme.css').read_text(encoding='utf-8')
TODAY = datetime.date.today().strftime('%d %B %Y')

HOME = dict(
    title='Materials Science and Engineering · University of Liverpool',
    crumb='School of Engineering · University of Liverpool',
    h1='Materials Science and Engineering',
    lede=('Welcome. This site collects interactive teaching resources for '
          'Materials Science and Engineering students in the School of Engineering '
          'at the University of Liverpool.'),
    intro=('Each module below has its own set of live simulations: models from the '
           'lectures that you can explore by moving sliders and watching the plots '
           'respond. They run in any web browser, on a laptop or a phone, with nothing '
           'to install. Use them alongside your lectures, tutorials and labs.'),
)


def text(fragment):
    """Strip tags and collapse whitespace, keeping sub/superscripts readable."""
    fragment = re.sub(r'<(sub|sup)>(.*?)</\1>', r'\2', fragment, flags=re.S)
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', '', fragment)).split())


def first(pattern, s):
    m = re.search(pattern, s, re.S)
    return text(m.group(1)) if m else ''


def page_info(path, code):
    s = path.read_text(encoding='utf-8')
    tag = first(r'class="(?:crumb|eyebrow)">(.*?)</', s)
    tag = re.sub(rf'^{re.escape(code)}\s*·\s*', '', tag)
    if tag.startswith('Metals'):  # metals crumbs: keep the main topic only
        tag = re.sub(r'^Metals\s*·\s*', '', tag).split(' · ')[0]
    # pages state their point in p.sub (non-metals style) or the h1 (metals style)
    desc = first(r'<p class="sub">(.*?)</p>', s) or first(r'<h1[^>]*>(.*?)</h1>', s)
    return dict(file=path.name, title=first(r'<title>(.*?)</title>', s), tag=tag, desc=desc)


def card(href, tag, title, desc, go):
    return (f'      <li><a class="card" href="{e(href)}"><span class="tag">{e(tag)}</span>'
            f'<h3>{e(title)}</h3><p>{e(desc)}</p><span class="go">{go} →</span></a></li>')


def render(out, title, desc, crumb, h1, lede, body):
    page = TEMPLATE.replace('/*THEME*/', THEME)
    for key, val in dict(TITLE=e(title), DESC=e(desc), CRUMB=crumb, H1=e(h1),
                         LEDE=e(lede), BODY=body, DATE=TODAY,
                         YEAR=str(datetime.date.today().year)).items():
        page = page.replace(f'<!--{key}-->', val)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding='utf-8')


def build_module(mdir):
    cfg = json.loads((mdir / 'module.json').read_text(encoding='utf-8'))
    code, slug = cfg['code'], mdir.name
    blocks, total = [], 0
    for st in cfg['sets']:
        if st.get('build'):
            (mdir / st['pages']).mkdir(parents=True, exist_ok=True)
            subprocess.run([sys.executable, str(mdir / st['build'])], check=True)
        files = sorted((mdir / st['pages']).glob('*.html'))
        rank = {n: i for i, n in enumerate(st.get('order', []))}
        files.sort(key=lambda f: (rank.get(f.stem, len(rank)), f.stem))
        out = site / slug / st['folder']
        out.mkdir(parents=True)
        pages = []
        for f in files:
            shutil.copy2(f, out / f.name)
            pages.append(page_info(f, code))
        total += len(pages)
        blocks.append(
            f'    <section class="set" aria-labelledby="h-{st["folder"]}">\n'
            f'      <div class="set-head"><h2 id="h-{st["folder"]}">{e(st["heading"])}</h2>'
            f'<span class="count">{len(pages)} simulations · {e(st["blurb"])}</span></div>\n'
            '      <ul class="grid">\n'
            + '\n'.join(card(f'{st["folder"]}/{p["file"]}', p['tag'], p['title'], p['desc'],
                             'Open simulation') for p in pages)
            + '\n      </ul>\n    </section>')
    render(site / slug / 'index.html',
           title=f'{code} {cfg["title"]} · Liverpool Materials',
           desc=cfg['summary'],
           crumb=f'<a href="../">Materials Science and Engineering</a> · {e(code)}',
           h1=cfg['title'],
           lede=cfg['lede'], body='\n'.join(blocks))
    return dict(slug=slug, code=code, title=cfg['title'], summary=cfg['summary'], n=total)


def main():
    if site.exists():
        shutil.rmtree(site)
    site.mkdir()
    modules = [build_module(d) for d in sorted((root / 'modules').iterdir())
               if (d / 'module.json').exists()]
    cards = [card(f'{m["slug"]}/', m['code'], m['title'],
                  f'{m["summary"]} {m["n"]} simulations.', f'Go to {m["code"]}')
             for m in modules]
    cards.append('      <li><div class="card soon"><span class="tag">Coming soon</span>'
                 '<h3>More modules</h3><p>Resources for further modules will be added here.</p></div></li>')
    body = (f'    <p class="intro">{e(HOME["intro"])}</p>\n'
            '    <section class="set" aria-labelledby="h-modules">\n'
            '      <div class="set-head"><h2 id="h-modules">Modules</h2></div>\n'
            '      <ul class="grid">\n' + '\n'.join(cards) + '\n      </ul>\n    </section>')
    render(site / 'index.html', title=HOME['title'], desc=HOME['lede'], crumb=e(HOME['crumb']),
           h1=HOME['h1'], lede=HOME['lede'], body=body)
    (site / '.nojekyll').write_text('')
    print('site ready:', site, '·', ', '.join(f'{m["code"]} ({m["n"]})' for m in modules))


if __name__ == '__main__':
    main()

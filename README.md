# Liverpool Materials: teaching resources

Source for <https://liv-materials.github.io/>, the interactive teaching resources for
Materials Science and Engineering in the School of Engineering, University of Liverpool.
GitHub Actions builds and publishes the site every time you push to `main`.

## Layout

```
common/site-theme.css        look of the welcome and module pages (THEME TOKENS block at the top)
tools/page.template.html     page shell for the welcome and module pages
tools/build_site.py          builds everything into _site/; welcome-page text is at the top
modules/<module>/module.json  one folder per module: code, title, summary, simulation sets
modules/mats201/metals/      MATS201 metals simulations, as source (see its README)
modules/mats201/nonmetals/   MATS201 non-metals simulations, as finished single-file pages
.github/workflows/deploy.yml build and deploy on every push
```

The published addresses are:

- `/` welcome page
- `/mats201/` the MATS201 module page
- `/mats201/metals/gibbs.html`, `/mats201/nonmetals/04_weibull_statistics.html`, …

## Adding a simulation to a module

Put the page in the set's folder and push. A card appears on the module page
automatically. Its title comes from `<title>`, its tag from the `crumb`/`eyebrow`
line, and its description from `p.sub` or the `h1`. To set its position,
list its file name in that set's `order` in `module.json`.

## Adding a module

1. Create `modules/<code>/`, e.g. `modules/mats202/`.
2. Put the pages in one or more set folders inside it.
3. Add a `module.json`, copying `modules/mats201/module.json` as a model. If a set has
   a build step, give its script in `build` and its output folder in `pages`; otherwise
   `pages` is just the folder of finished HTML files.
4. Push. The module gets a card on the welcome page and its own page at `/<code>/`.

## Preview locally

    python3 tools/build_site.py
    python3 -m http.server -d _site 8000    # then open http://localhost:8000

## GitHub setup (once)

The repo must be named `liv-materials.github.io` under the `liv-materials` account,
so that it is served at the root address. In the repo, go to Settings → Pages →
Build and deployment → Source, and choose **GitHub Actions**.

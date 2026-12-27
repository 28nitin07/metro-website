# Metro website

A personal site laid out as a Delhi Metro line. Each page is a station, and you travel between them from left to right.

## Run it

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

There is no build step: the site is `index.html`, `style.css` and `script.js`.

## Edit it

Stand-in text is in [brackets]. Most of it is also marked `class="ph"` in `index.html`; remove the `<span class="ph">` around it once you fill it in.

## Commits

This repo uses [Conventional Commits](https://www.conventionalcommits.org), for example `feat: add writing station`.

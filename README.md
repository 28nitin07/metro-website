# Metro website

A personal site laid out as a Delhi Metro line. Each page is a station, and you travel between them from left to right.

## Run it

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

There is no build step.

| File | What it does |
|---|---|
| `index.html` | The words, one `<section>` per station |
| `style.css` | Layout, materials and light |
| `train.js` | Draws the train and its passengers |
| `scenery.js` | Paints the skyline, landmarks and trees |
| `script.js` | Travel: keys, wheel, links and doors |

## Edit it

Stand-in text is in [brackets]. Most of it is also marked `class="ph"` in `index.html`; remove the `<span class="ph">` around it once you fill it in.

## Commits

This repo uses [Conventional Commits](https://www.conventionalcommits.org), for example `feat: add writing station`.

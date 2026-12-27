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
| `script.js` | Travel: keys, wheel, links and doors |
| `world/main.js` | The live 3D backdrop: camera, light, sky, reflections, frame loop |
| `world/train.js` | The train, its interior and doors |
| `world/stations.js` | Track, platforms, tiled stations, tunnels, signals |
| `world/city.js` | Buildings, Delhi landmarks, trees |
| `world/people.js`, `world/life.js` | Passengers, traffic, the express, birds, kites, steam |
| `world/textures.js` | Every surface, painted in code (there are no image files) |
| `train.js`, `scenery.js` | A drawn version, used when a browser cannot run the 3D one |

The 3D world uses [three.js](https://threejs.org), loaded from jsDelivr. The station look borrows from the New York subway: glazed tile, mosaic borders, riveted columns and black enamel signs.

- Motion stops for visitors who ask their device for less of it, and anyone can use the pause button.
- Buildings measure the page first and stay below its words, so longer text is safe.
- Add `?flat` to the address to see the drawn version.

## Edit it

Stand-in text is in [brackets]. Most of it is also marked `class="ph"` in `index.html`; remove the `<span class="ph">` around it once you fill it in.

## Commits

This repo uses [Conventional Commits](https://www.conventionalcommits.org), for example `feat: add writing station`.

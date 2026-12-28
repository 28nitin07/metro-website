# Metro website

A personal site laid out as a Delhi Metro line. Each page is a station, and you travel between them from left to right. The line is a loop: going on from Contact takes you through a tunnel and out at Home.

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
| `script.js` | Travel: keys, wheel, swipes, links and doors |
| `blog/` | One page per post, the list of all posts, and `blog.css` for both |
| `world/main.js` | The live 3D backdrop: camera, light, sky, frame loop |
| `world/glow.js` | What the metal and glass reflect |
| `world/paint.js` | Turns each 3D frame into an illustration: brushwork, ink lines, pigment |
| `world/art.js` | Truck-art train panels and the two tunnel mosaics |
| `world/train.js` | The train, its interior and doors |
| `world/stations.js` | Track, platforms, tiled stations, tunnels, signals |
| `world/city.js` | Buildings, Delhi landmarks, trees |
| `world/people.js`, `world/life.js` | Passengers, traffic, the express, birds, kites, steam |
| `world/textures.js` | Every surface, painted in code (there are no image files) |
| `train.js`, `scenery.js` | A drawn version, used when a browser cannot run the 3D one |

The 3D world uses [three.js](https://threejs.org), loaded from jsDelivr. The station look borrows from the New York subway: glazed tile, mosaic borders, riveted columns and black enamel signs. The train is painted like an Indian lorry, and the trees are Delhi's gulmohar, amaltas and jacaranda.

- Motion stops for visitors who ask their device for less of it, and anyone can use the pause button.
- Buildings measure the page first and stay below its words, so longer text is safe.
- The first station appears first; the tunnels and the evening city are prepared quietly while you read. On slower devices the picture gets a little softer, never mid-ride.
- The Hindi font is large, so the font link in `index.html` and `blog/index.html` asks only for the letters in use. If you change any Hindi text, add its letters after `text=` in both places it appears in each file.
- On phones, sizes follow the height of the screen. A page with more text than fits scrolls up and down, and fades at the bottom edge.
- The list of files at the top of `index.html` lets browsers fetch everything at once. Add new `world/` files there, and change the three.js version in every place it appears.
- Add `?flat` to the address to see the drawn version.

## Edit it

Stand-in text is in [brackets]. Most of it is also marked `class="ph"` in `index.html`; remove the `<span class="ph">` around it once you fill it in.

## Write a blog post

1. Copy `blog/first-post.html` and name the copy after the post, for example `blog/why-metros.html`. Replace everything in [brackets].
2. Add it to the top of the list in `blog/index.html`.
3. In `index.html`, put it on the first ticket at the Blog station, move the others along and drop the oldest. The station shows three. A ticket only opens once it has an `href`.

Post pages skip the 3D world, so they open quickly.

## Commits

This repo uses [Conventional Commits](https://www.conventionalcommits.org), for example `feat: add writing station`.

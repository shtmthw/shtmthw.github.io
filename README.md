# shtmthw.github.io

My portfolio. One static page, plain HTML and CSS, no build step. There is also a small 3D game at `/play/`.

## Publish

1. Push this repository to `github.com/shtmthw/shtmthw.github.io` (branch `main`).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Wait for the first deployment, then open <https://shtmthw.github.io>.

## Edit

- Content: `index.html`
- Styles: `styles.css`
- Motion (red field, screenshot slides, pause, theme switch, film, arrivals, section index bar): `main.js`
- Font: `assets/fonts/archivo-latin-var.woff2` (Archivo, self-hosted)
- Films: `assets/film/` (optine, 5 min 51 s; jessDek, 84 s; Iris, 1 min 54 s; Teacher Assistant, 4 min 12 s; each has a full HD file for computers, a lighter 720p file for phones, and a cover image)
- Link preview image: `assets/og.png` (1200 x 630, shown when the site is shared; update it if the role or the opening line changes)
- Screenshots: `assets/shots/` (webp, max 1600 px on the long edge, each with a `.json` provenance sidecar)

Each project shows a capped selection of its README screenshots. They move through one 16:10 frame, with a strip of previews under it; clicking a preview brings that screenshot in. To add a screenshot, add a `.slide` and a matching preview to that project in `index.html`, then update the "1 of N" counts.

## The game

`play/` is "Knock down my projects": eight levels, one for each featured project except Teacup Arcade and Teacher Assistant, plus cart2heavy. It also has no build step.

- Levels: `play/levels.js` (names, hints, number of throws, screenshots, and what each level is built from)
- Physics and throwing: `play/world.js`
- Drawing: `play/scene.js`
- Rules, controls and text: `play/game.js`
- Controls: press and hold to throw, drag a picture to fling it, drag empty ground to look around, scroll or pinch to zoom. "Free play" turns the rules off.
- Screenshots in the game come from `assets/shots/`, the same files the home page uses
- Sound: `play/sound.js` (made in the browser, no audio files)
- Libraries, stored in `play/vendor/`: three.js 0.185.1 (MIT) and Rapier 0.14.0 (Apache 2.0)
- `node play/tools/try-levels.mjs` plays every level without a screen and reports whether each one can be cleared
- `python3 play/tools/make-letters.py` rebuilds `play/letters.js` from the Archivo font

Visitors only download the game when they open it.

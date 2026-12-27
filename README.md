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
- Motion (red field wipe, screenshot loops, pause, theme switch, counted facts, scroll reveals, section index bar): `main.js`
- Font: `assets/fonts/archivo-latin-var.woff2` (Archivo, self-hosted)
- Screenshots: `assets/shots/` (webp, max 1600 px on the long edge, each with a `.json` provenance sidecar)

Each project shows a capped selection of its README screenshots. The same images form the animated loop and the contact sheet, and clicking any thumbnail selects it in the loop.

## The game

`play/` is "Knock down my projects": eight levels, one for each featured project except Teacup Arcade. It also has no build step.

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

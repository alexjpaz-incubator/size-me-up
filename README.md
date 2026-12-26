# Size Me Up

See how big a box or a jar really is, next to things you know. For the moment before you buy a "22 oz
meal prep container" and wonder what that looks like.

![The item beside a soda can and a hand](docs/preview.png)

The picture fills the screen and the controls float on it, upright or on its side.

- **Always there:** a strip of common sizes to scroll through, Box or Cylinder, and a slider for each size
  (length, width, height, or across and height). The camera holds still while a slider moves, so the item
  is seen growing.
- **Edit**, at the start of the strip, opens the list: save the size on screen under a name, rename one,
  set one to the current size, delete one (with Undo), or go back to the original list. Kept in the browser.
- **Holds** sizes it by volume: type `22oz`, `650 ml`, `1.5 L` or `2 cups`. The shape keeps its proportions
  and resizes to hold that much; change one size and the others follow. Exact sizes can be typed there too.
- **Compare** picks true-scale things: a soda can, a hand, a bank card, a phone, a dinner plate, a sheet of
  letter paper. They stand **beside** the item or **inside** it, which shows what fits. Inside, the hand
  wraps around a cylinder it can grip and carries anything else on its palm; Grip or Palm can be chosen
  by hand for a cylinder. Give your own hand's length
  and the hand becomes yours.
- **Settings** opens a tray where the controls were: pick what to change (theme, style, hand shape, a skin),
  then swipe the picture or use the arrows to step through the choices, with Undo. "More settings" has the
  full list. **New**, beside Edit, makes a size right in the controls: set the sliders, name it, Save.
- The looks: a theme for the page and the picture (Auto, Light, Dark, Neon, Pastel,
  Blueprint, Sunset), how the things are drawn (Real, Clay, Glass, Lines), and a skin for each thing, such as
  a striped can, a hand in six shapes (jointed, simple, mitten, blocky, paper, bones) with skin tones, rubber gloves, robots, wood and mittens, lined paper or a phone with its screen on.
- **Settings** also turns the sizes on the picture and the words ("A third as tall as a soda can, and 3 times as
  wide.") on and off, and switches inches and centimeters.
- In the words, each thing's name has its own color: tap it and its model lights up in that color, with a
  ring around it. Amounts such as "3 times" are tinted.
- **On my counter** shows it all through the phone's camera, standing on a real surface at real size.
  The item appears as soon as a level surface is found and follows the middle of the screen; a tap sets it
  down, and **Move** picks it up again. It can be turned, the sizes can be hidden, and **Things** takes the
  soda can and the rest away, to hold a real one (or a real hand) beside the item instead.
  This needs WebXR with hit testing: Chrome on an Android phone with ARCore. The button stays hidden
  where that is missing.

Nothing is sent anywhere. The last size is kept in the browser's local storage.

## Run it

```bash
npm install
npm run build        # or: npm run watch
python3 -m http.server 8000 -d public
```

Then open http://localhost:8000. `npm test` runs the tests and the build. AR needs https and a phone, so try
that on the deployed app or on a preview (below). `node tools/ar-check.mjs` walks through the camera view with a
pretend phone (needs Playwright): it catches a broken step, not how it looks through a real camera.

| Path | What |
|---|---|
| `src/size.js` | units, volume, the presets, the things to compare with, and the words. No drawing; this is what the tests cover |
| `src/hands.js` | the hand's shapes, flat and gripping, and its patterns |
| `src/themes.js` | the themes, the skins of the things and the model styles; add one by adding to its list |
| `src/scene.js` | the 3D picture and AR ([three.js](https://threejs.org), MIT). One unit is one meter |
| `src/app.js` | the page |
| `public/` | what is served; `app.js` there is built |
| `tools/ar-check.mjs` | tries the camera view without a phone |

To add a thing to compare with: a line in `THINGS` (meters) and a builder of the same name in `scene.js`.
The preset sizes are typical outside sizes, and makers differ.

## Deploy

A merge to `main` deploys it (`.github/workflows/app.yml`).
Cloudflare Access is in front, for the owner only. There is no database or bucket.

A push to a `preview/...` or `claude/...` branch puts that branch at its own address, behind the same sign-in,
and leaves the live app as it is (`.github/workflows/preview.yml`; the run's summary has the address).

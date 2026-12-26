# Size Me Up

See how big a box or a jar really is, next to things you know. For the moment before you buy a "22 oz
meal prep container" and wonder what that looks like.

![The item beside a soda can and a hand](docs/preview.png)

- **The item** is a box (length, width, height) or a cylinder (across, height), in inches or centimeters.
  Start from a common container or type your own size.
- **Holds** sizes it by volume: type `22oz`, `650 ml`, `1.5 L` or `2 cups` and tap Box or Cylinder. The shape keeps
  its proportions and resizes to hold that much; change one size and the others follow.
- **Next to** puts true-scale things beside it: a soda can, a hand, a bank card, a phone, a dinner plate,
  a sheet of letter paper. Give your own hand's length and the hand becomes yours.
- Under the picture it says the same in words: "A third as tall as a soda can, and 3 times as wide."
- **See it on your counter** shows the row through the phone's camera, standing on a real surface at real
  size. Then hold your own hand beside it. This needs WebXR with hit testing: Chrome on an Android phone
  with ARCore. The button stays hidden where that is missing.

Nothing is sent anywhere. The last size is kept in the browser's local storage.

## Run it

```bash
npm install
npm run build        # or: npm run watch
python3 -m http.server 8000 -d public
```

Then open http://localhost:8000. `npm test` runs the tests and the build. AR needs https, so try that on
the deployed app.

| Path | What |
|---|---|
| `src/size.js` | units, volume, the presets, the things to compare with, and the words. No drawing; this is what the tests cover |
| `src/scene.js` | the 3D picture and AR ([three.js](https://threejs.org), MIT). One unit is one meter |
| `src/app.js` | the page |
| `public/` | what is served; `app.js` there is built |

To add a thing to compare with: a line in `THINGS` (meters) and a builder of the same name in `scene.js`.
The preset sizes are typical outside sizes, and makers differ.

## Deploy

A merge to `main` deploys it (`.github/workflows/app.yml`).
Cloudflare Access is in front, for the owner only. There is no database or bucket.

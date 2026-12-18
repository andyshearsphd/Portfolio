# Portfolio

Andy Shears: cartographer, GIS specialist, graphic designer.

- `viewer/` is a static zoomable map viewer (OpenSeadragon from a CDN, tiled WebP maps). Open `viewer/index.html` through any static web host. All map tiles carry a faint "(c) Andy Shears" watermark.
- `design-draft/` holds the rough-draft portfolio pages exported from the Claude design canvas. They are source files for reference. They need the canvas runtime (`support.js`) and uploaded images to render, so they do not open on their own, and the map links inside them still point at the draft viewer in Claude.

## Site

`index.html`, `us-of-data.html` and `arcade.html` are the portfolio pages, built from `design-draft/` by `node tools/build_site.js`. Images live in `img/`. Cards marked "Image coming soon" are placeholders for photos still to be added with the same file names. Serve the repo root (for example with GitHub Pages) and the map viewer is at `viewer/`.

# Portfolio

Andy Shears: cartographer, GIS specialist, graphic designer.

- `viewer/` is a static zoomable map viewer (OpenSeadragon from a CDN, tiled WebP maps). Open `viewer/index.html` through any static web host. All map tiles carry a faint "(c) Andy Shears" watermark.
- `design-draft/` holds the rough-draft portfolio pages exported from the Claude design canvas. They are source files for reference. They need the canvas runtime (`support.js`) and uploaded images to render, so they do not open on their own, and the map links inside them still point at the draft viewer in Claude.

## Site

`index.html`, `us-of-data.html`, `arcade.html` and `muncie-map-co.html` are built from `design-draft/`:

    python3 tools/optimize_images.py   # after adding or changing home page images
    node tools/build_site.js

Full-size images live in `img/`; the home page loads the smaller copies in `img/web/`. Edit the sources in `design-draft/`, not the built pages. The map viewer is in `viewer/`.

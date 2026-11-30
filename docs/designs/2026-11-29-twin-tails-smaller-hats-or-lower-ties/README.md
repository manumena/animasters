# Smaller hats or lower ties

November 29, 2026. The owner proposed two approaches to the Twin tails hat fit. Both are shown with all four hats at the same avatar scale in the [preview](preview.html).

- **Smaller hats** keeps the original Twin tails artwork and scales each hat around its seat between the ties. The test fits use 66% for Luffy’s straw hat, 63% for Chopper’s hat, 79% for Ash’s cap, and 65% for Urahara’s hat.
- **Lower ties** retains the production hat sizes and anchors, moves the ties below the ears, and brings the ends to shoulder height. All four hats use the same hair placement.

The owner selected **Lower ties**. The shared avatar renderer uses the fit with all four hats and the original hairstyle with other props or no prop.

The sketch uses the existing sprites and hat contours. Checked both variants and all four hats in Chrome at desktop and phone widths. `source.html` and `compare.js` contain the editable sketch, with shared hair layers from the [earlier fit study](../2026-11-26-hat-ready-twin-tails/fit-layers.js).

Rebuild from the repository root with Node 24, the installed project dependencies, WebP's `cwebp` CLI, and the visualize renderer.

```sh
node docs/designs/2026-11-25-avatar-creator-preview/build-preview.mjs \
  /path/to/visualize/scripts/render.py /path/to/twin-tails-hat-comparison.html \
  docs/designs/2026-11-29-twin-tails-smaller-hats-or-lower-ties compare.js
```

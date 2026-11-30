# Twin tails tucked under hats

November 29, 2026. The owner asked to see the hair held inside the hat. The sketch keeps the fringe and a short curl at each temple to suggest where the tails are tucked.

[Open the preview](preview.html) and switch between **Tucked in** and **Current fit**. Both show Luffy’s straw hat, Chopper’s hat, Ash’s cap, and Urahara’s hat at the same portrait scale. The existing hat fronts cover the roots of the tucked curls. Checked both views in Chrome at desktop and phone widths.

`source.html` and `tucked.js` hold the editable comparison. The sketch reuses the [earlier hair split](../2026-11-26-hat-ready-twin-tails/fit-layers.js). Rebuild from the repository root with Node 24, the installed project dependencies, WebP's `cwebp` CLI, and the visualize renderer.

```sh
node docs/designs/2026-11-25-avatar-creator-preview/build-preview.mjs \
  /path/to/visualize/scripts/render.py /path/to/twin-tails-tucked-under-hats.html \
  docs/designs/2026-11-29-twin-tails-tucked-under-hats tucked.js
```

# Hat-ready Twin tails

November 26, 2026. The owner flagged the flat cuts through Twin tails when hats are equipped and requested alternatives shown with every hat. [Open the preview](preview.html) and switch among the three directions.

- **Low ties** drops the ties and keeps the long waves visible on both sides.
- **Swept back** angles the long tails inward so they sit behind the shoulders.
- **Short tails** ends the curls near the jaw and gives the sides a wider silhouette.

Each direction uses the same fit for Luffy’s straw hat, Chopper’s hat, Ash’s cap, and Urahara’s hat. The sketch splits the existing Twin tails sprite into two tails and the crown. The hats retain their existing anchors and foreground masks. The avatar stays at a fixed scale. Browser checks covered all twelve combinations at desktop and phone widths.

The owner passed on these three fits and requested the [tucked-in study](../2026-11-29-twin-tails-tucked-under-hats/README.md).

`source.html`, `fit.js`, and `fit-layers.js` contain the editable comparison. Rebuild from the repository root with Node 24, the installed project dependencies, WebP's `cwebp` CLI, and the visualize renderer.

```sh
node docs/designs/2026-11-25-avatar-creator-preview/build-preview.mjs \
  /path/to/visualize/scripts/render.py /path/to/hat-ready-twin-tails.html \
  docs/designs/2026-11-26-hat-ready-twin-tails fit.js
```

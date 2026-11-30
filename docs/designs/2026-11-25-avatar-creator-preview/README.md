# Larger avatar creator and Randomize

November 25, 2026. The owner asked for sketches with a larger portrait and a Randomize button. The room entry currently uses a 128 px square portrait. The owner preferred Spotlight for its larger portrait and requested the [Spotlight refinement](../2026-11-25-avatar-spotlight-refinement/README.md).

Open [preview.html](preview.html) and switch layouts with the picker below the card. Arrow controls and Randomize update the same look across all three layouts. Randomize samples all six avatar traits from the current catalog.

| Layout | Portrait | Randomize placement |
| --- | --- | --- |
| Centered | 176 px centered square with the existing stacked controls | In the card header |
| Side by side | 152 px square beside the controls, stacked at narrow widths | Directly below the portrait |
| Spotlight | 216 px portrait in a full-width preview surface | In the lower-right corner of the preview |

`source.html` contains the editable layout and style. `creator.js` wires up the sketch using the production avatar catalog and renderer. `build-preview.mjs` embeds resized copies of the current WebP sprites so the archived preview can open without the game server.

Checked the archived preview in Chrome at desktop and narrow widths. All three layouts rendered the avatar, carried the look across layout switches, and updated it through both Randomize and the arrow controls.

Rebuild with Node 24, the installed project dependencies, WebP's `cwebp` CLI, and the visualize skill's renderer.

```sh
node docs/designs/2026-11-25-avatar-creator-preview/build-preview.mjs /path/to/visualize/scripts/render.py /path/to/avatar-creator-layouts.html
```

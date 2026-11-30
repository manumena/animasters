# Spotlight avatar refinement

November 25, 2026. The owner selected [Spotlight](../2026-11-25-avatar-creator-preview/README.md) for the larger portrait and asked to remove the Avatar heading, fill the preview height, and float an icon-only Randomize button.

The owner approved the refinement for the room-entry avatar creator. Randomize uses the existing avatar preference and room submission flow.

On November 26, the owner requested a consistent portrait size as hair and props change, with some space around the artwork. The room-entry creator uses a fixed frame and 8 px of internal padding.

Open [preview.html](preview.html) to try the floating shuffle button in the lower-right corner. The preview is up to 248 px tall and scales with the card on narrower screens. The preview fits the visible artwork to the frame, including the selected hair and prop.

Checked in Chrome at card widths of 366, 300, and 246 px. All 130 hair and prop pairings fit the preview and cleared the floating button at each width.

`source.html` contains the editable layout and style. The sketch shares the original creator's controls and build script. Rebuild from the repository root with Node 24, the installed project dependencies, WebP's `cwebp` CLI, and the visualize skill's renderer.

```sh
node docs/designs/2026-11-25-avatar-creator-preview/build-preview.mjs \
  /path/to/visualize/scripts/render.py /path/to/avatar-spotlight.html \
  docs/designs/2026-11-25-avatar-spotlight-refinement
```

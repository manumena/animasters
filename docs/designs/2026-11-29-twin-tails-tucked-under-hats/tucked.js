import { defaultAvatar } from '../../../src/avatars/preferences';
import { propProfiles } from '../../../src/avatars/propCatalog';
import { drawAvatar, loadAvatarArtwork } from '../../../src/avatars/renderer';
import { createFitLayers, hats, renderFit } from '../2026-11-26-hat-ready-twin-tails/fit-layers.js';

const root = document.getElementById('twin-tails-tucked-under-hats');
const template = root.querySelector('[data-hat-card]');

async function showTuckedTails() {
  const artwork = await loadAvatarArtwork();
  const layers = createFitLayers(artwork);
  const design = { x: 182, y: 168, width: 0.43, length: 0.39, angle: -5, inFront: true };
  const tucked = root.querySelector('[data-tucked]');
  const tuckedPanels = mountHats(tucked);
  const currentPanels = mountHats(root.querySelector('[data-current]'));

  function drawTucked() {
    for (const { hat, canvas } of tuckedPanels) {
      renderFit(canvas, artwork.props[hat], propProfiles[hat], layers, design);
    }
  }

  drawTucked();

  for (const { hat, canvas } of currentPanels) {
    drawAvatar(canvas, artwork, { ...defaultAvatar, hair: 'twin-tails', eyes: 'round', prop: hat }, true);
  }

  if (globalThis.Tweak) {
    const tweak = new globalThis.Tweak({ container: tucked, onChange: drawTucked });
    tweak.addSlider(design, 'length', { label: 'Length under brim', min: 0.28, max: 0.46, step: 0.01 });
  }
}

function mountHats(section) {
  return hats.map(([hat, label]) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const canvas = card.querySelector('canvas');
    canvas.setAttribute('aria-label', `${section.dataset.variant} with ${label}`);
    card.querySelector('figcaption').textContent = label;
    section.append(card);
    return { hat, canvas };
  });
}

showTuckedTails().catch(error => console.error(error));

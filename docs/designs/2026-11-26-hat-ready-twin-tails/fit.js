import { propProfiles } from '../../../src/avatars/propCatalog';
import { loadAvatarArtwork } from '../../../src/avatars/renderer';
import { createFitLayers, hats, renderFit } from './fit-layers.js';

const fits = {
  low: { x: 158, y: 192, width: 0.79, length: 0.92, angle: 1 },
  swept: { x: 165, y: 197, width: 0.78, length: 0.94, angle: -15 },
  short: { x: 154, y: 192, width: 0.88, length: 0.60, angle: 12 },
};

const root = document.getElementById('hat-ready-twin-tails');
const template = root.querySelector('[data-hat-card]');

async function showFits() {
  const artwork = await loadAvatarArtwork();
  const layers = createFitLayers(artwork);

  for (const section of root.querySelectorAll('[data-fit]')) {
    mountFit(section, artwork, layers);
  }
}

function mountFit(section, artwork, layers) {
  const design = { ...fits[section.dataset.fit] };
  const panels = hats.map(([hat, label]) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const canvas = card.querySelector('canvas');
    canvas.setAttribute('aria-label', `${section.dataset.variant} with ${label}`);
    card.querySelector('figcaption').textContent = label;
    section.append(card);
    return { hat, canvas };
  });

  function render() {
    for (const { hat, canvas } of panels) {
      renderFit(canvas, artwork.props[hat], propProfiles[hat], layers, design);
    }
  }

  render();

  if (globalThis.Tweak) {
    const tweak = new globalThis.Tweak({ container: section, onChange: render });
    tweak.addSlider(design, 'y', { label: 'Tie height', min: 179, max: 212 });
    tweak.addSlider(design, 'length', { label: 'Tail length', min: 0.48, max: 1.08, step: 0.01 });
  }
}

showFits().catch(error => console.error(error));

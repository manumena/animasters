import { propProfiles } from '../../../src/avatars/propCatalog';
import { loadAvatarArtwork } from '../../../src/avatars/renderer';
import { createFitLayers, hats, renderFit, renderHatBetweenTails } from '../2026-11-26-hat-ready-twin-tails/fit-layers.js';

const root = document.getElementById('twin-tails-two-fits');
const template = root.querySelector('[data-hat-card]');

// Fit each brim to the gap while retaining the original center and proportions.
const hatScales = { straw: 0.66, chopper: 0.63, 'ash-cap': 0.79, 'urahara-hat': 0.65 };
const smallerHat = { scale: 100 };
const lowerTies = { x: 143, y: 268, width: 0.66, length: 0.62, angle: 0 };

async function showComparison() {
  const artwork = await loadAvatarArtwork();
  const layers = createFitLayers(artwork);
  const smallSection = root.querySelector('[data-small-hats]');
  const lowerSection = root.querySelector('[data-lower-ties]');
  const smallPanels = mountHats(smallSection);
  const lowerPanels = mountHats(lowerSection);

  function drawSmallerHats() {
    for (const { hat, canvas } of smallPanels) {
      const scaled = scaleAroundBrim(artwork.props[hat], hatScales[hat] * smallerHat.scale / 100);
      renderHatBetweenTails(canvas, scaled, layers);
    }
  }

  function drawLowerTies() {
    for (const { hat, canvas } of lowerPanels) {
      renderFit(canvas, artwork.props[hat], propProfiles[hat], layers, lowerTies);
    }
  }

  drawSmallerHats();
  drawLowerTies();

  if (globalThis.Tweak) {
    const hatsTweak = new globalThis.Tweak({ container: smallSection, onChange: drawSmallerHats });
    hatsTweak.addSlider(smallerHat, 'scale', { label: 'Fitted hat size', min: 88, max: 112, unit: '%' });

    const tiesTweak = new globalThis.Tweak({ container: lowerSection, onChange: drawLowerTies });
    tiesTweak.addSlider(lowerTies, 'y', { label: 'Tie position', min: 245, max: 285 });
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

function scaleAroundBrim(hat, scale) {
  const [left, top, width, height] = hat.rectangle;
  const seatX = 256;
  const seatY = 176;
  const x = seatX + (left - seatX) * scale;
  const y = seatY + (top - seatY) * scale;
  return { ...hat, rectangle: [x, y, width * scale, height * scale] };
}

showComparison().catch(error => console.error(error));

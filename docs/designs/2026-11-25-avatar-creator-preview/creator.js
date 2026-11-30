import { avatarOptionLabel, cycleAvatar, palettes } from '../../../src/avatars/catalog';
import { defaultAvatar } from '../../../src/avatars/preferences';
import { avatarOptions, avatarSettings, readAvatar } from '../../../src/avatars/protocol';
import { drawAvatar, loadAvatarArtwork } from '../../../src/avatars/renderer';

const groups = [
  [
    ['hair', 'Hair style'],
    ['hairColor', 'Hair color'],
    ['skin', 'Skin color'],
  ],
  [
    ['eyes', 'Eyes'],
    ['expression', 'Expression'],
    ['prop', 'Prop'],
  ],
];

const root = document.getElementById('avatar-creator-spotlight-sketch')
  ?? document.getElementById('avatar-creator-preview-sketch');
const cardTemplate = root.querySelector('[data-card]');
const traitTemplate = root.querySelector('[data-trait]');

// Share the look across layouts so switching variants keeps the comparison like for like.
let avatar = {
  ...defaultAvatar,
  hair: 'swept-undercut',
  hairColor: 'teal',
  eyes: 'round',
  prop: 'dragon-ball-scouter',
};
let groupIndex = 0;
let artwork;

const cards = Array.from(root.querySelectorAll('.avatar-sketch-card'), mountCard);
render();

loadAvatarArtwork().then((loaded) => {
  artwork = loaded;
  render();
}).catch((error) => {
  for (const { canvas } of cards) canvas.setAttribute('aria-label', 'Avatar preview unavailable');
  console.error(error);
});

function mountCard(card) {
  card.append(cardTemplate.content.cloneNode(true));

  const canvas = card.querySelector('canvas');
  const fitPortrait = card.hasAttribute('data-fit-portrait');
  const groupButtons = Array.from(card.querySelectorAll('[data-group]'));
  const tray = card.querySelector('.avatar-sketch-traits');
  const status = card.querySelector('.avatar-sketch-status');
  const shuffle = card.querySelector('.avatar-sketch-randomize');

  for (const button of groupButtons) {
    button.addEventListener('click', () => {
      groupIndex = Number(button.dataset.group);
      render();
    });
  }

  // The same row controls stay mounted so arrow buttons retain keyboard focus.
  const traits = groups[0].map((_, index) => {
    const row = traitTemplate.content.firstElementChild.cloneNode(true);
    const arrows = Array.from(row.querySelectorAll('[data-direction]'));

    for (const arrow of arrows) {
      arrow.addEventListener('click', () => {
        const [setting] = groups[groupIndex][index];
        avatar = cycleAvatar(avatar, setting, Number(arrow.dataset.direction));
        render();
      });
    }

    tray.append(row);
    return {
      arrows,
      label: row.querySelector('[data-label]'),
      value: row.querySelector('[data-value]'),
      swatch: row.querySelector('[data-swatch]'),
    };
  });

  shuffle.addEventListener('click', () => {
    avatar = randomAvatar(avatar);
    render();
    status.textContent = 'Randomized avatar. ' + avatarOptionLabel(avatar, 'hair') + ', '
      + avatarOptionLabel(avatar, 'skin') + ', prop: ' + avatarOptionLabel(avatar, 'prop') + '.';
  });

  const size = Number(card.dataset.size);
  const design = { size };
  const resize = () => card.style.setProperty('--portrait-size', `${design.size}px`);
  resize();

  if (globalThis.Tweak) {
    const tweak = new globalThis.Tweak({ container: card, onChange: resize });
    const label = fitPortrait ? 'Preview height' : 'Preview size';
    tweak.addSlider(design, 'size', { label, min: size - 16, max: size + 16, unit: 'px' });
  }

  return { canvas, fitPortrait, groupButtons, traits };
}

function randomAvatar(previous) {
  const choices = Object.fromEntries(avatarSettings.map((setting) => {
    const options = avatarOptions[setting];
    return [setting, options[Math.floor(Math.random() * options.length)]];
  }));

  // A differing skin color guarantees a visible change even with a bald look.
  const isSameLook = avatarSettings.every((setting) =>
    choices[setting] === previous[setting] || (setting === 'hairColor' && choices.hair === 'none'),
  );
  const next = readAvatar({ version: 1, ...choices });
  return isSameLook ? cycleAvatar(next, 'skin', 1) : next;
}

function render() {
  for (const { canvas, fitPortrait, groupButtons, traits } of cards) {
    if (artwork) {
      if (fitPortrait) drawFittedPortrait(canvas, artwork, avatar);
      else drawAvatar(canvas, artwork, avatar);
    }

    for (const button of groupButtons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.group) === groupIndex));
    }

    for (const [index, trait] of traits.entries()) {
      const [setting, label] = groups[groupIndex][index];
      renderTrait(trait, setting, label);
    }
  }
}

function drawFittedPortrait(canvas, artwork, avatar) {
  // The renderer uses a square stage with transparent margins. Fit the composed pixels
  // so tall hair and wide props can fill the preview without being cut off.
  const sprite = document.createElement('canvas');
  sprite.width = canvas.height;
  sprite.height = canvas.height;
  const spriteContext = sprite.getContext('2d', { willReadFrequently: true });
  drawAvatar(sprite, artwork, avatar);

  const pixels = spriteContext.getImageData(0, 0, sprite.width, sprite.height).data;
  const bounds = findVisibleBounds(pixels, sprite.width, sprite.height);
  if (!bounds) return;

  const { left, top, width, height } = bounds;
  const inset = 4;
  const scale = Math.min((canvas.width - inset * 2) / width, (canvas.height - inset * 2) / height);
  const fittedWidth = width * scale;
  const fittedHeight = height * scale;
  const x = (canvas.width - fittedWidth) / 2;
  const y = (canvas.height - fittedHeight) / 2;

  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(sprite, left, top, width, height, x, y, fittedWidth, fittedHeight);
}

function findVisibleBounds(pixels, width, height) {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (!alpha) continue;

      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }

  if (right < 0) return;
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function renderTrait(trait, setting, label) {
  const value = avatarOptionLabel(avatar, setting);
  const color = palettes[setting]?.[avatar[setting]];

  for (const arrow of trait.arrows) {
    const direction = arrow.dataset.direction === '-1' ? 'Previous' : 'Next';
    arrow.setAttribute('aria-label', direction + ' ' + label.toLowerCase());
  }

  if (trait.label.textContent !== label) trait.label.textContent = label;
  if (trait.value.textContent !== value) trait.value.textContent = value;
  trait.swatch.hidden = !color;
  if (color) trait.swatch.style.backgroundColor = 'rgb(' + color.rgb.join(' ') + ')';
}

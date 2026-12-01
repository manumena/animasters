import { hairStyles, palettes } from './catalog';
import type { HairId, HairStyle } from './catalog';
import { propProfiles } from './propCatalog';
import type { ContourCurve, Point, PropId, PropProfile, Rectangle } from './propCatalog';
import { avatarOptions } from './protocol';
import type { AvatarConfig } from './protocol';
import { cleanSprite, context2d, loadImage, newCanvas } from './sprites';

const stageSize = 512;
// The creator frames the full catalog, from the tallest hair at y=10 to the scarf at y=454.
const previewFrame = { size: 448, top: 8 };
const hairImages = [...new Set(Object.values(hairStyles).map(hair => hair.image))];
const bodyImages = ['blank3d', ...hairImages] as const;
const propImages = [...new Set(Object.values(propProfiles).map(profile => profile.image))];

interface PropLayers {
  sprite: HTMLCanvasElement;
  front: Path2D;
  rear: Path2D;
  rectangle: Rectangle;
}

interface HairLayers {
  front: Path2D;
  rear: Path2D;
}

type TailDirection = 1 | -1;

// The paths and tie anchors use the calibrated 512 px avatar stage.
function twinTailOutline(direction: TailDirection): Path2D {
  const center = stageSize / 2;
  const mirror = (x: number) => center + (x - center) * direction;
  const outline = new Path2D();
  outline.moveTo(mirror(79), 76);
  outline.lineTo(mirror(195), 76);
  outline.bezierCurveTo(mirror(193), 108, mirror(154), 129, mirror(151), 155);
  outline.bezierCurveTo(mirror(142), 185, mirror(153), 204, mirror(167), 226);
  outline.lineTo(mirror(180), 383);
  outline.lineTo(mirror(79), 383);
  outline.closePath();
  return outline;
}

function makeTwinTailHatLayers() {
  const left = twinTailOutline(1);
  const right = twinTailOutline(-1);

  // The fringe uses the complement of the two tails so it stays at its original anchor.
  const crown = new Path2D();
  crown.rect(0, 0, stageSize, stageSize);
  crown.addPath(left);
  crown.addPath(right);
  return { left, right, crown };
}

function makeHairLayers(hair: HairStyle): HairLayers | undefined {
  const outline = hair.depth?.frontOutline;
  if (!outline) return;

  const front = new Path2D();
  front.moveTo(...outline.start);
  for (const segment of outline.segments) {
    if (segment.control) {
      front.quadraticCurveTo(...segment.control, ...segment.to);
    } else {
      front.lineTo(...segment.to);
    }
  }
  front.closePath();

  // Keep the deeper locks behind the head, with an exact complementary mask.
  const rear = new Path2D();
  rear.rect(0, 0, 1, 1);
  rear.addPath(front);
  return { front, rear };
}

function coordinates(profile: PropProfile, along: number, across: number): Point {
  return profile.vertical ? [across, along] : [along, across];
}

function traceCurve(path: Path2D, profile: PropProfile, curve: ContourCurve, reversed = false) {
  const points = reversed ? [...curve.points].reverse() : curve.points;
  path.lineTo(...coordinates(profile, ...points[0]));

  if (curve.interpolation === 'quadratic') {
    const controls = reversed ? [...curve.controls].reverse() : curve.controls;
    for (let index = 1; index < points.length; index += 1) {
      path.quadraticCurveTo(
        ...coordinates(profile, ...controls[index - 1]),
        ...coordinates(profile, ...points[index]),
      );
    }
    return;
  }

  for (let index = 1; index < points.length; index += 1) {
    const [previousAlong, previousAcross] = points[index - 1];
    const [along, across] = points[index];
    const midpoint = (previousAlong + along) / 2;
    path.bezierCurveTo(
      ...coordinates(profile, midpoint, previousAcross),
      ...coordinates(profile, midpoint, across),
      ...coordinates(profile, along, across),
    );
  }
}

function makePropLayers(profile: PropProfile, sprite: HTMLCanvasElement): PropLayers {
  const front = new Path2D();
  if (profile.foreground === 'between') {
    const [left, right] = profile.curves;
    front.moveTo(...coordinates(profile, ...left.points[0]));
    traceCurve(front, profile, left);
    traceCurve(front, profile, right, true);
    front.closePath();
  } else {
    for (const curve of profile.curves) {
      const { points } = curve;
      front.moveTo(...coordinates(profile, points[0][0], profile.foreground));
      traceCurve(front, profile, curve);
      front.lineTo(...coordinates(profile, points[points.length - 1][0], profile.foreground));
      front.closePath();
    }
  }

  // Even-odd clipping makes the rear the exact complement of the foreground.
  const rear = new Path2D();
  rear.rect(0, 0, 1, 1);
  rear.addPath(front);
  return { sprite, front, rear, rectangle: profile.rectangle };
}

function drawProp(context: CanvasRenderingContext2D, layer: PropLayers, side: 'front' | 'rear') {
  const [x, y, width, height] = layer.rectangle;
  context.save();
  context.translate(x, y);
  context.scale(width, height);
  context.clip(layer[side], 'evenodd');
  context.drawImage(layer.sprite, 0, 0, 1, 1);
  context.restore();
}

function tint(source: HTMLCanvasElement, rgb: readonly number[], skin: boolean) {
  const canvas = newCanvas(source.width, source.height);
  const context = context2d(canvas, true);
  context.drawImage(source, 0, 0);
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  const middle = skin ? 188 : 58;

  for (let index = 0; index < pixels.length; index += 4) {
    if (!pixels[index + 3]) continue;

    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    // The warm pixels identify skin on the base sprite. Preserve the gray shirt.
    if (skin && (red < green * 1.07 || red < blue * 1.17)) continue;

    const shade = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / middle;
    for (let channel = 0; channel < 3; channel += 1) {
      const value = rgb[channel];
      pixels[index + channel] = shade < 1
        ? value * shade
        : value + (255 - value) * Math.min(1, (shade - 1) * 1.2);
    }
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
}

function readFaceAtlas(atlas: HTMLImageElement, columns: number) {
  const cellWidth = atlas.width / columns;
  const cellHeight = atlas.height / avatarOptions.expression.length;

  return avatarOptions.expression.map((_, row) =>
    Array.from({ length: columns }, (_, column) =>
      cleanSprite(atlas, [column * cellWidth, row * cellHeight, cellWidth, cellHeight], false),
    ),
  );
}

const extraFaceAtlases = ['features-kawaii', 'features-compact-oval'] as const;

async function loadArtwork() {
  const names = [...bodyImages, ...propImages, 'features3d', ...extraFaceAtlases] as const;
  const images = Object.fromEntries(
    await Promise.all(names.map(async name => [name, await loadImage(name)] as const)),
  ) as Record<(typeof names)[number], HTMLImageElement>;

  const sprites = Object.fromEntries(bodyImages.map(name => {
    const image = images[name];
    return [name, cleanSprite(image, [0, 0, image.width, image.height], true)];
  })) as Record<(typeof bodyImages)[number], HTMLCanvasElement>;

  // The classic atlas contains the first three eye styles. Each additional
  // atlas contributes one style with the same expression order and anchors.
  const faceAtlases = [
    readFaceAtlas(images.features3d, 3),
    ...extraFaceAtlases.map(name => readFaceAtlas(images[name], 1)),
  ];
  const features = avatarOptions.expression.map((_, row) => faceAtlases.flatMap(atlas => atlas[row]));

  const props = Object.fromEntries(Object.entries(propProfiles).map(([id, profile]) => {
    const image = images[profile.image];
    const [x, y, width, height] = profile.crop ?? [0, 0, 1, 1];
    const rectangle: Rectangle = [x * image.width, y * image.height, width * image.width, height * image.height];
    return [id, makePropLayers(profile, cleanSprite(image, rectangle, true, 28))];
  })) as Record<PropId, PropLayers>;

  const hairLayers = Object.fromEntries(
    Object.entries(hairStyles).map(([id, hair]) => [id, makeHairLayers(hair)]),
  ) as Record<HairId, HairLayers | undefined>;

  return {
    sprites,
    features,
    props,
    hairLayers,
    twinTailHatLayers: makeTwinTailHatLayers(),
    tintedSprites: new Map<string, HTMLCanvasElement>(),
  };
}

type Artwork = Awaited<ReturnType<typeof loadArtwork>>;
let artworkPromise: Promise<Artwork> | undefined;

function recolor<Kind extends 'skin' | 'hairColor'>(
  artwork: Artwork, sprite: (typeof bodyImages)[number], kind: Kind, color: AvatarConfig[Kind],
) {
  const source = artwork.sprites[sprite];
  if (color === 'warm' || color === 'charcoal') return source;

  const key = sprite + '/' + color;
  const cached = artwork.tintedSprites.get(key);
  if (cached) return cached;

  const colored = tint(source, palettes[kind][color].rgb, kind === 'skin');
  artwork.tintedSprites.set(key, colored);
  return colored;
}

function brimHeight(prop: PropProfile): number {
  const [, top, , height] = prop.rectangle;
  const { points } = prop.curves[0];
  return top + height * points[Math.floor(points.length / 2)][1];
}

function drawLowerTail(
  context: CanvasRenderingContext2D, sprite: HTMLCanvasElement, outline: Path2D, direction: TailDirection,
) {
  const center = stageSize / 2;
  const originalTieX = center + (163 - center) * direction;
  const loweredTieX = center + (143 - center) * direction;

  context.save();
  context.translate(loweredTieX, 268);
  context.scale(0.66, 0.62);
  context.translate(-originalTieX, -130);
  context.clip(outline, 'evenodd');
  context.drawImage(sprite, ...hairStyles['twin-tails'].rectangle);
  context.restore();
}

function drawTwinTailsUnderHat(
  context: CanvasRenderingContext2D, artwork: Artwork, avatar: AvatarConfig,
  side: 'front' | 'rear', hat: PropProfile,
) {
  const sprite = recolor(artwork, 'twin-tails', 'hairColor', avatar.hairColor);
  const { left, right, crown } = artwork.twinTailHatLayers;

  // The lowered ties and ends go behind the head and shoulders. Only the fringe goes in front.
  if (side === 'rear') {
    drawLowerTail(context, sprite, left, 1);
    drawLowerTail(context, sprite, right, -1);
    return;
  }

  const [hatLeft, , hatWidth] = hat.rectangle;
  const fringeTop = brimHeight(hat) + 1;
  context.save();
  context.beginPath();
  context.rect(hatLeft + hatWidth * 0.10, fringeTop, hatWidth * 0.80, stageSize - fringeTop);
  context.clip();
  context.clip(crown, 'evenodd');
  context.drawImage(sprite, ...hairStyles['twin-tails'].rectangle);
  context.restore();
}

function drawHair(
  context: CanvasRenderingContext2D, artwork: Artwork, avatar: AvatarConfig,
  side: 'front' | 'rear', prop?: PropProfile,
) {
  if (avatar.hair === 'none') return;

  if (avatar.hair === 'twin-tails' && prop?.tuckHair) {
    drawTwinTailsUnderHat(context, artwork, avatar, side, prop);
    return;
  }

  const hair = hairStyles[avatar.hair];
  const layers = artwork.hairLayers[avatar.hair];
  if (!layers && side === 'rear') return;

  context.save();
  if (prop?.tuckHair) {
    const fringe = brimHeight(prop);
    context.beginPath();
    context.rect(0, fringe, stageSize, stageSize - fringe);
    context.clip();
  }

  const sprite = recolor(artwork, hair.image, 'hairColor', avatar.hairColor);
  if (layers) {
    const [x, y, width, height] = hair.rectangle;
    context.translate(x, y);
    context.scale(width, height);
    context.clip(layers[side], 'evenodd');
    context.drawImage(sprite, 0, 0, 1, 1);
  } else {
    context.drawImage(sprite, ...hair.rectangle);
  }
  context.restore();
}

export function loadAvatarArtwork() {
  // The picker and all player portraits share one set of prepared sprites.
  artworkPromise ??= loadArtwork().catch(error => {
    artworkPromise = undefined;
    throw error;
  });
  return artworkPromise;
}

export function drawAvatar(portrait: HTMLCanvasElement, artwork: Artwork, avatar: AvatarConfig, preview = false) {
  const context = context2d(portrait);
  const prop = avatar.prop === 'none' ? undefined : artwork.props[avatar.prop];
  const propProfile = avatar.prop === 'none' ? undefined : propProfiles[avatar.prop];
  const eyes = avatarOptions.eyes.indexOf(avatar.eyes);
  const expression = avatarOptions.expression.indexOf(avatar.expression);
  const frameSize = preview ? previewFrame.size : stageSize;
  const frameTop = preview ? previewFrame.top : 0;
  const frameLeft = (stageSize - frameSize) / 2;

  context.clearRect(0, 0, portrait.width, portrait.height);
  context.save();
  context.scale(portrait.width / frameSize, portrait.height / frameSize);
  context.translate(-frameLeft, -frameTop);
  drawHair(context, artwork, avatar, 'rear', propProfile);
  if (prop) drawProp(context, prop, 'rear');
  context.drawImage(recolor(artwork, 'blank3d', 'skin', avatar.skin), 136, 110, 240, 336);
  context.drawImage(artwork.features[expression][eyes], 138, 137, 236, 190);
  drawHair(context, artwork, avatar, 'front', propProfile);
  if (prop) drawProp(context, prop, 'front');
  context.restore();
}

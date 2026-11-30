import { hairStyles } from '../../../src/avatars/catalog';
import { defaultAvatar } from '../../../src/avatars/preferences';
import { drawAvatar } from '../../../src/avatars/renderer';
import { context2d, newCanvas } from '../../../src/avatars/sprites';

const stageSize = 512;
const center = stageSize / 2;
export const hats = [
  ['straw', 'Luffy’s straw hat'],
  ['chopper', 'Chopper’s hat'],
  ['ash-cap', 'Ash’s cap'],
  ['urahara-hat', 'Urahara’s hat'],
];

export function createFitLayers(artwork) {
  const head = newCanvas(stageSize, stageSize);
  drawAvatar(head, artwork, { ...defaultAvatar, hair: 'none', eyes: 'round' });

  const hair = newCanvas(stageSize, stageSize);
  context2d(hair).drawImage(artwork.sprites['twin-tails'], ...hairStyles['twin-tails'].rectangle);
  const left = tailOutline(1);
  const right = tailOutline(-1);
  const crownOutline = new Path2D();
  crownOutline.rect(0, 0, stageSize, stageSize);
  crownOutline.addPath(left);
  crownOutline.addPath(right);

  const layers = {
    head,
    hair,
    left: cropHair(hair, left),
    right: cropHair(hair, right),
    crown: cropHair(hair, crownOutline),
  };
  return layers;
}

function tailOutline(side) {
  // Follow the join at the elastic, then the inner contour of the tail.
  const mirror = x => center + (x - center) * side;
  const path = new Path2D();
  path.moveTo(mirror(79), 76);
  path.lineTo(mirror(195), 76);
  path.bezierCurveTo(mirror(193), 108, mirror(154), 129, mirror(151), 155);
  path.bezierCurveTo(mirror(142), 185, mirror(153), 204, mirror(167), 226);
  path.lineTo(mirror(180), 383);
  path.lineTo(mirror(79), 383);
  path.closePath();
  return path;
}

function cropHair(sprite, outline) {
  const layer = newCanvas(stageSize, stageSize);
  const context = context2d(layer);
  context.clip(outline, 'evenodd');
  context.drawImage(sprite, 0, 0);
  return layer;
}

function drawTail(context, tail, design, side) {
  const tieX = center + (design.x - center) * side;
  const sourceTieX = center + (163 - center) * side;
  context.save();
  context.translate(tieX, design.y);
  context.rotate(design.angle * side * Math.PI / 180);
  context.scale(design.width, design.length);
  context.drawImage(tail, -sourceTieX, -130);
  context.restore();
}

function drawTails(context, layers, design) {
  drawTail(context, layers.left, design, 1);
  drawTail(context, layers.right, design, -1);
}

function drawHat(context, hat, side) {
  const [x, y, width, height] = hat.rectangle;
  context.save();
  context.translate(x, y);
  context.scale(width, height);
  context.clip(hat[side], 'evenodd');
  context.drawImage(hat.sprite, 0, 0, 1, 1);
  context.restore();
}

function drawFringe(context, crown, profile) {
  const [left, top, width, height] = profile.rectangle;
  const { points } = profile.curves[0];
  const brim = top + height * points[Math.floor(points.length / 2)][1];

  // Only the central fringe is tucked. The tails keep their intact silhouette behind the head.
  context.save();
  context.beginPath();
  context.rect(left + width * 0.10, brim + 1, width * 0.80, stageSize - brim);
  context.clip();
  context.drawImage(crown, 0, 0);
  context.restore();
}

function beginFitFrame(canvas) {
  const context = context2d(canvas);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.save();
  // Use the creator's fixed framing for like-for-like comparison across all hats.
  context.scale(canvas.width / 448, canvas.height / 448);
  context.translate(-32, -8);
  return context;
}

export function renderFit(canvas, hat, profile, layers, design) {
  const context = beginFitFrame(canvas);
  if (!design.inFront) drawTails(context, layers, design);
  drawHat(context, hat, 'rear');
  context.drawImage(layers.head, 0, 0);
  drawFringe(context, layers.crown, profile);
  // Tucked strands sit against the temples. The brim still covers their roots.
  if (design.inFront) drawTails(context, layers, design);
  drawHat(context, hat, 'front');
  context.restore();
}

export function renderHatBetweenTails(canvas, hat, layers) {
  const context = beginFitFrame(canvas);
  drawHat(context, hat, 'rear');
  context.drawImage(layers.head, 0, 0);
  context.drawImage(layers.hair, 0, 0);
  drawHat(context, hat, 'front');
  context.restore();
}

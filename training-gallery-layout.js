/* Shared CSS-pixel geometry for the WebGL and native-image renderers. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const wideMoves = [
  [[22, 12], [10, -6], [12, 8], [-12, 12]],
  [[-12, 8], [-20, 14], [10, 10], [-8, 0]],
  [[-10, -8], [10, -6], [-22, -12], [-16, 10]],
  [[-12, -8], [10, -6], [16, 8], [22, -12]]
];
const narrowMoves = [
  [[2, 12], [4, -16], [-4, 8], [0, 12]],
  [[-2, -10], [-2, 14], [0, 8], [0, 16]],
  [[-2, -8], [4, -12], [12, -10], [2, -16]],
  [[-2, -8], [4, -16], [-2, 12], [-14, 0]]
];

export function trainingLayout(photos, viewport, active = 0) {
  const width = Math.max(240, viewport);
  const narrow = width < 600;
  const wide = width >= 760;
  const pairRatio = photos[0].width / photos[0].height + photos[1].width / photos[1].height;
  const photoHeight = wide ? 150 : Math.min(120, (width - 40) / pairRatio);
  const widths = photos.map(photo => photoHeight * photo.width / photo.height);
  const ratio = photoHeight / 120;
  let bases;
  let height;
  if (wide) {
    const extent = Math.min(width, 1440);
    const spread = (extent - 768) / 672;
    const inset = (width - extent) / 2;
    bases = [
      [inset + 32 + 218 * spread, 54],
      [inset + 557 + 383 * spread, 22],
      [inset + 449 + 381 * spread, 280],
      [inset + 146 + 354 * spread, 346]
    ];
    height = 540;
  } else if (narrow) {
    bases = [
      [16, 36 * ratio],
      [width - 16 - widths[1], 74 * ratio],
      [24, 376 * ratio],
      [width - 16 - widths[3], 224 * ratio]
    ];
    height = Math.ceil(544 * ratio + 16);
  } else {
    bases = [[32, 54], [width - 144, 22], [width - 260, 268], [56, 332]];
    height = 508;
  }
  const moves = narrow ? narrowMoves[active] : wideMoves[active];
  return {
    width, height, photoHeight,
    frames: photos.map((photo, index) => ({
      x: clamp(bases[index][0] + moves[index][0], 12, width - widths[index] - 12),
      y: clamp(bases[index][1] + moves[index][1] * (narrow ? ratio : 1), 12, height - photoHeight - 32),
      z: index === active ? 90 : [24, 8, 36, 16][index],
      width: widths[index], height: photoHeight
    }))
  };
}

export function interpolateFrames(from, to, progress, active, duration = 640) {
  return to.map((target, index) => {
    const delay = index === active ? 75 : index * 20;
    const t = clamp((progress * duration - delay) / (duration - delay), 0, 1);
    const eased = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return {
      ...target,
      x: from[index].x + (target.x - from[index].x) * eased,
      y: from[index].y + (target.y - from[index].y) * eased,
      z: from[index].z + (target.z - from[index].z) * eased
    };
  });
}

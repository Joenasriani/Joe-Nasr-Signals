/* Shared CSS-pixel world. Selection never changes a photograph's dimensions. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const rhythm = [0, 10, -7, 5, -10, 8, -3, 12, -5, 3, -8, 6];

export function trainingLayout(photos, viewport) {
  const width = Math.max(240, viewport);
  const narrow = width < 600;
  const maximumRatio = Math.max(...photos.map(photo => photo.width / photo.height));
  const photoHeight = Math.min(width >= 760 ? 150 : 120, (width - 32) / maximumRatio);
  const courses = narrow ? 3 : 2;
  const gap = narrow ? 23 : 27;
  const verticalGap = narrow ? 43 : 48;
  const edge = narrow ? 20 : 30;
  const starts = narrow ? [edge, edge + 28, edge + 9] : [edge, edge + 58];
  const cursors = starts.slice();
  const courseCounts = Array(courses).fill(0);
  const frames = photos.map((photo, index) => {
    // Fill the next open space, preserving sequence without aligned columns.
    let course = 0;
    for (let candidate = 1; candidate < courses; candidate += 1) {
      if (cursors[candidate] < cursors[course]) course = candidate;
    }
    const photoWidth = photoHeight * photo.width / photo.height;
    const beat = courseCounts[course]++;
    const x = cursors[course];
    const y = 27 + course * (photoHeight + verticalGap) + rhythm[(beat * 3 + course * 4) % rhythm.length];
    cursors[course] += photoWidth + gap + [0, 7, -3, 4][beat % 4];
    return { x, y, z: 12 + course * 8, width: photoWidth, height: photoHeight, course, index };
  });
  const worldWidth = Math.max(width, ...frames.map(frame => frame.x + frame.width + edge + 22));
  const height = 27 + courses * photoHeight + (courses - 1) * verticalGap + 47;
  return { width, height, worldWidth, maxOffset: Math.max(0, worldWidth - width), photoHeight, courses, frames };
}

export function focusFrames(layout, active) {
  const selected = layout.frames[active];
  const center = selected.x + selected.width / 2;
  return layout.frames.map((frame, index) => {
    if (index === active) return { ...frame, z: 90 };
    const delta = frame.x + frame.width / 2 - center;
    const proximity = Math.exp(-Math.abs(delta) / 290);
    const sameCourse = frame.course === selected.course;
    const displacement = Math.sign(delta) * proximity * (sameCourse ? 18 : 8);
    return { ...frame, x: Math.max(12, frame.x + displacement) };
  });
}

export function selectionOffset(layout, frames, active, current) {
  const frame = frames[active];
  const padding = Math.min(26, layout.width * .06);
  if (frame.x >= current + padding && frame.x + frame.width <= current + layout.width - padding) {
    return clamp(current, 0, layout.maxOffset);
  }
  return clamp(frame.x + frame.width / 2 - layout.width / 2, 0, layout.maxOffset);
}

export function nearestFrame(frames, offset, viewport, preferredCourse = 0) {
  const center = offset + viewport / 2;
  let closest = 0;
  let score = Infinity;
  frames.forEach((frame, index) => {
    const distance = Math.abs(frame.x + frame.width / 2 - center) + (frame.course === preferredCourse ? 0 : 22);
    if (distance < score) { score = distance; closest = index; }
  });
  return closest;
}

export function interpolateFrames(from, to, progress, active, duration = 440) {
  return to.map((target, index) => {
    const delay = Math.min(55, Math.abs(index - active) * 8);
    const t = clamp((progress * duration - delay) / Math.max(1, duration - delay), 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    return {
      ...target,
      x: from[index].x + (target.x - from[index].x) * eased,
      y: from[index].y + (target.y - from[index].y) * eased
    };
  });
}

// The option bar shows favourites first and leaves out removed options, so a
// position in the bar isn't a position in the full list. Find the option itself.
const same = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a.id || b.id) return a.id === b.id;
  return ['title', 'prompt', 'text'].some((key) => a[key] && a[key] === b[key]);
};

/** Position in `all` of the option shown at `index` in `shown`, or -1. */
export function positionInFullList(all, shown, index) {
  const option = shown?.[index];
  return option === undefined ? -1 : (all || []).findIndex((o) => same(o, option));
}

/**
 * The full-list position one step along from the current choice, in the order shown.
 * With nothing chosen yet, forward starts at the first option and back at the last.
 * @returns {number} -1 when there is nothing to step to
 */
export function stepPosition(fullList = [], shownList = [], chosen, by) {
  if (!shownList.length) return -1;
  const place = chosen === undefined ? -1 : shownList.findIndex((_, i) => positionInFullList(fullList, shownList, i) === chosen);
  const next = place < 0 ? (by > 0 ? 0 : shownList.length - 1) : (place + by + shownList.length) % shownList.length;
  return positionInFullList(fullList, shownList, next);
}

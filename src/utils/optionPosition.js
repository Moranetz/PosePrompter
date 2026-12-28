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

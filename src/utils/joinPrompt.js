// Phrases are written on their own, and many have no closing mark. Joined with
// a space alone they ran into each other, so those get a full stop.
export function joinPrompt(parts) {
  return parts
    .map(part => String(part ?? '').trim())
    .filter(Boolean)
    .map(part => (/[.,;:!?]$/.test(part) ? part : `${part}.`))
    .join(' ');
}

// The prompt someone is building, kept for this browser tab so that opening the image page,
// going back or reloading doesn't empty it.
const KEY = 'workingPrompt';

export function readWorkingPrompt() {
  try {
    // A shared link opens the shared set, so an older prompt must not sit under it.
    if (new URLSearchParams(window.location.search).get('set')) return {};
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

export function saveWorkingPrompt(prompt) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(prompt));
  } catch {
    // Storage is full or blocked. The page still works, it just won't remember.
  }
}

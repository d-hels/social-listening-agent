// Saves the reviewer's work in this browser, so it survives a page reload.

const KEY = 'social-listening'

export function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    console.warn('Could not save: browser storage is full or blocked.')
  }
}

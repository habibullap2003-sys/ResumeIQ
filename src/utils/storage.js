export function readStorage(key, fallback) {
  try {
    const value = window.localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch (error) {
    console.error(`Unable to read "${key}" from browser storage.`, error)
    return fallback
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.error(`Unable to save "${key}" to browser storage.`, error)
    return false
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key)
    return true
  } catch (error) {
    console.error(`Unable to remove "${key}" from browser storage.`, error)
    return false
  }
}

export function readSessionStorage(key, fallback) {
  try {
    const value = window.sessionStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch (error) {
    console.error(`Unable to read session "${key}" from browser storage.`, error)
    return fallback
  }
}

export function writeSessionStorage(key, value) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.error(`Unable to save session "${key}" to browser storage.`, error)
    return false
  }
}

export function removeSessionStorage(key) {
  try {
    window.sessionStorage.removeItem(key)
    return true
  } catch (error) {
    console.error(`Unable to remove session "${key}" from browser storage.`, error)
    return false
  }
}

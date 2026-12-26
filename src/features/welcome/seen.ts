const KEY = 'gymfishes:novidades'
/** The release it tells about: a new one here shows the next news once. */
const VERSION = '2'

/** The welcome was already seen on this phone. Not synced on purpose. */
export function isWelcomed(): boolean {
  try {
    return localStorage.getItem(KEY) === VERSION
  } catch {
    return false
  }
}

export function rememberWelcome(): void {
  try {
    localStorage.setItem(KEY, VERSION)
  } catch {
    // storage blocked (private mode): it comes again on the next open, which is harmless
  }
}

// The theme for what lives outside React: what `<html data-theme>` says, and when it changes.
import { readStoredTheme } from '@/features/theme/theme'
import { isThemeId, type ThemeId } from '@/features/theme/themes'

export function themeNow(): ThemeId {
  const id = document.documentElement.dataset.theme
  return id !== undefined && isThemeId(id) ? id : readStoredTheme()
}

export function onTheme(f: () => void): () => void {
  const watch = new MutationObserver(f)
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => watch.disconnect()
}

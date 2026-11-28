import { useSyncExternalStore } from 'react'
import { liveQuery } from 'dexie'
import { DEFAULT_PREFERENCES, resolveTheme, type Preferences } from './preferences'
import { readSettings } from './storage'

let preferences = DEFAULT_PREFERENCES
const listeners = new Set<() => void>()
const system = window.matchMedia('(prefers-color-scheme: dark)')
function applyTheme() { document.documentElement.dataset.theme = resolveTheme(preferences.theme, system.matches) }
function emit() { applyTheme(); listeners.forEach(listener => listener()) }

applyTheme()
system.addEventListener('change', emit)

function applyPreferences(values: Preferences) { preferences = values; emit() }

export async function initializeSettings() {
  applyPreferences(await readSettings())
  liveQuery(() => readSettings()).subscribe({ next: applyPreferences })
}
export { updateSettings } from './storage'
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export function useSettings() { return useSyncExternalStore(subscribe, () => preferences) }
export function useResolvedTheme() { return useSyncExternalStore(subscribe, () => resolveTheme(preferences.theme, system.matches)) }

const options = [{ value: 'auto', label: 'Automatique' }]
const listeners = new Set<() => void>()
let preview = 'auto'

export function registerSeasonalPreview(value: string, label: string) { options.push({ value, label }) }
export function seasonalPreviewOptions(): readonly { value: string; label: string }[] { return options }
export function getSeasonalPreview() { return preview }

export function subscribeSeasonalPreview(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function setSeasonalPreview(value: string) {
  if (preview === value) return
  preview = value
  listeners.forEach(listener => listener())
}

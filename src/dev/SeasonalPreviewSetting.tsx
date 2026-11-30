import { useSyncExternalStore } from 'react'
import { SettingsSelect } from '../components/SettingsSelect'
import { getSeasonalPreview, seasonalPreviewOptions, setSeasonalPreview, subscribeSeasonalPreview } from './seasonalPreview'

export function SeasonalPreviewSetting() {
  const value = useSyncExternalStore(subscribeSeasonalPreview, getSeasonalPreview)
  const options = seasonalPreviewOptions()
  if (options.length < 2) return null

  return <div className="settings-preference-block">
    <div className="settings-preference-row">
      <label className="settings-preference-label" htmlFor="seasonal-preview">Effet saisonnier</label>
      <SettingsSelect id="seasonal-preview" label="Effet saisonnier" options={options} value={value} onChange={setSeasonalPreview} />
    </div>
  </div>
}

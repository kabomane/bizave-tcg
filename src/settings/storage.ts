import { db } from '../storage/database'
import { assertAccountActive } from '../storage/accountGuard'
import { DEFAULT_PREFERENCES, parsePreferences, type Preferences } from './preferences'

export async function readSettings(database = db) {
  return (await database.preferences.get('local'))?.values ?? DEFAULT_PREFERENCES
}

export async function updateSettings(patch: Partial<Preferences>, database = db) {
  try {
    await database.transaction('rw', [database.preferences, database.collectionMemory, database.accountState], async () => {
      await assertAccountActive(database)
      const values = parsePreferences(JSON.stringify({ ...await readSettings(database), ...patch }))
      await database.preferences.put({ id: 'local', values })
      if (patch.rememberCollections === false) await database.collectionMemory.clear()
    })
  } catch {
    throw new Error('Impossible de mémoriser les options. Autorisez le stockage du navigateur puis réessayez.')
  }
}

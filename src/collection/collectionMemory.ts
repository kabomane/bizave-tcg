import { db } from '../storage/database'
import { assertAccountActive } from '../storage/accountGuard'
import { readSettings } from '../settings/storage'
import type { VerifiedCollection } from './collectionCrypto'
import { COLLECTION_LIMITS } from './snapshotCodec'

export const FUTURE_COLLECTION_SECONDS = 24 * 60 * 60
export type CollectionMemory = { senderId: string; code: string; savedAt: number }
export type MemoryDecision = 'new' | 'identical' | 'newer' | 'older' | 'sameTime' | 'invalid'
const storageError = () => new Error('Collection consultable, mais impossible de la mémoriser sur cet appareil.')

export async function readCollectionMemory(senderId: string, database = db): Promise<CollectionMemory | null> {
  let row: CollectionMemory | undefined
  try { row = await database.collectionMemory.get(senderId) } catch { throw storageError() }
  if (!row) return null
  if (typeof row.code !== 'string' || row.code.length > COLLECTION_LIMITS.text || !Number.isSafeInteger(row.savedAt) || row.savedAt < 0) throw new Error('La collection mémorisée est illisible. Vous pouvez l’oublier puis en recevoir une nouvelle.')
  return row
}

export async function forgetCollection(senderId: string, database = db) {
  try { await database.collectionMemory.delete(senderId) }
  catch { throw new Error('Impossible d’effacer la collection mémorisée. Réessayez.') }
}

/** Call only with a verified snapshot after resolving replacement/future-date confirmation. */
export async function saveCollectionMemory(snapshot: VerifiedCollection, database = db) {
  const row = { senderId: snapshot.senderId, code: snapshot.code, savedAt: Date.now() }
  try {
    return await database.transaction('rw', [database.collectionMemory, database.friends, database.preferences, database.accountState], async () => {
      await assertAccountActive(database)
      if (!(await readSettings(database)).rememberCollections) return false
      if (!await database.friends.get(row.senderId)) throw storageError()
      const others = await database.collectionMemory.filter(saved => saved.senderId !== row.senderId).toArray()
      const bytes = 2 * others.reduce((length, saved) => length + JSON.stringify(saved).length, JSON.stringify(row).length)
      if (others.length >= 50 || bytes > 1024 * 1024) throw storageError()
      await database.collectionMemory.put(row)
      return true
    })
  } catch { throw storageError() }
}

import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { base62 } from '../encoding/base62'
import { createContactCode, generateIdentity, parseContactCode } from '../exchanges/crypto'
import { BizaveDatabase } from '../storage/database'
import { signCollection, verifyCollection, memoryDecision } from './collectionCrypto'
import { forgetCollection, readCollectionMemory, saveCollectionMemory } from './collectionMemory'
import { DEFAULT_PREFERENCES, parsePreferences } from '../settings/preferences'
import { updateSettings } from '../settings/storage'
import fixture from './fixtures/snapshot-v3.json'

let database: BizaveDatabase
beforeEach(() => { database = new BizaveDatabase(`collection-memory-${crypto.randomUUID()}`) })
afterEach(async () => { await database.delete() })

it.each(fixture.vectors)('rouvre une mémoire Base62 signée de mode $mode sans réécriture', async vector => {
  const friend = await parseContactCode('FR3.' + base62(new TextEncoder().encode(JSON.stringify({ version: 2, playerUuid: fixture.senderId, signingPublicJwk: fixture.publicJwk }))))
  const saved = { senderId: fixture.senderId, code: vector.code, savedAt: 1 }
  await database.collectionMemory.put(saved)
  const snapshot = await verifyCollection((await readCollectionMemory(fixture.senderId, database))!.code, [friend])
  expect(snapshot.variants).toEqual(fixture.expected)
  expect(await memoryDecision(snapshot, [friend], database)).toBe('identical')
  expect(await readCollectionMemory(fixture.senderId, database)).toEqual(saved)
})

it('désactive par défaut et accepte les préférences de sauvegarde partielles', () => {
  expect(DEFAULT_PREFERENCES.rememberCollections).toBe(false)
  expect(parsePreferences('{"theme":"dark"}').rememberCollections).toBe(false)
  expect(parsePreferences('{"rememberCollections":true}').rememberCollections).toBe(true)
  expect(parsePreferences('{"rememberCollections":"true"}').rememberCollections).toBe(false)
})

it('compare les instantanés revérifiés et refuse de mémoriser si la préférence est désactivée', async () => {
  const identity = await generateIdentity(), friend = await parseContactCode(createContactCode(identity))
  await database.friends.put(friend)
  const snapshot = await verifyCollection(await signCollection(identity, [], 100), [friend])
  expect(await saveCollectionMemory(snapshot, database)).toBe(false)
  expect(await memoryDecision(snapshot, [friend], database)).toBe('new')
  await updateSettings({ rememberCollections: true }, database)
  expect(await saveCollectionMemory(snapshot, database)).toBe(true)
  const saved = (await readCollectionMemory(identity.playerUuid, database))!
  expect(saved.code).toBe(snapshot.code)
  expect(await memoryDecision(snapshot, [friend], database)).toBe('identical')
  expect(await readCollectionMemory(identity.playerUuid, database)).toEqual(saved)
  const sameContent = await verifyCollection(await signCollection(identity, [], 100), [friend])
  expect(await memoryDecision(sameContent, [friend], database)).toBe('identical')
  for (const [issuedAt, expected] of [[99, 'older'], [101, 'newer'], [100, 'sameTime']] as const) {
    const variants = issuedAt === 100 ? [{ cardId: 't-classique', finish: 'normal' as const, artVariant: 'standard' as const, quantity: 1, favorite: false }] : []
    const other = await verifyCollection(await signCollection(identity, variants, issuedAt), [friend])
    expect(await memoryDecision(other, [friend], database)).toBe(expected)
  }
  await database.collectionMemory.update(identity.playerUuid, { code: 'CL3.invalid' })
  expect(await memoryDecision(snapshot, [friend], database)).toBe('invalid')
  await database.collectionMemory.update(identity.playerUuid, { savedAt: -1 })
  await expect(readCollectionMemory(identity.playerUuid, database)).rejects.toThrow('illisible')
})

it('limite à 50 amis et 1 Mio sans effacer une autre collection', async () => {
  const identity = await generateIdentity(), friend = await parseContactCode(createContactCode(identity))
  await database.friends.put(friend)
  await updateSettings({ rememberCollections: true }, database)
  const snapshot = await verifyCollection(await signCollection(identity, [], 100), [friend])
  await database.collectionMemory.bulkPut(Array.from({ length: 50 }, (_, i) => ({ senderId: String(i), code: 'x', savedAt: 1 })))
  await expect(saveCollectionMemory(snapshot, database)).rejects.toThrow('impossible')
  expect(await database.collectionMemory.count()).toBe(50)
  await database.collectionMemory.clear()
  await database.collectionMemory.put({ senderId: 'other', code: 'x'.repeat(524288), savedAt: 1 })
  await expect(saveCollectionMemory(snapshot, database)).rejects.toThrow('impossible')
  expect(await database.collectionMemory.get('other')).toBeDefined()
  await forgetCollection('other', database)
  await saveCollectionMemory(snapshot, database)
  await forgetCollection(snapshot.senderId, database)
  expect(await readCollectionMemory(snapshot.senderId, database)).toBeNull()
  await saveCollectionMemory(snapshot, database)
  await updateSettings({ rememberCollections: false }, database)
  expect(await database.collectionMemory.count()).toBe(0)
})

it('signale les échecs de lecture, écriture et effacement', async () => {
  const snapshot = { code: 'CL2.AAAA', senderId: '1234-56-78', issuedAt: 1, variants: [] }
  vi.spyOn(database, 'transaction').mockRejectedValueOnce(new Error('quota'))
  await expect(saveCollectionMemory(snapshot, database)).rejects.toThrow('impossible')
  vi.spyOn(database.collectionMemory, 'get').mockRejectedValueOnce(new Error('blocked'))
  await expect(readCollectionMemory(snapshot.senderId, database)).rejects.toThrow('impossible')
  vi.spyOn(database.collectionMemory, 'delete').mockRejectedValueOnce(new Error('blocked'))
  await expect(forgetCollection(snapshot.senderId, database)).rejects.toThrow('Impossible')
})

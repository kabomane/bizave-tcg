import { afterEach, beforeEach, expect, it } from 'vitest'
import { BizaveDatabase } from '../storage/database'
import { initializeDatabase } from '../storage/services'
import { deleteAccount, exportSave, importSave } from '../storage/saveTransfer'
import { ensureInstallation } from '../storage/installation'
import { addContact, ensureIdentity, ownContact, removeFriend } from '../exchanges/services'
import { uuid } from '../game/engine'
import { DEFAULT_PREFERENCES } from '../settings/preferences'
import { readSettings, updateSettings } from '../settings/storage'

let source: BizaveDatabase, target: BizaveDatabase
beforeEach(async () => {
  source = new BizaveDatabase('collection-lifecycle-' + uuid()); target = new BizaveDatabase('collection-target-' + uuid())
  await Promise.all([initializeDatabase(source), initializeDatabase(target)])
  await Promise.all([ensureIdentity(source), ensureIdentity(target)])
})
afterEach(async () => { await Promise.all([source.delete(), target.delete()]) })
async function seedMemory(database: BizaveDatabase, senderId = '1234-56-78') {
  await database.collectionMemory.put({ senderId, code: 'signed-code-test', savedAt: 1 })
}
it('retirer un contact ne supprime que sa propre mémoire', async () => {
  const friend = await addContact(await ownContact(target), 'Ami', source)
  await seedMemory(source, friend.playerUuid); await seedMemory(source, 'other')
  await removeFriend(friend.playerUuid, source)
  expect(await source.collectionMemory.get(friend.playerUuid)).toBeUndefined()
  expect((await source.collectionMemory.get('other'))?.code).toBe('signed-code-test')
})
it('supprimer le compte purge les mémoires et les préférences locales', async () => {
  await updateSettings({ theme: 'dark' }, source)
  await seedMemory(source)
  await deleteAccount(source)
  expect(await source.collectionMemory.count()).toBe(0)
  expect(await readSettings(source)).toEqual(DEFAULT_PREFERENCES)
})
it('exporter puis remplacer une partie purge les mémoires sans les inclure dans le fichier', async () => {
  await seedMemory(source)
  const contents = await exportSave((await ensureInstallation(target)).installationId, DEFAULT_PREFERENCES, source)
  expect(await source.collectionMemory.count()).toBe(0)
  expect(contents).not.toContain('signed-code-test')
  await seedMemory(target)
  await importSave(contents, target)
  expect(await target.collectionMemory.count()).toBe(0)
})

import { expect, test } from '@playwright/test'
import { UPDATE_NOTE } from '../src/data/update'
import gifts from '../src/data/gift-codes.json' with { type: 'json' }
import { hashGiftCode } from '../src/gifts/format'
import { expandSettings } from './settings-helpers'

test('le cadeau annoncé offre quatre Snow Battle une fois et chaque booster révèle une carte permanente', async ({ page }) => {
  const [, code] = UPDATE_NOTE.split('\n\n')
  expect(code).toMatch(/^[A-Z2-9]{4}(?:-[A-Z2-9]{4}){3}$/)
  const hash = await hashGiftCode(code)
  const gift = gifts.find(item => item.codeHash === hash)!
  expect(gift.reward).toEqual({ type: 'booster', boosterId: 'snow-battle-2026', quantity: 4 })
  expect(gift.expiresAt).toBe('2027-01-01T00:00:00')
  await page.clock.install({ time: gift.issuedAt + 1 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/parametres')
  await expandSettings(page, 'gifts')
  const input = page.getByRole('textbox', { name: 'Code cadeau', exact: true })
  await input.fill(code)
  await page.getByRole('button', { name: 'Utiliser', exact: true }).click()
  await expect(page.locator('#gift-note')).toHaveText('4 boosters Snow Battle ajoutés à vos boosters.')
  await input.fill(code)
  await page.getByRole('button', { name: 'Utiliser', exact: true }).click()
  await expect(page.locator('#gift-note')).toContainText('déjà été utilisé')
  await page.goto('/')
  await page.locator('.booster-carousel-track').press('End')
  await expect(page.getByLabel('4 boosters achetés')).toBeVisible()
  await page.getByRole('button', { name: 'Ouvrir le booster Snow Battle', exact: true }).click()
  await page.getByRole('button', { name: 'Révéler la carte', exact: true }).click()
  await page.getByRole('button', { name: /Voir le récapitulatif$/ }).click()
  await expect(page.getByRole('heading', { name: 'Dans votre collection.' })).toBeVisible()
  await expect(page.locator('.recap-grid .card')).toHaveCount(1)
})

test('une échéance de code à minuit suit le fuseau du joueur', async ({ browser, baseURL }) => {
  for (const [timezoneId, usableAt, cutoff] of [
    ['Europe/Paris', '2026-11-29T22:59:59Z', '2026-11-29T23:00:00Z'],
    ['America/Toronto', '2026-11-29T23:00:00Z', '2026-11-30T05:00:00Z'],
  ]) {
    const context = await browser.newContext({ timezoneId, baseURL })
    try {
      const page = await context.newPage()
      await page.clock.setFixedTime(new Date(usableAt))
      await page.goto('/parametres')
      await expandSettings(page, 'gifts')
      const input = page.getByRole('textbox', { name: 'Code cadeau', exact: true })
      const submit = page.getByRole('button', { name: 'Utiliser', exact: true })
      await input.fill('9WVA-5G7Q-H3UG-PCHA')
      await submit.click()
      await expect(page.locator('#gift-note')).toHaveText('1 booster Hunger Games ajouté à vos boosters.')
      await page.clock.setFixedTime(new Date(cutoff))
      await input.fill('9WVA-5G7Q-H3UG-PCHA')
      await submit.click()
      await expect(page.locator('#gift-note')).toHaveText('Ce code cadeau a expiré.')
    } finally { await context.close() }
  }
})

test('les anciens codes cadeaux sont retirés et ne créditent plus rien', async ({ page }) => {
  await page.goto('/parametres')
  const result = await page.evaluate(async () => {
    const servicePath = '/src/gifts/services.ts', dbPath = '/src/storage/database.ts'
    const { redeemGiftCode } = await import(servicePath), { db } = await import(dbPath)
    const before = await db.player.get('local')
    let error = ''
    try { await redeemGiftCode('DEE5-AVCY-8L4W-JL7A') } catch (e) { error = (e as Error).message }
    return { error, before, after: await db.player.get('local'), used: await db.usedGiftCodes.count() }
  })
  expect(result.error).toBe('Ce code cadeau est invalide.')
  expect(result.after).toEqual(result.before)
  expect(result.used).toBe(0)
})

import { expect, test } from '@playwright/test'

test.use({ timezoneId: 'Europe/Paris' })

for (const [timezoneId, midnight] of [['Europe/Paris', '2026-11-30T23:00:00Z'], ['America/Toronto', '2026-12-01T05:00:00Z']] as const) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId })
    test('bascule la boutique à minuit et affiche le booster événement en troisième', async ({ page }) => {
      const cutoff = Date.parse(midnight)
      await page.clock.install({ time: cutoff - 60_000 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/boutique')
      await expect(page.getByRole('button', { name: 'Acheter Anima Isekai pour 50 fragments', exact: true })).toBeVisible()
      await expect(page.locator('.permanent-grid [data-booster="anima-isekai"]')).toHaveAttribute('aria-label', 'Booster Anima Isekai, 220 cartes')
      const hungerGames = page.getByRole('button', { name: 'Acheter Hunger Games pour 30 fragments', exact: true })
      const christmas = page.getByRole('button', { name: 'Acheter merry xmas pour 15 fragments', exact: true })
      const snow = page.getByRole('button', { name: 'Acheter Snow Battle pour 30 fragments', exact: true })
      await page.clock.pauseAt(cutoff - 1)
      await expect(hungerGames).toBeVisible()
      await expect(page.getByRole('region', { name: 'Événement Hunger Games', exact: true }).getByRole('heading')).toHaveText('Événement Hunger Games · Jusqu’au 30 novembre à 23h59')
      await expect(christmas).toHaveCount(0)
      await expect(snow).toHaveCount(0)
      await page.clock.runFor(1)
      await expect(hungerGames).toHaveCount(0)
      await expect(christmas).toBeVisible()
      await expect(snow).toBeVisible()
      await expect(page.getByRole('button', { name: /Acheter Nouvel An/ })).toHaveCount(0)
      await page.clock.resume()
      await page.getByRole('link', { name: 'Vos boosters', exact: true }).click()
      const track = page.locator('.phantom-home .booster-carousel-track')
      await expect(track.locator('.booster-carousel-slide').nth(2).locator('[data-booster]')).toHaveAttribute('data-booster', 'christmas-gift')
      await expect(track.locator('.booster-carousel-slide').nth(3).locator('[data-booster]')).toHaveAttribute('data-booster', 'snow-battle-2026')
      const next = page.getByRole('button', { name: 'Booster suivant', exact: true })
      await next.click()
      await expect(page.getByRole('button', { name: 'Ouvrir le booster Anima Isekai', exact: true })).toBeEnabled()
      await next.click()
      await expect(page.getByRole('button', { name: 'Ouvrir le booster merry xmas', exact: true })).toBeDisabled()
      await expect(page.getByText('0 en stock', { exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Taux de drop', exact: true }).click()
      const rates = page.getByRole('dialog', { name: 'Taux de drop', exact: true })
      await expect(rates.locator('.booster-carousel-slide[aria-hidden="false"] dd')).toHaveText(['30 %', '25 %', '20 %', '15 %', '10 %'])
    })
  })
}

for (const [title, midnight, starts] of [['ouvre', '2026-12-31T23:00:00Z', true], ['ferme', '2027-01-15T23:00:00Z', false]] as const) {
  test(`Nouvel An ${title} à minuit en boutique`, async ({ page }) => {
    const cutoff = Date.parse(midnight)
    await page.clock.install({ time: cutoff - 60_000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/boutique')
    await expect(page.getByRole('heading', { name: 'Boutique', exact: true })).toBeVisible()
    const offer = page.getByRole('button', { name: 'Acheter Nouvel An pour 30 fragments', exact: true })
    const christmas = page.getByRole('region', { name: 'Événement de Noël', exact: true })
    await page.clock.pauseAt(cutoff - 1)
    await expect(offer).toHaveCount(starts ? 0 : 1)
    if (starts) await expect(christmas.locator('.permanent-tile')).toHaveCount(2)
    await page.clock.runFor(1)
    await expect(offer).toHaveCount(starts ? 1 : 0)
    await expect(christmas).toHaveCount(0)
    if (starts) await expect(page.getByRole('region', { name: 'Événement Nouvel An', exact: true }).getByRole('heading')).toHaveText('Événement Nouvel An · Jusqu’au 15 janvier à 23h59')
  })

  test(`Nouvel An ${title} à minuit dans Vos boosters`, async ({ page }) => {
    const cutoff = Date.parse(midnight)
    await page.clock.install({ time: cutoff - 60_000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Vos boosters' })).toBeVisible()
    const packs = page.locator('.phantom-home .booster-carousel-track')
    const newYear = packs.locator('[data-booster="new-year-2027"]')
    const christmas = packs.locator('[data-booster="christmas-gift"], [data-booster="snow-battle-2026"]')
    await page.clock.pauseAt(cutoff - 1)
    await expect(newYear).toHaveCount(starts ? 0 : 1)
    if (starts) await expect(christmas).toHaveCount(2)
    await page.clock.runFor(1)
    await expect(newYear).toHaveCount(starts ? 1 : 0)
    await expect(christmas).toHaveCount(0)
    if (starts) await expect(packs.locator('.booster-carousel-slide').nth(2).locator('[data-booster]')).toHaveAttribute('data-booster', 'new-year-2027')
  })
}

for (const [id, title, width, date] of [
  ['hunger-games-2026', 'Hunger Games', 1440, '2026-11-30T12:00:00+01:00'],
  ['snow-battle-2026', 'Snow Battle', 1440, '2026-12-12T12:00:00+01:00'],
  ['new-year-2027', 'Nouvel An', 390, '2027-01-15T12:00:00+01:00'],
] as const) {
  test(`${title} : une carte par booster, reprise et collection permanente`, async ({ page }) => {
    test.setTimeout(75_000)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.clock.setFixedTime(new Date(date))
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/boutique')
    const buy = page.getByRole('button', { name: `Acheter ${title} pour 30 fragments`, exact: true })
    await expect(buy).toBeVisible()
    await page.evaluate(async ({ id }) => {
      const path = '/src/storage/database.ts', settingsPath = '/src/settings/useSettings.ts'
      const { db } = await import(path), { updateSettings } = await import(settingsPath)
      await db.player.update('local', { fragments: 30 })
      await updateSettings({ selectedBoosterId: id })
    }, { id })
    await buy.click()
    await expect(page.getByRole('button', { name: `${title} ajouté`, exact: true })).toBeVisible()
    if (id === 'hunger-games-2026') await page.clock.setFixedTime(new Date('2026-12-01T00:00:00+01:00'))
    await page.goto('/')
    const pack = page.locator(`.phantom-home [data-booster="${id}"]`)
    await expect(pack).toHaveClass(/pack-bloc/)
    await expect(pack.locator('.pack-card-back')).toHaveCount(1)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.getByRole('button', { name: `Ouvrir le booster ${title}`, exact: true }).click()
    await expect(pack).toHaveClass(/pack-tearing/)
    await expect(pack.locator('.pack-card-back')).toHaveCount(1)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Révéler la carte', exact: true }).click()
    const progress = '1 carte révélée sur 1'
    await expect(page.locator('.reveal-progress')).toHaveAttribute('aria-label', progress)
    if (id === 'new-year-2027') await page.clock.setFixedTime(new Date('2027-01-16T00:00:00+01:00'))
    await page.reload()
    await expect(page.locator('.reveal-progress')).toHaveAttribute('aria-label', progress)
    await page.getByRole('button', { name: /Voir le récapitulatif$/ }).click()
    await expect(page.getByText('Dans votre collection.', { exact: true })).toBeVisible()
    await expect(page.locator('.recap-grid .card')).toHaveCount(1)
    await expect(page.getByText('Carte temporaire', { exact: true })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('button', { name: 'Valider', exact: true }).click()
    await page.goto('/collection')
    const actual = await page.evaluate(async () => {
      const path = '/src/storage/database.ts', cardsPath = '/src/data/cards.ts'
      const { db } = await import(path), { cardById } = await import(cardsPath)
      const drops = await db.drops.toArray()
      return { player: await db.player.get('local'), drops: drops.length, eventId: cardById.get(drops[0]?.cardId)?.eventId, discoveries: await db.discoveries.count(), openings: await db.openings.count() }
    })
    expect(actual).toMatchObject({ player: { fragments: 0, freePackStock: 5 }, drops: 1, eventId: id, discoveries: 1, openings: 0 })
    await page.reload()
    await expect(page.locator('.collection-item .card')).toHaveCount(1)
    expect(errors).toEqual([])
  })
}

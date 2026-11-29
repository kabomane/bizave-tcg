import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-12T12:00:00Z'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/boutique')
  await expect(page.locator('.weekly-lucky .primary-button')).toBeVisible()
  await page.evaluate(async () => {
    const path = '/src/storage/database.ts', { db } = await import(path), cardsPath = '/src/data/cards.ts', { cards } = await import(cardsPath)
    const offers = cards.slice(0, 3).map((card: { id: string }, i: number) => ({ id: String(i), cardId: card.id, finish: 'normal', artVariant: 'standard', price: (i + 1) * 100, sold: false }))
    await db.player.update('local', { fragments: 100000 })
    await db.dailyShop.update('current', { cards: offers })
    await db.weeklyShop.update('current', { offers })
  })
})

test('trois rubriques, achat unique du lot et ouverture depuis le stock journalier', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.evaluate(async () => {
    const dbPath = '/src/storage/database.ts', dailyPath = '/src/game/dailyShop.ts', cardsPath = '/src/data/cards.ts'
    const { db } = await import(dbPath), { createDailyShop } = await import(dailyPath), { cards } = await import(cardsPath)
    await db.dailyShop.put(createDailyShop(cards, Date.now(), () => .99))
  })
  const original = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return { daily: await db.dailyShop.get('current'), player: await db.player.get('local') } })
  await expect(page.locator('.shop-tabs a')).toHaveText(['Aujourd’hui', 'Cette semaine', 'Permanents'])
  await expect(page.getByRole('region', { name: 'Boosters permanents', exact: true }).locator('.permanent-tile')).toHaveCount(4)
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: `artifacts/new-shop-${width}.png`, fullPage: true })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Acheter le lot', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Lot acheté', exact: true })).toBeDisabled()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Lot acheté', exact: true })).toBeDisabled()
  await expect(page.getByRole('link', { name: /^Ouvrir le lot/ })).toHaveCount(0)
  await page.getByRole('link', { name: 'Vos boosters', exact: true }).click()
  await page.locator('.phantom-home .booster-carousel-track').press('End')
  await page.getByRole('button', { name: /Ouvrir le booster .*Lot du jour/ }).click()
  await expect(page.getByRole('button', { name: 'Révéler la carte', exact: true })).toBeVisible()
  const actual = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return { daily: await db.dailyShop.get('current'), player: await db.player.get('local'), stock: await db.boosterStock.count(), history: await db.boosterPurchases.count(), drops: await db.drops.count() } })
  expect(actual.daily.bundle.owned).toBe(original.daily.bundle.quantity - 1)
  expect(actual.player.freePackStock).toBe(original.player.freePackStock)
  expect(actual.player.fragments).toBe(100000 - original.daily.bundle.price)
  expect(actual).toMatchObject({ stock: 0, history: 0, drops: 1 })
  expect(errors).toEqual([])
})

test('cartes passives, achat unique et aucun débit pendant le mouvement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const cards = page.locator('#weekly .card-zone'), buy = cards.locator('.shop-buy')
  await expect(buy).toHaveAccessibleName(/pour 100 fragments$/)
  await cards.locator('.booster-carousel-track').scrollIntoViewIfNeeded()
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>('#weekly .card-zone .carousel-next')!.click()
    document.querySelector<HTMLButtonElement>('#weekly .card-zone .shop-buy')!.click()
  })
  await expect(buy).toBeEnabled()
  await expect(buy).toHaveAccessibleName(/pour 200 fragments$/)
  expect(await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return (await db.player.get('local')).fragments })).toBe(100000)
  const card = cards.locator('.booster-carousel-slide[aria-hidden="false"] .card')
  await expect(card).not.toHaveAttribute('role', 'button')
  await card.click(); await expect(page.getByRole('dialog')).toHaveCount(0)
  await buy.click(); await expect(buy).toHaveText('Achetée'); await expect(buy).toBeDisabled()
  await expect(cards.locator('.showcase-card.is-sold')).toHaveCount(1)
  await page.locator('#daily .card-zone .shop-buy').click()
  const actual = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return { player: await db.player.get('local'), drops: await db.drops.count(), discoveries: await db.discoveries.count() } })
  expect(actual.player.fragments).toBe(99700); expect(actual.drops).toBe(2); expect(actual.discoveries).toBe(2)
})

test('une mise à jour en cours de mouvement libère le bouton', async ({ page }) => {
  await page.evaluate(async () => {
    const path = '/src/storage/database.ts', { db } = await import(path)
    document.querySelector<HTMLButtonElement>('#weekly .card-zone .carousel-next')!.click()
    const shop = await db.weeklyShop.get('current')
    await db.weeklyShop.put({ ...shop, offers: shop.offers.map((o: object) => ({ ...o })) })
  })
  await expect(page.locator('#weekly .card-zone .shop-buy')).toBeEnabled()
  await expect(page.locator('#weekly .card-zone .shop-buy')).toHaveAccessibleName(/pour 200 fragments$/)
})

test('reroll des deux boutiques, achat Lucky et renouvellement le lundi', async ({ page }) => {
  const daily = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return await db.dailyShop.get('current') })
  await page.locator('.weekly-lucky .primary-button').click()
  const bonuses = page.getByLabel('Sélection des bonus', { exact: true })
  await bonuses.press('ArrowRight')
  await expect(page.locator('.weekly-bonus .booster-carousel [role="status"]')).toHaveText('Carte fragments, 2 sur 3')
  const bonusButton = page.locator('.bonus-stage > .shop-buy')
  const bonusButtonPosition = () => bonusButton.evaluate(button => {
    const { top, width } = button.getBoundingClientRect()
    return { top: top + window.scrollY, width }
  })
  await expect(bonusButton).toBeEnabled()
  const beforeButton = await bonusButtonPosition()
  await page.getByRole('button', { name: 'Réclamer gratuitement', exact: true }).click()
  await expect(page.getByRole('button', { name: /^\+\d+ fragments$/ })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Réclamée', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Bonus suivant', exact: true }).click()
  await expect(page.locator('.weekly-bonus .booster-carousel [role="status"]')).toHaveText('Reroll, 3 sur 3')
  await expect(bonusButton).toBeEnabled()
  const afterButton = await bonusButtonPosition()
  expect(afterButton.top).toBeCloseTo(beforeButton.top, 0)
  expect(afterButton.width).toBeCloseTo(beforeButton.width, 0)
  await page.getByRole('button', { name: /Reroll · 150/ }).click()
  await expect(page.getByRole('button', { name: 'Déjà utilisé', exact: true })).toBeDisabled()
  const state = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return { daily: await db.dailyShop.get('current'), weekly: await db.weeklyShop.get('current') } })
  expect(state.daily).toMatchObject({ dayStart: daily.dayStart, renewAt: daily.renewAt, rerollCount: 1 })
  expect(state.weekly.priorBoosters[0].owned).toBe(1)
  await page.clock.setFixedTime(new Date('2026-11-16T00:00:00Z'))
  await expect(page.getByRole('heading', { name: 'Bonus du jour · 1 restant' })).toBeVisible()
  await bonuses.press('ArrowRight')
  await expect(page.getByRole('button', { name: 'Réclamer gratuitement', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Bonus suivant', exact: true }).click()
  await expect(page.getByRole('button', { name: /Reroll · 150/ })).toBeEnabled()
})

test('minuit renouvelle le quotidien sans perdre les cartes ni modifier la semaine', async ({ page }) => {
  await page.locator('#daily .card-zone .shop-buy').click()
  await page.getByRole('button', { name: 'Acheter le lot', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Lot acheté', exact: true })).toBeDisabled()
  const before = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return { daily: await db.dailyShop.get('current'), weekly: await db.weeklyShop.get('current') } })
  await page.clock.setFixedTime(new Date(before.daily.renewAt))
  await expect.poll(() => page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return (await db.dailyShop.get('current')).dayStart })).toBe(before.daily.renewAt)
  await expect(page.getByRole('button', { name: 'Acheter le lot', exact: true })).toBeEnabled()
  const after = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return { daily: await db.dailyShop.get('current'), weekly: await db.weeklyShop.get('current'), drops: await db.drops.count(), rows: await db.dailyShop.count() } })
  expect(after.daily.dayStart).toBe(before.daily.renewAt)
  expect(after.daily.bundle.owned).toBe(0); expect(after.weekly).toEqual(before.weekly)
  expect(after.drops).toBe(1); expect(after.rows).toBe(1)
  await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); await db.dailyShop.update('current', { cards: [] }) })
  await expect(page.locator('#daily .card-zone')).toHaveCount(0)
  await expect(page.locator('.daily-grid')).toHaveClass(/has-no-cards/)
})

test('taux globaux consultables pour chaque édition et les deux vitrines', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Taux de drop', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Taux de drop', exact: true })
  for (const [title, expected] of [['Cartes du jour', ['57 %', '24 %', '12 %', '5 %', '2 %']], ['Vitrine de la semaine', ['30 %', '25 %', '20 %', '13 %', '12 %']], ['legenda completa', ['0 %', '0 %', '0 %', '0 %', '100 %']]] as const) {
    await dialog.getByRole('button', { name: title, exact: true }).click()
    await expect(dialog.locator('.booster-carousel-slide[aria-hidden="false"] dd')).toHaveText([...expected])
  }
  const current = dialog.locator('.booster-carousel-slide[aria-hidden="false"]')
  await dialog.getByRole('button', { name: 'Catégorie suivante', exact: true }).click()
  await expect(current.locator('h2')).toHaveText('Finition')
  await expect(current.locator('dd')).toHaveText(['81 %', '15 %', '4 %'])
  await dialog.locator('.booster-carousel-track').press('End')
  await expect(current.locator('h2')).toHaveText('Illustration')
  await expect(current.locator('dd')).toHaveText(['92 %', '8 %'])
  const bounds = await dialog.boundingBox()
  expect(bounds!.width).toBe(390)
  expect(bounds!.height).toBe(844)
  await dialog.locator('.booster-carousel-track').press('Home')
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    expect(await dialog.evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true)
    const lastRate = await current.locator('dd').last().boundingBox()
    expect(lastRate!.y + lastRate!.height).toBeLessThanOrEqual(height)
  }
  await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Taux de drop', exact: true })).toBeFocused()
})

test('Noël actif reste achetable et ses cartes restent temporaires', async ({ page }) => {
  await page.evaluate(async () => { const path = '/src/settings/useSettings.ts'; await (await import(path)).updateSettings({ devEventAlwaysActive: true }) })
  const buy = page.getByRole('button', { name: 'Acheter merry xmas pour 30 fragments', exact: true })
  await expect(buy).toBeVisible()
  await buy.click()
  const purchased = page.getByRole('button', { name: 'merry xmas ajouté', exact: true })
  await expect(purchased).toBeEnabled()
  const check = purchased.locator('.shop-purchase-check')
  await check.evaluate(element => element.setAttribute('data-first-purchase', 'true'))
  await purchased.click()
  await expect.poll(() => page.evaluate(async () => {
    const path = '/src/storage/database.ts', { db } = await import(path)
    return { quantity: (await db.boosterStock.get('christmas-gift'))?.quantity, fragments: (await db.player.get('local'))?.fragments }
  })).toEqual({ quantity: 2, fragments: 99_940 })
  await expect(check).toHaveCount(1)
  await expect(purchased.locator('[data-first-purchase]')).toHaveCount(0)
  await page.getByRole('link', { name: 'Vos boosters', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Ouvrir le booster Memory Frame', exact: true })).toBeVisible()
  await page.locator('.phantom-home .booster-carousel-track').press('End')
  await page.getByRole('button', { name: 'Ouvrir le booster merry xmas', exact: true }).click()
  await page.getByRole('button', { name: 'Révéler la carte', exact: true }).click()
  await page.getByRole('button', { name: /Voir le récapitulatif$/ }).click()
  await expect(page.getByText('Carte temporaire', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Fermer', exact: true }).click()
  expect(await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return await db.drops.count() })).toBe(0)
})

test('le lot du jour ferme deux minutes avant minuit, les cartes restent achetables', async ({ page }) => {
  const renewAt = await page.evaluate(async () => { const path = '/src/storage/database.ts', { db } = await import(path); return (await db.dailyShop.get('current')).renewAt })
  const closesAt = renewAt - 120_000
  await page.clock.setFixedTime(new Date(closesAt - 1))
  await expect(page.locator('#daily .primary-button')).toHaveText('Acheter le lot')
  await expect(page.locator('#daily .primary-button')).toBeEnabled()
  await page.clock.setFixedTime(new Date(closesAt))
  await expect(page.locator('#daily .primary-button')).toHaveText('Ventes fermées')
  await expect(page.locator('#daily .primary-button')).toBeDisabled()
  await expect(page.locator('#daily .card-zone .shop-buy')).toBeEnabled()
  await expect(page.locator('.weekly-bonus .received-fragment-card')).toHaveCount(3)
})

test('réclame le bonus du jour en premier et retrouve un bonus au minuit suivant', async ({ page }) => {
  const getState = () => page.evaluate(async () => {
    const path = '/src/storage/database.ts', { db } = await import(path)
    return { renewAt: (await db.dailyShop.get('current')).renewAt, fragments: (await db.player.get('local')).fragments }
  })
  const bonus = page.locator('.weekly-bonus'), before = await getState()
  await expect(bonus.getByRole('heading')).toHaveText('Bonus du jour · 1 restant')
  await bonus.getByRole('button', { name: 'Réclamer gratuitement' }).click()
  await expect(bonus.getByRole('heading')).toHaveText('Bonus du jour · 0 restant')
  await expect(bonus.getByRole('button', { name: /\+\d+ fragments/ })).toBeDisabled()
  const reward = (await getState()).fragments - before.fragments
  expect(reward).toBeGreaterThanOrEqual(20)
  expect(reward).toBeLessThanOrEqual(90)
  await page.reload()
  await expect(bonus.getByRole('heading')).toHaveText('Bonus du jour · 0 restant')
  await page.clock.setFixedTime(new Date(before.renewAt))
  await expect(bonus.getByRole('heading')).toHaveText('Bonus du jour · 1 restant')
  await expect(bonus.getByRole('button', { name: 'Réclamer gratuitement' })).toBeEnabled()
})

test('la navigation mobile se compacte au défilement et retrouve ses libellés en haut', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  const nav = page.getByRole('navigation', { name: 'Navigation mobile' })
  await expect(nav.locator('span').first()).toBeVisible()
  const full = (await nav.boundingBox())!
  await page.evaluate(() => window.scrollTo({ top: 350, behavior: 'instant' }))
  await expect(nav.locator('span').first()).toBeHidden()
  const compact = (await nav.boundingBox())!
  expect(compact.width).toBeLessThan(full.width)
  expect(compact.height).toBeLessThan(full.height)
  await expect(nav.getByRole('link', { name: 'Collection' })).toBeVisible()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(nav.locator('span').first()).toBeVisible()
})

test.describe('fuseau horaire de Montréal', () => {
  test.use({ timezoneId: 'America/Toronto' })

  test('les deux boutiques ferment à 23 h 58 et se renouvellent à minuit au Québec', async ({ page }) => {
    const deadlines = () => page.evaluate(async () => {
      const path = '/src/storage/database.ts', { db } = await import(path)
      return [(await db.dailyShop.get('current'))?.renewAt, (await db.weeklyShop.get('current'))?.rerollAt]
    })
    const midnight = Date.parse('2026-11-16T05:00:00Z')
    const daily = page.locator('#daily .primary-button'), weekly = page.locator('.weekly-lucky .primary-button')
    await page.clock.setFixedTime(new Date('2026-11-15T23:00:00Z'))
    await expect.poll(deadlines).toEqual([midnight, midnight])
    await expect(daily).toBeEnabled()
    await expect(weekly).toBeEnabled()

    await page.clock.setFixedTime(new Date(midnight - 120_000))
    await expect(daily).toHaveText('Ventes fermées')
    await expect(weekly).toHaveText('Ventes fermées')

    await page.clock.setFixedTime(new Date(midnight))
    await expect.poll(deadlines).toEqual([Date.parse('2026-11-17T05:00:00Z'), Date.parse('2026-11-23T05:00:00Z')])
    await expect(daily).toBeEnabled()
    await expect(weekly).toBeEnabled()
  })
})

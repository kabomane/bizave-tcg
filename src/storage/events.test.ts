import { afterEach, beforeEach, expect, it } from 'vitest'
import { cards, cardById } from '../data/cards'
import { boosters } from '../data/boosters'
import { eventBoosters, eventCards, HUNGER_GAMES_BOOSTER_ID } from '../data/events'
import { drawPack, resolveBoosterPool, uuid } from '../game/engine'
import { createWeeklyShop } from '../game/weeklyShop'
import { createDailyShop } from '../game/dailyShop'
import { DEFAULT_PREFERENCES } from '../settings/preferences'
import { updateSettings } from '../settings/storage'
import { BizaveDatabase } from './database'
import { ensureInstallation } from './installation'
import { exportSave, importSave } from './saveTransfer'
import { advanceReveal, buyBooster, finishOpening, initializeDatabase, openBooster } from './services'
import { buyDailyBundle, openDailyBooster, refreshDailyShop } from './dailyShop'

const now = Date.parse('2026-11-14T12:00:00Z')
let db: BizaveDatabase
beforeEach(async () => {
  db = new BizaveDatabase('events-' + uuid())
  await initializeDatabase(db, now)
  await updateSettings({ devEventAlwaysActive: true }, db)
})
afterEach(async () => { await db.delete() })

it('isole les douze cartes événement des boosters actuels, même par liste, groupe ou rareté', () => {
  expect(eventCards).toHaveLength(12)
  const eventIds = new Set(eventCards.map(card => card.id))
  for (const booster of boosters) expect(resolveBoosterPool(booster, cards).some(entry => eventIds.has(entry.card.id))).toBe(false)
  for (const card of eventCards) {
    for (const sources of [
      [{ type: 'cards' as const, cardIds: [card.id] }],
      [{ type: 'collection' as const, collectionId: card.collectionId }],
      [{ type: 'rarities' as const, rarities: [card.rarity] }],
    ]) expect(resolveBoosterPool({ ...boosters[0], sources }, cards).some(entry => eventIds.has(entry.card.id))).toBe(false)
  }
  for (const booster of eventBoosters) {
    const pool = resolveBoosterPool(booster, cards)
    expect(pool).toHaveLength(6)
    expect(pool.every(entry => entry.card.eventId === booster.eventId)).toBe(true)
    const hungerGames = booster.id === 'hunger-games-2026'
    const mateLimit = hungerGames ? .5 : .81
    const holoLimit = hungerGames ? .8 : .96
    const classicLimit = hungerGames ? .6 : .92
    const commonLimit = hungerGames ? .7 : .9
    for (const value of [0, .4999, .5, .5999, .6, .6999, .7, .7999, .8, .8099, .81, .8999, .90, .9199, .92, .9599, .96, .9999]) {
      const [drop] = drawPack(booster, cards, () => value)
      expect(drop).toMatchObject({ finish: value < mateLimit ? 'normal' : value < holoLimit ? 'glossy' : 'alternative', artVariant: value < classicLimit ? 'standard' : 'fullArt' })
      expect(cardById.get(drop.cardId)?.rarity).toBe(value < commonLimit ? 'common' : 'legendary')
    }
  }
})

it('exclut aussi les événements des boosters et des vitrines aléatoires du jour et de la semaine', () => {
  let seed = 1411
  const rng = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 2 ** 32 }
  for (let i = 0; i < 40; i++) {
    const weekly = createWeeklyShop(cards, now, rng), daily = createDailyShop(cards, now, rng)
    const ids = [...weekly.offers.map(c => c.cardId), ...daily.cards.map(c => c.cardId), ...resolveBoosterPool(weekly.booster.definition, cards).map(c => c.card.id)]
    expect(ids.every(id => !cardById.get(id)?.eventId)).toBe(true)
    if (daily.bundle.category === 'event') expect(daily.bundle.boosterId).toBe('hunger-games-2026')
  }
})

it('achète un lot Hunger Games remisé puis conserve sa carte permanente', async () => {
  const shop = createDailyShop(cards, now, () => .99)
  expect(shop.bundle).toMatchObject({ boosterId: 'hunger-games-2026', quantity: 10, price: 240 })
  await db.dailyShop.put(shop)
  await db.player.update('local', { fragments: 240 })
  await buyDailyBundle(shop.dayStart, db, now)
  const opening = await openDailyBooster(shop.dayStart, 'hunger-games-2026', db, now)
  expect(opening.results).toHaveLength(1)
  expect(await db.drops.get(opening.results[0].dropId)).toMatchObject({ status: 'owned' })
  expect((await db.dailyShop.get('current'))?.bundle.owned).toBe(9)
  expect(await db.player.get('local')).toMatchObject({ fragments: 0, freePackStock: 5 })
  await advanceReveal(opening.id, db)
  await finishOpening(opening.id, db)
  await initializeDatabase(db, now)
  expect(await db.drops.count()).toBe(1)
})

it('arrête les ventes Hunger Games à minuit et conserve la réserve et les lots du dernier jour', async () => {
  const cutoff = new Date(2026, 11, 1).getTime()
  const lastSale = cutoff - 180_000
  const id = HUNGER_GAMES_BOOSTER_ID
  await updateSettings({ devEventAlwaysActive: false }, db)
  await db.player.update('local', { fragments: 500 })
  const shop = createDailyShop(cards, lastSale, () => .99)
  await db.dailyShop.put({ ...shop, rerollCount: 1, priorBundles: [{ boosterId: id, owned: 2 }] })
  await buyDailyBundle(shop.dayStart, db, lastSale, 1)
  await buyBooster(id, db, cutoff - 1)
  await expect(buyBooster(id, db, cutoff)).rejects.toThrow(/disponible en boutique/)
  const [next] = await Promise.all([refreshDailyShop(db, cutoff), refreshDailyShop(db, cutoff)])
  expect(next.bundle.category).not.toBe('event')
  expect((await db.boosterStock.get(id))?.quantity).toBe(shop.bundle.quantity + 3)
  const opening = await openBooster(id, db, cutoff)
  expect(opening.payment).toBe('shop')
  expect((await db.boosterStock.get(id))?.quantity).toBe(shop.bundle.quantity + 2)
  expect(await db.player.get('local')).toMatchObject({ fragments: 230, freePackStock: 5 })
})

it.each(eventBoosters.filter(booster => booster.id === 'new-year-2027'))('$title reste désactivé par défaut sans débit ni consommation du stock', async booster => {
  await updateSettings({ devEventAlwaysActive: false }, db)
  await db.player.update('local', { fragments: 100 })
  await db.boosterStock.put({ boosterId: booster.id, quantity: 1, updatedAt: now })
  await expect(buyBooster(booster.id, db, now)).rejects.toThrow(/disponible en boutique/)
  await expect(openBooster(booster.id, db, now)).rejects.toThrow(/indisponible/)
  expect(await db.player.get('local')).toMatchObject({ fragments: 100, freePackStock: 5 })
  expect((await db.boosterStock.get(booster.id))?.quantity).toBe(1)
  expect(await db.drops.count()).toBe(0)
})

it.each(eventBoosters)('$title coûte 30 fragments et conserve sa carte après révélation et rechargement', async booster => {
  if (booster.id === 'hunger-games-2026') await updateSettings({ devEventAlwaysActive: false }, db)
  await db.player.update('local', { fragments: 30 })
  const purchases = await Promise.allSettled([buyBooster(booster.id, db, now), buyBooster(booster.id, db, now)])
  expect(purchases.filter(p => p.status === 'fulfilled')).toHaveLength(1)
  const [opening, concurrent] = await Promise.all([openBooster(booster.id, db, now), openBooster(booster.id, db, now)])
  expect(concurrent).toEqual(opening)
  expect(opening.results).toHaveLength(1)
  const [drop] = opening.results
  expect(cardById.get(drop.cardId)?.eventId).toBe(booster.eventId)
  expect(await db.drops.get(drop.dropId)).toMatchObject({ ...drop, status: 'owned' })
  expect(await db.discoveries.count()).toBe(1)
  expect(await db.player.get('local')).toMatchObject({ fragments: 0, freePackStock: 5 })
  expect((await db.boosterStock.get(booster.id))?.quantity).toBe(0)
  await updateSettings({ devEventAlwaysActive: false }, db)
  await advanceReveal(opening.id, db)
  expect(await openBooster(booster.id, db, now)).toEqual({ ...opening, revealedCount: 1 })
  await finishOpening(opening.id, db)
  await initializeDatabase(db, now)
  expect(await db.openings.count()).toBe(0)
  expect(await db.drops.get(drop.dropId)).toMatchObject({ ...drop, status: 'owned' })
  expect(await db.discoveries.count()).toBe(1)
})

it.each(eventBoosters)('$title transfère sa carte permanente et reprend son ouverture hors événement', async booster => {
  await db.player.update('local', { fragments: 30 })
  await buyBooster(booster.id, db, now)
  const opening = await openBooster(booster.id, db, now)
  const target = new BizaveDatabase('events-target-' + uuid())
  try {
    await initializeDatabase(target, now)
    const contents = await exportSave((await ensureInstallation(target)).installationId, DEFAULT_PREFERENCES, db)
    await importSave(contents, target)
    expect(await openBooster(booster.id, target, now)).toEqual(opening)
    expect(await target.definitions.get(opening.results[0].cardId)).toMatchObject({ eventId: booster.eventId })
    expect(await target.drops.get(opening.results[0].dropId)).toMatchObject({ ...opening.results[0], status: 'owned' })
    expect(await target.discoveries.count()).toBe(1)
  } finally { await target.delete() }
})

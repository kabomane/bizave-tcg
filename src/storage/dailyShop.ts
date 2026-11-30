import { rollFragmentReward, SALES_CLOSE_MS } from '../game/weeklyShop'
import { cards } from '../data/cards'
import { christmasBooster, christmasCards } from '../data/christmas'
import { EVENT_ROTATION_AT, HUNGER_GAMES_BOOSTER_ID } from '../data/events'
import { createDailyShop, dailyDefinition, dailyPeriod, validDailyShop } from '../game/dailyShop'
import { drawPack, uuid } from '../game/engine'
import type { OpenRecord } from '../game/types'
import { fragmentPurchaseCost } from '../settings/development'
import { readSettings } from '../settings/storage'
import { assertAccountActive } from './accountGuard'
import { db, type BizaveDatabase } from './database'
import { discover } from './discoveries'

export async function settleDailyShop(database: BizaveDatabase, now: number, create = false) {
  const current = await database.dailyShop.get('current')
  if (!current && !create) return undefined
  if (current && current.dayStart === dailyPeriod(now).dayStart && validDailyShop(current, cards)) return current
  // Move the last day's unopened Hunger Games lots to the regular reserve at the event cutoff.
  if (current && now >= EVENT_ROTATION_AT && current.dayStart < EVENT_ROTATION_AT && current.renewAt >= EVENT_ROTATION_AT && validDailyShop(current, cards, { allowForeignPeriod: true })) {
    const boosterId = HUNGER_GAMES_BOOSTER_ID
    const remaining = [current.bundle, ...(current.priorBundles ?? [])].reduce((total, bundle) => total + (bundle.boosterId === boosterId ? bundle.owned : 0), 0)
    if (remaining > 0) {
      const quantity = (await database.boosterStock.get(boosterId))?.quantity ?? 0
      if (!Number.isSafeInteger(quantity) || quantity < 0 || !Number.isSafeInteger(quantity + remaining)) throw new Error('Le stock de ce booster est incohérent.')
      await database.boosterStock.put({ boosterId, quantity: quantity + remaining, updatedAt: now })
    }
  }
  const next = createDailyShop(cards, now)
  await database.dailyShop.put(next)
  return next
}
export async function refreshDailyShop(database = db, now = Date.now()) {
  return database.transaction('rw', [database.player, database.dailyShop, database.accountState, database.boosterStock], async () => {
    await assertAccountActive(database)
    const player = await database.player.get('local')
    if (!player) throw new Error('La sauvegarde locale est indisponible.')
    const time = Math.max(now, player.maxObservedClockAt)
    await database.player.update('local', { maxObservedClockAt: time })
    return (await settleDailyShop(database, time, true))!
  })
}
async function readActiveDailyShop(database: BizaveDatabase, dayStart: number, now: number) {
  await assertAccountActive(database)
  const player = await database.player.get('local')
  if (!player) throw new Error('La sauvegarde locale est indisponible.')
  const time = Math.max(now, player.maxObservedClockAt), shop = await database.dailyShop.get('current')
  if (!shop || shop.dayStart !== dayStart || shop.dayStart !== dailyPeriod(time).dayStart) throw new Error('La boutique du jour a été renouvelée. Actualisez les offres.')
  if (!validDailyShop(shop, cards)) throw new Error('La boutique du jour est invalide. Actualisez les offres.')
  return { player, shop, time }
}
export async function claimDailyBonus(dayStart: number, database = db, now = Date.now()) {
  return database.transaction('rw', [database.player, database.dailyShop, database.accountState], async () => {
    const { player, time } = await readActiveDailyShop(database, dayStart, now)
    if (player.dailyBonusClaimedAt !== undefined && player.dailyBonusClaimedAt >= dayStart) throw new Error('Le bonus du jour a déjà été réclamé.')
    const amount = rollFragmentReward(20, 90)
    const fragments = player.fragments + amount
    if (!Number.isSafeInteger(fragments)) throw new Error('Le solde de fragments est trop élevé.')
    await database.player.put({ ...player, fragments, dailyBonusClaimedAt: time, maxObservedClockAt: time })
    return amount
  })
}
export async function buyDailyBundle(dayStart: number, database = db, now = Date.now(), expectedRerollCount = 0) {
  return database.transaction('rw', [database.player, database.dailyShop, database.accountState, database.preferences], async () => {
    const { player, shop, time } = await readActiveDailyShop(database, dayStart, now)
    if ((shop.rerollCount ?? 0) !== expectedRerollCount) throw new Error('La boutique du jour a été renouvelée. Actualisez les offres.')
    if (shop.bundle.boosterId === HUNGER_GAMES_BOOSTER_ID && time >= EVENT_ROTATION_AT) throw new Error('Les ventes de Hunger Games sont terminées.')
    if (time >= shop.renewAt - SALES_CLOSE_MS) throw new Error('Les ventes du lot sont fermées avant le renouvellement.')
    if (shop.bundle.purchased) throw new Error('Ce lot a déjà été acheté.')
    const cost = fragmentPurchaseCost(shop.bundle.price, await readSettings(database))
    if (player.fragments < cost) throw new Error('Vous n’avez pas assez de fragments.')
    await database.player.put({ ...player, fragments: player.fragments - cost, maxObservedClockAt: time })
    shop.bundle.purchased = true; shop.bundle.owned = shop.bundle.quantity
    await database.dailyShop.put(shop)
  })
}
export async function buyDailyCard(dayStart: number, offerId: string, database = db, now = Date.now(), expectedRerollCount = 0) {
  return database.transaction('rw', [database.player, database.dailyShop, database.accountState, database.drops, database.discoveries, database.preferences], async () => {
    const { player, shop, time } = await readActiveDailyShop(database, dayStart, now)
    if ((shop.rerollCount ?? 0) !== expectedRerollCount) throw new Error('La boutique du jour a été renouvelée. Actualisez les offres.')
    const offer = shop.cards.find(o => o.id === offerId)
    if (!offer || offer.sold) throw new Error('Cette offre est épuisée.')
    const cost = fragmentPurchaseCost(offer.price, await readSettings(database))
    if (player.fragments < cost) throw new Error('Vous n’avez pas assez de fragments.')
    await database.player.put({ ...player, fragments: player.fragments - cost, maxObservedClockAt: time })
    const card = { dropId: uuid(), cardId: offer.cardId, finish: offer.finish, artVariant: offer.artVariant }
    await database.drops.add({ ...card, status: 'owned', acquiredAt: time, updatedAt: time, circulation: 'local' })
    await discover(database, card, time)
    offer.sold = true
    await database.dailyShop.put(shop)
  })
}
export async function openDailyBooster(dayStart: number, boosterId: string, database = db, now = Date.now()) {
  return database.transaction('rw', [database.player, database.dailyShop, database.accountState, database.drops, database.discoveries, database.openings], async () => {
    await assertAccountActive(database)
    const pending = await database.openings.filter(o => !o.revealComplete).first()
    if (pending) return pending
    const { player, shop, time } = await readActiveDailyShop(database, dayStart, now)
    const prior = shop.priorBundles?.find(b => b.boosterId === boosterId && b.owned > 0)
    if (!prior && (shop.bundle.boosterId !== boosterId || shop.bundle.owned < 1)) throw new Error('Vous ne possédez aucun exemplaire de ce lot.')
    // An active day is the eligibility snapshot. Its event packs retain their own
    // temporary-card rules until midnight even if event configuration changes.
    const booster = dailyDefinition(boosterId)!
    const temporary = boosterId === christmasBooster.id
    const results = drawPack(booster, temporary ? christmasCards : cards)
    const opening: OpenRecord = { id: uuid(), boosterId, boosterTitle: booster.title, boosterColors: { ...booster.artwork.colors }, openedAt: time, payment: 'shop', fragmentsSpent: 0, results, revealComplete: false, revealedCount: 0 }
    if (prior) { prior.owned--; shop.priorBundles = shop.priorBundles!.filter(b => b.owned > 0) }
    else shop.bundle.owned--
    await database.dailyShop.put(shop)
    await database.player.put({ ...player, maxObservedClockAt: time })
    if (!temporary) {
      await database.drops.bulkAdd(results.map(c => ({ ...c, status: 'owned' as const, acquiredAt: time, updatedAt: time, circulation: 'local' as const })))
      for (const card of results) await discover(database, card, time)
    }
    await database.openings.add(opening)
    return opening
  })
}

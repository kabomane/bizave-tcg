import { describe, expect, it } from 'vitest'
import { cards } from '../data/cards'
import { createWeeklyShop, rollFragmentReward, rollWeeklyShowcase, redistributeRates, validWeeklyShop, weeklyPeriod } from './weeklyShop'
import { DEFAULT_RARITY_RATES } from './config'
import { drawPack, validateConfiguration } from './engine'

const now = Date.parse('2026-11-06T12:00:00Z')
function seeded(seed: number) { return () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 2 ** 32 } }
describe('génération hebdomadaire', () => {
  it('moyenne deux tirages de fragments indépendants et arrondit à la dizaine', () => {
    const draws = [0, .5]
    expect(rollFragmentReward(200, 900, () => draws.shift()!)).toBe(380)
    expect(draws).toHaveLength(0)
    expect(rollFragmentReward(200, 900, () => 0)).toBe(200)
    expect(rollFragmentReward(200, 900, () => .999)).toBe(900)
    expect(rollFragmentReward(20, 90, () => 0)).toBe(20)
    expect(rollFragmentReward(20, 90, () => .999)).toBe(90)
  })
  it.each([
    [.6999, .8499, 'normal', 'standard'],
    [.70, .8499, 'glossy', 'standard'],
    [.9199, .85, 'glossy', 'fullArt'],
    [.92, .85, 'alternative', 'fullArt'],
  ] as const)('applique les seuils de finition et Full Art propres à la vitrine (%s, %s)', (finishRoll, artRoll, finish, artVariant) => {
    const rolls = [0, 0, 0, finishRoll, artRoll, .5, .5]
    const [offer] = rollWeeklyShowcase(cards, () => rolls.shift() ?? .5)
    expect(offer).toMatchObject({ finish, artVariant })
    if (finish === 'alternative' && artVariant === 'fullArt') expect(offer.price).toBe(50)
  })
  it('redistribue uniquement entre les raretés retenues', () => {
    expect(redistributeRates(DEFAULT_RARITY_RATES, ['common', 'rare'])).toEqual({ common: 83, uncommon: 0, rare: 17, epic: 0, legendary: 0 })
  })
  it('limite un pool légendaire au nombre de modèles réellement disponibles', () => {
    const catalogue = cards.filter(c => c.rarity === 'legendary').slice(0, 8)
    const shop = createWeeklyShop(catalogue, now, () => .99)
    expect(shop.booster.definition.sources).toEqual([{ type: 'cards', cardIds: expect.arrayContaining(catalogue.map(c => c.id)) }])
    expect(shop.booster.definition.rates?.rarity).toEqual({ common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 100 })
    validateConfiguration(catalogue, [shop.booster.definition])
    expect(drawPack(shop.booster.definition, catalogue)).toHaveLength(5)
  })
  it('écarte PR-001 du booster et de la vitrine de la semaine', () => {
    const promo = cards.find(card => card.promoNumber === 'PR-001')!
    const catalogue = [cards[0], promo]
    const shop = createWeeklyShop(catalogue, now, () => .99)
    expect(shop.booster.definition.sources).toEqual([{ type: 'cards', cardIds: [cards[0].id] }])
    expect(shop.offers.map(offer => offer.cardId)).toEqual([cards[0].id])
    expect(validWeeklyShop(shop, catalogue)).toBe(true)
    shop.offers[0].cardId = promo.id
    expect(validWeeklyShop(shop, catalogue)).toBe(false)
  })
  it('produit des offres distinctes, des prix valides et des pools ouvrables sur de nombreux tirages', () => {
    const counts = new Set<number>()
    for (let seed = 1; seed <= 200; seed++) {
      const shop = createWeeklyShop(cards, now, seeded(seed))
      expect(validWeeklyShop(shop, cards)).toBe(true)
      validateConfiguration(cards, [shop.booster.definition])
      expect(drawPack(shop.booster.definition, cards, seeded(seed))).toHaveLength(5)
      counts.add(shop.offers.length)
    }
    expect([...counts].sort()).toEqual([1, 2, 3, 4, 5])
  })
  it.each([
    ['2026-03-02', '2026-03-08', '2026-03-09'],
    ['2026-03-23', '2026-03-29', '2026-03-30'],
    ['2026-10-19', '2026-10-25', '2026-10-26'],
    ['2026-10-26', '2026-11-01', '2026-11-02'],
  ])('renouvelle la semaine du %s le lundi à minuit local', (monday, sunday, nextMonday) => {
    const weekStart = Date.parse(`${monday}T00:00:00`), rerollAt = Date.parse(`${nextMonday}T00:00:00`)
    expect(weeklyPeriod(Date.parse(`${sunday}T23:59:59`))).toEqual({ weekStart, rerollAt })
    expect(weeklyPeriod(rerollAt).weekStart).toBe(rerollAt)
  })
  it('refuse les stocks, prix, taux ou pools invalides dans une sauvegarde', () => {
    for (const change of [
      (s: ReturnType<typeof createWeeklyShop>) => { s.booster.owned = 99 },
      (s: ReturnType<typeof createWeeklyShop>) => { s.rerollUsed = true; s.priorBooster = { definition: s.booster.definition, owned: 5 } },
      (s: ReturnType<typeof createWeeklyShop>) => { s.booster.price = -10 },
      (s: ReturnType<typeof createWeeklyShop>) => { s.booster.definition.sources = [{ type: 'cards', cardIds: ['inconnue'] }] },
      (s: ReturnType<typeof createWeeklyShop>) => { s.booster.definition.rates = { rarity: { common: 100, uncommon: 100, rare: 0, epic: 0, legendary: 0 } } },
    ]) { const shop = createWeeklyShop(cards, now); change(shop); expect(validWeeklyShop(shop, cards)).toBe(false) }
  })
})

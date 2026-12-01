import { expect, it } from 'vitest'
import { cards } from '../data/cards'
import { cardFilterOptions, createCardFilter, EMPTY_CARD_FILTERS } from './filters'

it('sépare les événements permanents des cartes promotionnelles dans Boosters', () => {
  expect(cardFilterOptions.find(option => option.id === 'event')?.title).toBe('Événement')
  expect(cardFilterOptions.find(option => option.id === 'promotional')?.title).toBe('Promotionnel')
  const matchesEvent = createCardFilter({ ...EMPTY_CARD_FILTERS, boosters: ['event'] })
  const matchesPromo = createCardFilter({ ...EMPTY_CARD_FILTERS, boosters: ['promotional'] })
  for (const definition of cards) {
    const card = { cardId: definition.id, finish: 'normal' as const, artVariant: 'standard' as const }
    expect(matchesEvent(card)).toBe(!!definition.eventId && !definition.promoNumber)
    expect(matchesPromo(card)).toBe(!!definition.promoNumber)
  }
  for (const id of ['hunger-games-2026', 'new-year-2027']) {
    const eventCards = cards.filter(card => card.eventId === id)
    expect(eventCards.length).toBeGreaterThan(0)
    expect(eventCards.every(card => cardFilterOptions.find(option => option.id === 'event')!.cardIds.has(card.id))).toBe(true)
  }
})

it('combine Événement et Promotionnel et conserve les autres axes de filtrage', () => {
  const definition = cards.find(card => card.eventId && !card.promoNumber)!
  const card = { cardId: definition.id, finish: 'normal' as const, artVariant: 'standard' as const }
  const matches = createCardFilter({ ...EMPTY_CARD_FILTERS, boosters: ['event', 'promotional'] })
  expect(matches(card)).toBe(true)
  expect(createCardFilter({ ...EMPTY_CARD_FILTERS, boosters: ['event'], finishes: ['glossy'] })(card)).toBe(false)
  const promo = cards.find(card => card.promoNumber)!
  expect(matches({ ...card, cardId: promo.id })).toBe(true)
})

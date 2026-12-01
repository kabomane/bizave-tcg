import { collectionBoosters, collectionCategories, selectedBoosterCardIds } from './boosters'
import { boosters } from '../data/boosters'
import { archivedCards, cardById, cards } from '../data/cards'
import type { ArtVariant, Card, Finish, Rarity } from '../game/types'

export type CardFilterValue = { boosters: string[]; rarities: Rarity[]; finishes: Finish[]; illustrations: ArtVariant[] }
export const EMPTY_CARD_FILTERS: CardFilterValue = { boosters: [], rarities: [], finishes: [], illustrations: [] }
export const cardFilterOptions = [...collectionBoosters(boosters, cards), ...collectionCategories([...cards, ...archivedCards])]

export function createCardFilter(filters: CardFilterValue) {
  const allowedCards = selectedBoosterCardIds(cardFilterOptions, filters.boosters)
  return (card: Omit<Card, 'dropId'>) => {
    const definition = cardById.get(card.cardId)
    return !!definition && (!allowedCards || allowedCards.has(card.cardId)) &&
      (!filters.rarities.length || filters.rarities.includes(definition.rarity)) &&
      (!filters.finishes.length || filters.finishes.includes(card.finish)) &&
      (!filters.illustrations.length || filters.illustrations.includes(card.artVariant))
  }
}


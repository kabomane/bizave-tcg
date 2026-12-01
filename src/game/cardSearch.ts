import type { CardDefinition } from './types'

export const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr')

type SearchableCard = Pick<CardDefinition, 'title' | 'description'>
const normalizedCards = new WeakMap<SearchableCard, string>()

export function createCardSearch(query: string) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean)
  return (card: SearchableCard) => {
    if (!terms.length) return true
    let text = normalizedCards.get(card)
    if (text === undefined) {
      text = normalize(`${card.title} ${card.description}`)
      normalizedCards.set(card, text)
    }
    return terms.every(term => text.includes(term))
  }
}

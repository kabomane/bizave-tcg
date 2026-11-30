import { cards } from './cards'
import { christmasBooster } from './christmas'
import type { BoosterDefinition } from '../game/types'
import { developmentOptionEnabled } from '../settings/development'
import type { Preferences } from '../settings/preferences'

export const HUNGER_GAMES_BOOSTER_ID = 'hunger-games-2026'
export const EVENT_ROTATION_AT = new Date(2026, 11, 1).getTime()

export const eventCards = cards.filter(card => card.eventId)

export const eventBoosters: BoosterDefinition[] = [
  {
    id: HUNGER_GAMES_BOOSTER_ID, eventId: HUNGER_GAMES_BOOSTER_ID, title: 'Hunger Games',
    subtitle: '', description: '',
    artwork: { design: 'bloc' as const, emoji: '🏹', colors: { primary: '#975a29', secondary: '#251c17', shine: '#f5dba2', glow: '#c37b35' } },
    order: 6,
  },
  {
    id: 'new-year-2027', eventId: 'new-year-2027', title: 'Nouvel An',
    subtitle: '', description: '',
    artwork: { design: 'bloc' as const, emoji: '🎆', colors: { primary: '#4c3878', secondary: '#13152e', shine: '#f7dfac', glow: '#9d77cc' } },
    order: 7,
  },
].map(event => {
  const cardIds = eventCards.filter(card => card.eventId === event.eventId).map(card => card.id)
  const isHungerGames = event.id === HUNGER_GAMES_BOOSTER_ID
  return {
    ...event, subtitle: `${cardIds.length} cartes`,
    access: { type: 'shop', price: 30 }, cardsPerPack: 1,
    sources: [{ type: 'cards', cardIds }],
    rates: {
      rarity: { common: isHungerGames ? 70 : 90, uncommon: 0, rare: 0, epic: 0, legendary: isHungerGames ? 30 : 10 },
      finish: isHungerGames ? { normal: 50, glossy: 30, alternative: 20 } : 'default',
      illustration: isHungerGames ? { standard: 60, fullArt: 40 } : 'default',
    },
    enabled: true, showInFilters: false,
  }
})

const hungerGamesBooster = eventBoosters.find(booster => booster.id === HUNGER_GAMES_BOOSTER_ID)!

export function eventShopBoosters(christmasSeason: boolean, preferences?: Preferences): readonly [BoosterDefinition, ...BoosterDefinition[]] {
  if (developmentOptionEnabled('devEventAlwaysActive', preferences)) return [christmasBooster, ...eventBoosters]
  return [christmasSeason ? christmasBooster : hungerGamesBooster]
}

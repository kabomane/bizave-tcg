import { cards } from './cards'
import { christmasBooster } from './christmas'
import type { BoosterDefinition } from '../game/types'
import { developmentOptionEnabled } from '../settings/development'
import type { Preferences } from '../settings/preferences'

export const HUNGER_GAMES_BOOSTER_ID = 'hunger-games-2026'
export const SNOW_BATTLE_BOOSTER_ID = 'snow-battle-2026'
export const NEW_YEAR_BOOSTER_ID = 'new-year-2027'
export const EVENT_ROTATION_AT = new Date(2026, 11, 1).getTime()
export const NEW_YEAR_START_AT = new Date(2027, 0, 1).getTime()
export const NEW_YEAR_END_AT = new Date(2027, 0, 16).getTime()

export const eventCards = cards.filter(card => card.eventId)

const eventPrice = 30
const eventRates: BoosterDefinition['rates'] = {
  rarity: { common: 70, uncommon: 0, rare: 0, epic: 0, legendary: 30 },
  finish: { normal: 50, glossy: 30, alternative: 20 },
  illustration: { standard: 60, fullArt: 40 },
}

const [hungerGamesBooster, snowBattleBooster, newYearBooster] = [
  {
    id: HUNGER_GAMES_BOOSTER_ID, title: 'Hunger Games',
    artwork: { design: 'bloc' as const, emoji: '🏹', colors: { primary: '#975a29', secondary: '#251c17', shine: '#f5dba2', glow: '#c37b35' } },
    order: 6,
  },
  {
    id: SNOW_BATTLE_BOOSTER_ID, title: 'Snow Battle',
    artwork: { design: 'bloc' as const, emoji: '❄️', colors: { primary: '#ffffff', secondary: '#c6dcea', shine: '#29445e', glow: '#edfaff' } },
    order: 7,
  },
  {
    id: NEW_YEAR_BOOSTER_ID, title: 'Nouvel An',
    artwork: { design: 'bloc' as const, emoji: '🎆', colors: { primary: '#4c3878', secondary: '#13152e', shine: '#f7dfac', glow: '#9d77cc' } },
    order: 8,
  },
].map<BoosterDefinition>(event => {
  const cardIds = eventCards.filter(card => card.eventId === event.id).map(card => card.id)
  return {
    ...event, eventId: event.id, subtitle: `${cardIds.length} cartes`, description: '',
    access: { type: 'shop', price: eventPrice }, cardsPerPack: 1,
    sources: [{ type: 'cards', cardIds }],
    rates: eventRates,
    enabled: true, showInFilters: false,
  }
})

export const eventBoosters = [hungerGamesBooster, snowBattleBooster, newYearBooster]
export const christmasEventBoosters = [christmasBooster, snowBattleBooster]
const developmentOffers = [...christmasEventBoosters, hungerGamesBooster, newYearBooster]
const hungerGamesOffers = [hungerGamesBooster], newYearOffers = [newYearBooster], noEventOffers: BoosterDefinition[] = []

export function eventShopBoosters(time: number, preferences?: Preferences): readonly BoosterDefinition[] {
  if (developmentOptionEnabled('devEventAlwaysActive', preferences)) return developmentOffers
  if (time < EVENT_ROTATION_AT) return hungerGamesOffers
  if (time < NEW_YEAR_START_AT) return christmasEventBoosters
  if (time < NEW_YEAR_END_AT) return newYearOffers
  return noEventOffers
}

export function canOpenEventBooster(id: string, time: number, preferences?: Preferences) {
  return id === HUNGER_GAMES_BOOSTER_ID || (id === NEW_YEAR_BOOSTER_ID && time >= NEW_YEAR_END_AT) ||
    eventShopBoosters(time, preferences).some(booster => booster.id === id)
}

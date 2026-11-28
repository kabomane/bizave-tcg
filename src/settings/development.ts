import { DEFAULT_PREFERENCES, type Preferences } from './preferences'

export const DEVELOPMENT_OPTIONS_ENABLED = import.meta.env.DEV

export function developmentOptionEnabled(option: 'devUnlimitedFragments' | 'devEventAlwaysActive', preferences = DEFAULT_PREFERENCES) {
  return DEVELOPMENT_OPTIONS_ENABLED && preferences[option]
}

export function fragmentPurchaseCost(price: number, preferences?: Preferences) {
  return developmentOptionEnabled('devUnlimitedFragments', preferences) ? 0 : price
}

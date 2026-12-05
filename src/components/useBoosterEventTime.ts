import { EVENT_ROTATION_AT, NEW_YEAR_END_AT, NEW_YEAR_START_AT } from '../data/events'
import { useDeadlineReached } from './useNow'

export function useBoosterEventTime(minimumTime: number) {
  const christmasStarted = useDeadlineReached(EVENT_ROTATION_AT, minimumTime)
  const newYearStarted = useDeadlineReached(NEW_YEAR_START_AT, minimumTime)
  const newYearEnded = useDeadlineReached(NEW_YEAR_END_AT, minimumTime)
  if (newYearEnded) return NEW_YEAR_END_AT
  if (newYearStarted) return NEW_YEAR_START_AT
  return christmasStarted ? EVENT_ROTATION_AT : 0
}

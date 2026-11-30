export type SeasonDate = { month: number; day: number; hour?: number; minute?: number }
export type SeasonWindow = { start: SeasonDate; end: SeasonDate }

function edge(year: number, date: SeasonDate, end: boolean) {
  return new Date(year, date.month - 1, date.day, date.hour ?? (end ? 23 : 0), date.minute ?? (end ? 59 : 0), end ? 59 : 0, end ? 999 : 0).getTime()
}

export function isSeasonActive(season: SeasonWindow, now: Date) {
  const time = now.getTime()
  const year = now.getFullYear()
  const start = edge(year, season.start, false)
  const end = edge(year, season.end, true)
  return start <= end ? time >= start && time <= end : time >= start || time <= end
}

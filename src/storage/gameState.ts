import { db } from './database'

export function readActiveDrops(database = db) {
  return database.drops.where('status').anyOf('owned', 'outgoing').toArray()
}

export async function readGameState(database = db) {
  const [player, last, boosterStock, weeklyShop, dailyShop] = await Promise.all([database.player.get('local'), database.openings.orderBy('openedAt').last(), database.boosterStock.toArray(), database.weeklyShop.get('current'), database.dailyShop.get('current')])
  // Equal monotonic timestamps are possible after a clock rollback: inspect all tied rows.
  const pendingOpening = last && (await database.openings.where('openedAt').equals(last.openedAt).toArray()).find(opening => !opening.revealComplete)
  return player ? { player, pendingOpening, boosterStock, weeklyShop, dailyShop } : undefined
}

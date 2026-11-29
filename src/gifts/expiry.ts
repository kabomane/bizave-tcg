const localDeadline = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/

export function giftExpiryTimestamp(expiresAt: number | string, offset = '') {
  if (typeof expiresAt === 'number') return expiresAt
  return localDeadline.test(expiresAt) ? Date.parse(expiresAt + offset) : NaN
}

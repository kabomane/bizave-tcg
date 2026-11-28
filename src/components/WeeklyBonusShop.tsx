import { useEffect, useRef, useState } from 'react'
import { Gem, RotateCw } from 'lucide-react'
import { WEEKLY_REROLL_PRICE, type WeeklyShopRow } from '../game/weeklyShop'
import type { PlayerStateRow, WeeklyBonusKind } from '../game/types'
import { claimWeeklyBonus } from '../storage/weeklyShop'
import { claimDailyBonus } from '../storage/dailyShop'
import { fragmentPurchaseCost } from '../settings/development'
import { useSettings } from '../settings/useSettings'
import { errorText } from './format'
import { ErrorNotice } from './ui'
import { ShopCarousel } from './ShopCarousel'

type BonusKind = WeeklyBonusKind | 'daily'
const choices = [{ id: 'daily', title: 'Bonus du jour' }, { id: 'fragments', title: 'Carte fragments' }, { id: 'reroll', title: 'Reroll' }] as const
const labels = { region: 'Choisir un bonus', selection: 'Sélection des bonus', previous: 'Bonus précédent', next: 'Bonus suivant' }

export function WeeklyBonusShop({ shop, player, expired, dailyDayStart, dailyExpired }: { shop: WeeklyShopRow; player: PlayerStateRow; expired: boolean; dailyDayStart?: number; dailyExpired: boolean }) {
  const settings = useSettings()
  const [selectedId, setSelectedId] = useState<BonusKind>('daily')
  const [moving, setMoving] = useState(false)
  const movingRef = useRef(false)
  const [busy, setBusy] = useState<BonusKind | null>(null), [error, setError] = useState(''), [success, setSuccess] = useState<{ kind: BonusKind; text: string; dayStart?: number } | null>(null)
  useEffect(() => {
    if (!success) return
    const timer = window.setTimeout(() => setSuccess(null), 2000)
    return () => window.clearTimeout(timer)
  }, [success])
  const daily = selectedId === 'daily', reroll = selectedId === 'reroll'
  const fragmentSuccess = !reroll && success?.kind === selectedId && (!daily || success.dayStart === dailyDayStart) ? success.text : null
  const lock = useRef(false)
  const credits = player.weeklyBonusCredits
  const rerollPrice = credits?.reroll ? 0 : WEEKLY_REROLL_PRICE
  const remainingByKind = {
    daily: Number(dailyDayStart !== undefined && !dailyExpired && (player.dailyBonusClaimedAt === undefined || player.dailyBonusClaimedAt < dailyDayStart)),
    reroll: Number(!shop.rerollUsed) + (credits?.reroll ?? 0),
    fragments: Number(!shop.fragmentsClaimed) + (credits?.fragments ?? 0),
  }
  const visual = (kind: BonusKind) => <div className="weekly-bonus-card"><article className="received-fragment-card">
    <i className="received-fragment-ornament" aria-hidden="true" /><span className="received-fragment-brand">Bizave · TCG</span>
    {kind === 'reroll' ? <RotateCw className="received-fragment-gem" strokeWidth={1.1} /> : <Gem className="received-fragment-gem" strokeWidth={1.1} />}
    <span className="received-fragment-amount">{kind === 'reroll' ? 'Reroll' : '?'}</span><span className="received-fragment-unit">{kind === 'reroll' ? 'Nouvelle sélection' : 'fragments'}</span><span className="received-fragment-sender">{kind === 'daily' ? 'Bonus du jour' : kind === 'reroll' ? 'Boutiques du jour et de la semaine' : 'Carte gratuite'}</span><i className="received-fragment-sheen" aria-hidden="true" />
  </article></div>
  const remaining = remainingByKind[selectedId]
  const disabled = busy !== null || moving || (daily ? dailyExpired : expired) || remaining === 0 || (reroll ? player.fragments < fragmentPurchaseCost(rerollPrice, settings) : fragmentSuccess !== null)
  async function claim(kind: BonusKind) {
    if (lock.current || movingRef.current || disabled || (kind === 'daily' && dailyDayStart === undefined)) return
    lock.current = true; setBusy(kind); setError('')
    try {
      const amount = kind === 'daily' ? await claimDailyBonus(dailyDayStart!) : await claimWeeklyBonus(shop.weekStart, kind, undefined, undefined, kind === 'reroll' ? rerollPrice : undefined)
      setSuccess({ kind, dayStart: dailyDayStart, text: amount === undefined ? 'Sélection renouvelée' : `+${amount} fragments` })
    }
    catch (e) { setError(errorText(e)) } finally { lock.current = false; setBusy(null) }
  }
  return <section className="weekly-bonus" aria-label={daily ? 'Bonus du jour' : 'Bonus de la semaine'}>
    <div className="section-line"><h3 aria-live="polite">{daily ? 'Bonus du jour' : 'Bonus de la semaine'} · {remaining} restant{remaining > 1 ? 's' : ''}</h3></div>
    <div className="shop-stage bonus-stage">
      <ShopCarousel choices={choices} selectedId={selectedId} onSelect={id => { setSelectedId(id); setError('') }} labels={labels} disabled={busy !== null} onMovingChange={value => { movingRef.current = value; setMoving(value) }} renderChoice={({ id }) => <div className={`showcase-card booster-size${remainingByKind[id] === 0 ? ' is-sold' : ''}`}>{visual(id)}</div>} />
      <button className="secondary-button shop-buy booster-size" aria-live="polite" aria-busy={busy !== null || moving} disabled={disabled} onClick={() => void claim(selectedId)}>
        {moving ? 'Changement…' : reroll
          ? remaining === 0 ? 'Déjà utilisé' : busy === 'reroll' ? 'Renouvellement…' : rerollPrice > 0 ? <>Reroll · {rerollPrice}<Gem size={12} /></> : 'Réclamer le reroll gratuit'
          : fragmentSuccess ?? (remaining === 0 ? daily ? 'Réclamé' : 'Réclamée' : busy === selectedId ? 'Réclamation…' : 'Réclamer gratuitement')}
      </button>
      <span className="visually-hidden" role="status">{success?.kind === 'reroll' ? success.text : ''}</span>
      <ErrorNotice error={error} />
    </div>
  </section>
}

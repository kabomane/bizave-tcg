import { useEffect, useRef, useState } from 'react'
import { boosters } from '../data/boosters'
import { christmasEventBoosters, HUNGER_GAMES_BOOSTER_ID, NEW_YEAR_BOOSTER_ID } from '../data/events'
import { shopBoosters, shopOffer } from '../game/boosterAvailability'
import type { BoosterDefinition } from '../game/types'
import { buyBooster } from '../storage/services'
import { fragmentPurchaseCost } from '../settings/development'
import { useSettings } from '../settings/useSettings'
import { useGame } from './useGame'
import { BoosterPack } from './BoosterPack'
import { ShopBuyButton } from './ShopBuyButton'
import { ErrorNotice } from './ui'
import { errorText } from './format'

export function PermanentBoosterShop({ eventOffers }: { eventOffers: readonly BoosterDefinition[] }) {
  const { player } = useGame(), settings = useSettings()
  const [purchased, setPurchased] = useState<{ id: string; receipt: number } | null>(null), [busy, setBusy] = useState<string | null>(null), [error, setError] = useState('')
  const lock = useRef(false), receiptSequence = useRef(0)
  useEffect(() => { if (purchased) { const timer = setTimeout(() => setPurchased(null), 1600); return () => clearTimeout(timer) } }, [purchased])
  async function buy(id: string) {
    if (lock.current) return
    lock.current = true; setBusy(id); setError('')
    try { await buyBooster(id); setPurchased({ id, receipt: ++receiptSequence.current }) } catch (e) { setError(errorText(e)) } finally { lock.current = false; setBusy(null) }
  }
  const christmas = eventOffers.filter(booster => christmasEventBoosters.includes(booster))
  const groups = [
    { title: 'Boosters permanents', note: '', offers: shopBoosters(boosters) },
    ...(christmas.length ? [{ title: 'Événement de Noël', note: 'Jusqu’au 31 décembre à 23h59', offers: christmas }] : []),
    ...eventOffers.filter(booster => !christmasEventBoosters.includes(booster)).map(booster => ({
      title: `Événement ${booster.title}`,
      note: booster.id === HUNGER_GAMES_BOOSTER_ID ? 'Jusqu’au 30 novembre à 23h59' : booster.id === NEW_YEAR_BOOSTER_ID ? 'Jusqu’au 15 janvier à 23h59' : '',
      offers: [booster],
    })),
  ]
  return <div className="permanent-shop">{groups.map(group => <section key={group.title} aria-label={group.title}>
    {group.title !== 'Boosters permanents' && <div className="section-line"><h3>{group.title}{group.note && <> · <span>{group.note}</span></>}</h3></div>}
    <div className="permanent-grid">{group.offers.map(booster => {
      const price = shopOffer(booster)!.price
      const receipt = purchased?.id === booster.id ? purchased.receipt : undefined
      return <article className="permanent-tile" key={booster.id} aria-label={booster.title}><div className="shop-pack"><BoosterPack booster={booster} flat /></div><ShopBuyButton price={price} disabled={busy !== null || player.fragments < fragmentPurchaseCost(price, settings)} busy={busy === booster.id} purchaseReceipt={receipt} accessibleLabel={receipt === undefined ? `Acheter ${booster.title} pour ${price} fragments` : `${booster.title} ajouté`} onClick={() => void buy(booster.id)} /></article>
    })}</div>
  </section>)}<span className="visually-hidden" role="status">{purchased && <span key={purchased.receipt}>Booster ajouté à votre réserve.</span>}</span><ErrorNotice error={error} /></div>
}

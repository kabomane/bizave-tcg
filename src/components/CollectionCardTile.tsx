import { Gem, Layers3 } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Card } from '../game/types'
import { cardById } from '../data/cards'
import { cardFragmentValue } from '../collection/view'
import { CollectibleCard } from './CollectibleCard'
import { FinishDot } from './FinishDot'
import { observeCardIntersection, refreshNearbyCards } from './cardObservers'

type Face = Omit<Card, 'dropId'> & { dropId?: string }
export function CollectionGrid({ viewerOpen, children }: { viewerOpen: boolean; children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!viewerOpen) refreshNearbyCards(grid.current!)
  }, [viewerOpen])
  return <div ref={grid} className="collection-grid" data-viewer-open={viewerOpen || undefined}>{children}</div>
}

export function CollectionCardTile({ card, quantity, pileCards, label = '', showValue, onOpen }: { card: Face; quantity: number; pileCards?: readonly Face[]; label?: string; showValue: boolean; onOpen: () => void }) {
  const dots = useRef<HTMLSpanElement>(null)
  const hasGlossyDots = pileCards?.some(entry => entry.finish === 'glossy') ?? false
  useLayoutEffect(() => {
    if (!hasGlossyDots) return
    const element = dots.current!
    const observer = observeCardIntersection(element, entry => { element.dataset.visible = String(entry.isIntersecting) })
    return () => { observer.stop(); delete element.dataset.visible }
  }, [hasGlossyDots])
  const value = cardFragmentValue(card)
  const fragmentValue = <span className="card-fragment-value" aria-label={`${value} ${value === 1 ? 'fragment' : 'fragments'} par exemplaire`} title="Valeur de recyclage d’un exemplaire"><Gem size={12} aria-hidden="true" />{value}</span>
  const face = <CollectibleCard deferred presentation="thumbnail" card={card} definition={cardById.get(card.cardId)!} activationLabel={pileCards ? `Ouvrir la pile, ${label}` : undefined} onActivate={onOpen} />
  return <div className="collection-item"><div className="collection-face">{pileCards ? <div className="collection-pile">{face}</div> : face}</div>{pileCards ? <div className="card-caption"><span ref={dots} className="collection-finish-dots" aria-label={label}>{pileCards.map((entry, index) => <FinishDot key={index} card={entry} />)}</span>{showValue ? fragmentValue : <Layers3 size={12} aria-hidden="true" />}</div> : <div className={`card-caption card-caption-single${showValue ? ' card-caption-valued' : ''}`}>{quantity > 1 && <b>×{quantity}</b>}{showValue && fragmentValue}</div>}</div>
}

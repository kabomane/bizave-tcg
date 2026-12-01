import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../storage/database'
import { memo, useCallback, useMemo, useState } from 'react'
import { Layers3, SlidersHorizontal } from 'lucide-react'
import { useGame } from '../components/useGame'
import { cardById } from '../data/cards'
import { createCardSearch } from '../game/cardSearch'
import { variantKey } from '../game/engine'
import { CollectionCardTile, CollectionGrid } from '../components/CollectionCardTile'
import { EmptyState, ErrorNotice } from '../components/ui'
import { CardFilters } from '../components/CardFilters'
import { CardSearchRow } from '../components/CardSearchRow'
import { createCardFilter, EMPTY_CARD_FILTERS } from '../collection/filters'
import { errorText } from '../components/format'

import { updateSettings, useSettings } from '../settings/useSettings'
import { createCatalogPreview, DEV_CATALOG_ENABLED } from '../dev/catalogPreview'
import { collectionView, ownedVariants } from '../collection/view'
import type { CollectionEntry, CollectionVariant } from '../collection/view'
import type { CollectionDisplay } from '../collection/preferences'
import { CollectionDisplayOptions } from '../components/CollectionDisplayOptions'

import { CardViewer } from '../components/CardViewer'
const catalogPreview: CollectionVariant[] = DEV_CATALOG_ENABLED ? createCatalogPreview().map(group => ({ card: group.card, copies: [] })) : []

const CollectionEntryItem = memo(function CollectionEntryItem({ entry, showValue, onOpen }: { entry: CollectionEntry; showValue: boolean; onOpen: (entry: CollectionEntry) => void }) {
  return <CollectionCardTile card={entry.card} quantity={entry.ids.length} showValue={showValue} onOpen={() => onOpen(entry)} />
})
const CollectionPileItem = memo(function CollectionPileItem({ item, label, showValue, onOpen }: { item: ReturnType<typeof collectionView>[number]; label: string; showValue: boolean; onOpen: (key: string) => void }) {
  return <CollectionCardTile card={item.card} quantity={0} pileCards={item.entries.map(entry => entry.card)} label={label} showValue={showValue} onOpen={() => onOpen(item.key)} />
})

export function CollectionPage() {
  const { devCatalog, collectionDisplay } = useSettings()
  const preview = DEV_CATALOG_ENABLED && devCatalog
  const { drops } = useGame()
  const [filters, setFilters] = useState(EMPTY_CARD_FILTERS)
  const favoriteRows = useLiveQuery(() => db.favorites.toArray(), [], [])
  const favoriteKeys = useMemo(() => new Set(favoriteRows.map(row => row.key)), [favoriteRows])
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [displayAnchor, setDisplayAnchor] = useState<DOMRect | null>(null), [displayError, setDisplayError] = useState('')
  const [viewerKey, setViewerKey] = useState<string | null>(null)
  // Keep favorite-filter membership stable until the whole preview (including its pile) closes.
  const [previewFavoriteKeys, setPreviewFavoriteKeys] = useState<ReadonlySet<string> | null>(null)
  const filterFavoriteKeys = previewFavoriteKeys ?? favoriteKeys
  const savedVariants = useMemo(() => ownedVariants(drops), [drops])
  const variants = preview ? catalogPreview : savedVariants
  const showValue = collectionDisplay.sort === 'value'
  const matchesSearch = useMemo(() => createCardSearch(search), [search])
  const matchesFilters = useMemo(() => createCardFilter(filters), [filters])
  const filtered = useMemo(() => variants.filter(group => {
    const card = cardById.get(group.card.cardId)!
    return (!favoritesOnly || filterFavoriteKeys.has(variantKey(group.card))) && matchesFilters(group.card) && matchesSearch(card)
  }), [variants, matchesSearch, matchesFilters, favoritesOnly, filterFavoriteKeys])
  const filteredQuantity = filtered.reduce((sum, variant) => sum + variant.copies.length, 0)
  const allItems = useMemo(() => collectionView(variants, collectionDisplay), [variants, collectionDisplay])
  const visible = useMemo(() => {
    if (filtered.length === variants.length) return allItems
    const items = new Map(allItems.map(item => [item.key, item])), entries = new Map(allItems.flatMap(item => item.entries.map(entry => [entry.key, entry] as const)))
    return collectionView(filtered, collectionDisplay).map(item => {
      const original = items.get(item.key)
      if (original && original.entries.length === item.entries.length && original.entries.every((entry, index) => entry.key === item.entries[index].key)) return original
      return { ...item, entries: item.entries.map(entry => entries.get(entry.key) || entry) }
    })
  }, [filtered, variants, collectionDisplay, allItems])
  const viewerItem = visible.find(item => item.key === viewerKey)
  const close = useCallback(() => { setViewerKey(null); setPreviewFavoriteKeys(null) }, [])
  if (viewerKey && !viewerItem) { setViewerKey(null); setPreviewFavoriteKeys(null) }
  const openEntry = useCallback((entry: CollectionEntry) => { setPreviewFavoriteKeys(favoriteKeys); setViewerKey(allItems.find(item => item.entries.some(candidate => candidate.key === entry.key))?.key ?? entry.key) }, [favoriteKeys, allItems])
  const openPile = useCallback((key: string) => { setPreviewFavoriteKeys(favoriteKeys); setViewerKey(key) }, [favoriteKeys])
  async function changeDisplay(value: CollectionDisplay) {
    try { await updateSettings({ collectionDisplay: value }); setDisplayError('') } catch (e) { setDisplayError(errorText(e)) }
  }
  function renderEntry(entry: CollectionEntry) {
    return <CollectionEntryItem key={entry.key} entry={entry} showValue={showValue} onOpen={openEntry} />
  }
  return <>
    <div className="page-heading collection-heading"><div className="title-with-count"><h1 className="page-title">Collection</h1><span>{preview ? 'Mode dev' : filteredQuantity}</span></div><button type="button" className="text-button collection-display-trigger" aria-haspopup="dialog" aria-expanded={!!displayAnchor} onClick={event => { setDisplayError(''); setDisplayAnchor(event.currentTarget.getBoundingClientRect()) }}><SlidersHorizontal size={16} /> Affichage</button></div>
    {displayAnchor && <CollectionDisplayOptions value={collectionDisplay} onChange={changeDisplay} onClose={() => setDisplayAnchor(null)} anchor={displayAnchor} error={<ErrorNotice error={displayError} />} />}
    <div className="collection-tools">
      <CardSearchRow search={search} onSearchChange={setSearch} favoritesOnly={favoritesOnly} onToggleFavorites={() => setFavoritesOnly(value => !value)} />
      <CardFilters value={filters} onChange={setFilters} />
    </div>
    {variants.length ? <><CollectionGrid viewerOpen={!!viewerItem}>{visible.map(item => {
      if (item.entries.length === 1) return renderEntry(item.entries[0])
      const label = collectionDisplay.duplicates === 'show' ? `${item.entries.length} cartes` : `${item.variantCount} variantes`
      return <CollectionPileItem key={item.key} item={item} label={label} showValue={showValue} onOpen={openPile} />
    })}</CollectionGrid>{!visible.length && <EmptyState icon={<Layers3 size={24} />} title="Aucune carte">Essayez une autre sélection.</EmptyState>}</> : <EmptyState icon={<Layers3 size={25} />} title="La première vous attend.">Ouvrez votre premier booster.</EmptyState>}
    {viewerItem && <CardViewer entries={viewerItem.entries} preview={preview} onClose={close} />}
  </>
}

import { lazy, Suspense, useEffect, useMemo, useState, type MouseEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Gem, Layers3, PackageOpen, Recycle, Store, Users, X } from 'lucide-react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { db } from './storage/database'
import { readActiveDrops, readGameState } from './storage/gameState'
import { refreshRecharge } from './storage/services'
import { GameContext } from './components/useGame'
import { useDeadlineReached } from './components/useNow'
import { EVENT_ROTATION_AT } from './data/events'
import { CardSvgDefinitions } from './components/CollectibleCard'
import { errorText } from './components/format'
import { BoostersPage } from './pages/BoostersPage'
import { CollectionPage } from './pages/CollectionPage'
import { AtelierPage } from './pages/AtelierPage'
import { pruneOutbox } from './exchanges/outbox'
import { AccountGate } from './components/AccountGate'
import { UpdatePage } from './pages/UpdatePage'
import { BuildUpdateNotice } from './components/BuildUpdateNotice'
import { developmentOptionEnabled } from './settings/development'
import { useSettings } from './settings/useSettings'
const FragmentsPage = lazy(() => import('./pages/FragmentsPage').then(m => ({ default: m.FragmentsPage })))
const SendCardPage = lazy(() => import('./pages/SendCardPage').then(m => ({ default: m.SendCardPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })))
const ExchangesPage = lazy(() => import('./pages/ExchangesPage').then(m => ({ default: m.ExchangesPage })))
const ShopPage = lazy(() => import('./pages/ShopPage').then(m => ({ default: m.ShopPage })))
const ChangelogPage = lazy(() => import('./pages/ChangelogPage').then(m => ({ default: m.ChangelogPage })))

export default function App({ updateRequired = false }: { updateRequired?: boolean }) {
  const [pendingUpdate, setPendingUpdate] = useState(updateRequired)
  const navigate = useNavigate()
  return <><BuildUpdateNotice /><AccountGate>{pendingUpdate ? <Routes><Route path="/mise-a-jour" element={<UpdatePage onContinue={() => { setPendingUpdate(false); navigate('/', { replace: true }) }} />} /><Route path="*" element={<Navigate to="/mise-a-jour" replace />} /></Routes> : <ActiveApp />}</AccountGate></>
}

function ActiveApp() {
  const unlimitedFragments = developmentOptionEnabled('devUnlimitedFragments', useSettings())
  useEffect(() => {
    const root = document.documentElement
    const pointer = () => { root.dataset.inputMode = 'pointer' }
    const keyboard = (event: KeyboardEvent) => { if (['Tab', 'Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) root.dataset.inputMode = 'keyboard' }
    pointer()
    document.addEventListener('pointerdown', pointer, true)
    document.addEventListener('keydown', keyboard, true)
    return () => { document.removeEventListener('pointerdown', pointer, true); document.removeEventListener('keydown', keyboard, true) }
  }, [])
  const { pathname } = useLocation()
  const optionsView = pathname === '/parametres'
  const headerIdentity = useLiveQuery(() => optionsView ? db.identity.get('local') : undefined, [optionsView])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const state = useLiveQuery(() => readGameState())
  const drops = useLiveQuery(() => readActiveDrops())
  const game = useMemo(() => state && drops ? { ...state, drops } : undefined, [state, drops])
  const daily = state?.dailyShop
  const eventCutoffReached = useDeadlineReached(daily && daily.dayStart < EVENT_ROTATION_AT && daily.renewAt >= EVENT_ROTATION_AT ? EVENT_ROTATION_AT : undefined, state?.player.maxObservedClockAt ?? 0)
  const [toast, setToast] = useState('')
  const [compactNav, setCompactNav] = useState(false)
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 599px)')
    const update = () => setCompactNav(mobile.matches && window.scrollY > 56)
    update()
    window.addEventListener('scroll', update, { passive: true })
    mobile.addEventListener('change', update)
    return () => { window.removeEventListener('scroll', update); mobile.removeEventListener('change', update) }
  }, [])
  useEffect(() => {
    const resume = () => { if (document.visibilityState === 'visible') { pruneOutbox().catch(e => setToast(errorText(e))); refreshRecharge().catch(e => setToast(errorText(e))) } }
    pruneOutbox().catch(e => setToast(errorText(e)))
    const cleanup = setInterval(() => { pruneOutbox().catch(e => setToast(errorText(e))) }, 60_000)
    const persist = setInterval(() => { refreshRecharge().catch(e => setToast(errorText(e))) }, 60_000)
    document.addEventListener('visibilitychange', resume); window.addEventListener('focus', resume)
    return () => { clearInterval(persist); clearInterval(cleanup); document.removeEventListener('visibilitychange', resume); window.removeEventListener('focus', resume) }
  }, [])
  const nextFreePackAt = state?.player.nextFreePackAt
  useEffect(() => {
    if (nextFreePackAt === null || nextFreePackAt === undefined) return
    // Allow for a small clock correction before settling the recharge deadline.
    const timer = setTimeout(() => { refreshRecharge().catch(e => setToast(errorText(e))) }, Math.max(0, Math.min(2_147_483_647, nextFreePackAt - Date.now() + 250)))
    return () => clearTimeout(timer)
  }, [nextFreePackAt])
  useEffect(() => {
    if (eventCutoffReached) refreshRecharge().catch(e => setToast(errorText(e)))
  }, [eventCutoffReached])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 5000); return () => clearTimeout(timer) }, [toast])
  if (!game) return <div className="boot-screen"><span className="brand-glyph">b.</span></div>
  const nav = [
    pathname === '/'
      ? { to: '/boutique', label: 'Boutique', icon: <Store size={19} /> }
      : { to: '/', label: 'Boosters', icon: <PackageOpen size={19} /> },
    { to: '/collection', label: 'Collection', icon: <Layers3 size={19} /> },
    { to: '/atelier', label: 'Atelier', icon: <Recycle size={19} /> },
    { to: '/echanges', label: 'Amis', icon: <Users size={19} /> },
  ]
  const currentSection = (to: string) => pathname === to || (to === '/boutique' && pathname === '/') || (to === '/' && pathname.replace(/\/$/, '') === '/boutique')
  function revisitSection(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (!['/collection', '/atelier', '/echanges'].includes(to) || pathname.replace(/\/$/, '') !== to || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return <GameContext.Provider value={game}><CardSvgDefinitions /><div className="app-shell">
    <header className="site-header"><Link to="/parametres" className="brand" aria-label={optionsView ? 'Option TCG, paramètres' : 'Bizave TCG, paramètres'}>{optionsView ? 'option' : 'bizave'}<span>TCG</span><i /></Link>
      <nav className="desktop-nav" aria-label="Navigation principale">{nav.map(item => <Link key={item.to} to={item.to} onClick={event => revisitSection(event, item.to)} className={currentSection(item.to) ? 'active' : undefined} aria-current={pathname === item.to ? 'page' : undefined}>{item.label}</Link>)}</nav>
      <div className="header-actions"><>{optionsView ? <span className="header-player-id" aria-label={`ID joueur : ${headerIdentity?.playerUuid ?? 'Chargement…'}`}><small>ID</small><strong data-testid="player-id">{headerIdentity?.playerUuid ?? '…'}</strong></span> : <Link to="/fragments" className={`fragment-wallet ${pathname === '/fragments' ? 'active' : ''}`} aria-current={pathname === '/fragments' ? 'page' : undefined} aria-label={unlimitedFragments ? 'Fragments illimités' : `${game.player.fragments} fragments`} title="Fragments"><Gem size={16} /><strong>{unlimitedFragments ? '∞' : game.player.fragments}</strong></Link>}</></div>
    </header>
    <main className="main-content"><Suspense fallback={null}><Routes><Route path="/" element={<BoostersPage />} /><Route path="/mise-a-jour" element={<Navigate to="/" replace />} /><Route path="/boutique" element={<ShopPage />} /><Route path="/parametres" element={<SettingsPage />} /><Route path="/changelog" element={<ChangelogPage />} /><Route path="/collection" element={<CollectionPage />} /><Route path="/atelier" element={<AtelierPage />} /><Route path="/envoyer/:dropId" element={<SendCardPage />} /><Route path="/fragments" element={<FragmentsPage />} /><Route path="/echanges" element={<ExchangesPage />} /><Route path="*" element={<div className="empty-state"><h1>Page introuvable.</h1><Link to="/" className="primary-button">Retour</Link></div>} /></Routes></Suspense></main>
    <nav className={`mobile-nav${compactNav ? ' is-compact' : ''}`} aria-label="Navigation mobile">{nav.map(item => <Link key={item.to} to={item.to} onClick={event => revisitSection(event, item.to)} className={currentSection(item.to) ? 'active' : undefined} aria-current={pathname === item.to ? 'page' : undefined} aria-label={item.label}>{item.icon}<span>{item.label}</span></Link>)}</nav>
  </div>
    {toast && <div className="toast" role="status"><span>{toast}</span><button className="icon-button" aria-label="Masquer le message" onClick={() => setToast('')}><X size={15} /></button></div>}
  </GameContext.Provider>
}

type IntersectionCallback = (entry: IntersectionObserverEntry) => void
type IntersectionPool = {
  observer: IntersectionObserver
  callbacks: Map<Element, IntersectionCallback>
}

const intersectionPools = new Map<Element | null, Map<string, IntersectionPool>>()
const resizeCallbacks = new Map<Element, (width: number) => void>()
let resizeObserver: ResizeObserver | undefined

export function observeCardIntersection(target: Element, callback: IntersectionCallback, rootMargin = '0px') {
  const root = target.closest('dialog')
  let margins = intersectionPools.get(root)
  if (!margins) {
    margins = new Map()
    intersectionPools.set(root, margins)
  }
  let pool = margins.get(rootMargin)
  if (!pool) {
    const callbacks = new Map<Element, IntersectionCallback>()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) callbacks.get(entry.target)?.(entry)
    }, { root, rootMargin })
    pool = { observer, callbacks }
    margins.set(rootMargin, pool)
  }

  const { observer, callbacks } = pool
  let freshSince = 0
  callbacks.set(target, entry => { if (entry.time >= freshSince) callback(entry) })
  observer.observe(target)
  return {
    stop() {
      callbacks.delete(target)
      observer.unobserve(target)
      if (!callbacks.size) {
        observer.disconnect()
        margins.delete(rootMargin)
        if (!margins.size) intersectionPools.delete(root)
      }
    },
    refresh() {
      freshSince = performance.now()
      observer.unobserve(target)
      observer.observe(target)
    },
  }
}

export function observeCardResize(target: Element, callback: (width: number) => void) {
  const observer = resizeObserver ??= new ResizeObserver(entries => {
    for (const entry of entries) resizeCallbacks.get(entry.target)?.(entry.contentRect.width)
  })
  resizeCallbacks.set(target, callback)
  observer.observe(target)

  return () => {
    resizeCallbacks.delete(target)
    observer.unobserve(target)
    if (!resizeCallbacks.size) {
      observer.disconnect()
      resizeObserver = undefined
    }
  }
}

const pendingGrids = new WeakMap<Element, Set<() => void>>()

export function observeNearbyCard(slot: Element, setNearby: (nearby: boolean) => void) {
  const grid = slot.closest('.collection-grid')
  let nearby = false
  const observation = observeCardIntersection(slot, ({ isIntersecting }) => {
    if (grid?.hasAttribute('data-viewer-open')) {
      // The scroll lock can move the grid. Keep its faces, including the focus target.
      if (isIntersecting === nearby) pendingGrids.get(grid)?.delete(observation.refresh)
      else {
        let pending = pendingGrids.get(grid)
        if (!pending) {
          pending = new Set()
          pendingGrids.set(grid, pending)
        }
        pending.add(observation.refresh)
      }
      return
    }
    nearby = isIntersecting
    setNearby(nearby)
  }, '240px 0px')
  return () => {
    if (grid) pendingGrids.get(grid)?.delete(observation.refresh)
    observation.stop()
  }
}

export function refreshNearbyCards(grid: Element) {
  const pending = pendingGrids.get(grid)
  if (!pending) return
  pendingGrids.delete(grid)
  for (const refresh of pending) refresh()
}

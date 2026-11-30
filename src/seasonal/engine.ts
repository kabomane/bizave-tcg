import { getSeasonalPreview, registerSeasonalPreview, subscribeSeasonalPreview } from '../dev/seasonalPreview'
import { isSeasonActive, type SeasonWindow } from './calendar'
import './layers.css'

export type Palette = 'light' | 'dark'
export type Frame = {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  dt: number
  time: number
  palette: Palette
}

type Scene = {
  back?: (frame: Frame) => void
  front?: (frame: Frame) => void
  dispose?: () => void
}
type Season = SeasonWindow & { id: string; label: string; create: (width: number, height: number) => Scene }
type LayerName = 'back' | 'front'
type Layer = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D }

const seasons: Season[] = []
const scenes = new Map<string, Scene>()
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
let layers: Record<LayerName, Layer> | undefined
let width = 0, height = 0, pixelRatio = 1
let previousFrame = 0, animationFrame = 0

function createLayer(name: LayerName) {
  const canvas = document.createElement('canvas')
  canvas.dataset.seasonalLayer = name
  canvas.setAttribute('aria-hidden', 'true')
  const context = canvas.getContext('2d')
  return context ? { canvas, context } : undefined
}

function resize() {
  if (!layers) return
  width = window.innerWidth
  height = window.innerHeight
  pixelRatio = Math.min(window.devicePixelRatio, 2)
  for (const { canvas } of Object.values(layers)) {
    canvas.width = Math.round(width * pixelRatio)
    canvas.height = Math.round(height * pixelRatio)
  }
}

function paint({ canvas, context: ctx }: Layer, name: LayerName, dt: number, time: number, palette: Palette) {
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  for (const scene of scenes.values()) {
    const draw = scene[name]
    if (!draw) continue
    ctx.save()
    ctx.scale(pixelRatio, pixelRatio)
    draw({ ctx, width, height, dt, time, palette })
    ctx.restore()
  }
}

function tick(time: number) {
  if (!layers) return
  const dt = Math.min((time - previousFrame) / 1000, 0.05)
  const palette = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  previousFrame = time
  paint(layers.back, 'back', dt, time / 1000, palette)
  paint(layers.front, 'front', dt, time / 1000, palette)
  animationFrame = window.requestAnimationFrame(tick)
}

function start() {
  const back = createLayer('back'), front = createLayer('front')
  if (!back || !front) return
  layers = { back, front }
  document.body.append(back.canvas, front.canvas)
  resize()
  window.addEventListener('resize', resize)
  previousFrame = performance.now()
  animationFrame = window.requestAnimationFrame(tick)
}

function stop() {
  if (!layers) return
  window.cancelAnimationFrame(animationFrame)
  window.removeEventListener('resize', resize)
  layers.back.canvas.remove()
  layers.front.canvas.remove()
  layers = undefined
}

function sync() {
  const preview = import.meta.env.DEV ? getSeasonalPreview() : 'auto'
  const now = new Date()
  const active = motion.matches || document.hidden ? [] : seasons.filter(season =>
    preview === 'auto' ? isSeasonActive(season, now) : season.id === preview)

  for (const [id, scene] of scenes) {
    if (active.some(season => season.id === id)) continue
    scene.dispose?.()
    scenes.delete(id)
  }
  if (!active.length) { stop(); return }
  if (!layers) start()
  if (!layers) return
  for (const season of active) {
    if (!scenes.has(season.id)) scenes.set(season.id, season.create(width, height))
  }
  const themeIds = active.map(season => season.id).join(' ')
  for (const { canvas } of Object.values(layers)) {
    if (canvas.dataset.seasonalThemes !== themeIds) canvas.dataset.seasonalThemes = themeIds
  }
}

function boot() {
  motion.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('focus', sync)
  if (import.meta.env.DEV) subscribeSeasonalPreview(sync)
  sync()
  window.setInterval(sync, 1000)
}

export function defineSeason(season: Season) {
  seasons.push(season)
  if (import.meta.env.DEV) registerSeasonalPreview(season.id, season.label)
  if (seasons.length === 1) queueMicrotask(boot)
}

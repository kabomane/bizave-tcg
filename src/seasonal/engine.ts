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

type LayerName = 'back' | 'front'
type SceneLayers = Record<LayerName, HTMLElement>
type Scene = {
  back?: (frame: Frame) => void
  front?: (frame: Frame) => void
  mount?: (layers: SceneLayers) => void
  dispose?: () => void
}
type Season = SeasonWindow & { id: string; label: string; create: (width: number, height: number) => Scene }
type CanvasLayer = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D }

const seasons: Season[] = []
const scenes = new Map<string, { scene: Scene; nodes?: SceneLayers }>()
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
let layers: SceneLayers | undefined
let canvases: Record<LayerName, CanvasLayer> | undefined
let width = 0, height = 0, pixelRatio = 1
let previousFrame = 0, animationFrame = 0

function createLayer(name: LayerName) {
  const layer = document.createElement('div')
  layer.dataset.seasonalLayer = name
  layer.setAttribute('aria-hidden', 'true')
  return layer
}

function createCanvas() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  return context ? { canvas, context } : undefined
}

function resize() {
  if (!canvases) return
  width = window.innerWidth
  height = window.innerHeight
  pixelRatio = Math.min(window.devicePixelRatio, 2)
  for (const { canvas } of Object.values(canvases)) {
    canvas.width = Math.round(width * pixelRatio)
    canvas.height = Math.round(height * pixelRatio)
  }
}

function paint({ canvas, context: ctx }: CanvasLayer, name: LayerName, dt: number, time: number, palette: Palette) {
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  for (const { scene } of scenes.values()) {
    const draw = scene[name]
    if (!draw) continue
    ctx.save()
    ctx.scale(pixelRatio, pixelRatio)
    draw({ ctx, width, height, dt, time, palette })
    ctx.restore()
  }
}

function tick(time: number) {
  if (!canvases) return
  const dt = Math.min((time - previousFrame) / 1000, 0.05)
  const palette = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  previousFrame = time
  paint(canvases.back, 'back', dt, time / 1000, palette)
  paint(canvases.front, 'front', dt, time / 1000, palette)
  animationFrame = window.requestAnimationFrame(tick)
}

function startCanvas(containers: SceneLayers) {
  if (canvases) return
  const back = createCanvas(), front = createCanvas()
  if (!back || !front) return
  canvases = { back, front }
  containers.back.prepend(back.canvas)
  containers.front.prepend(front.canvas)
  resize()
  window.addEventListener('resize', resize)
  previousFrame = performance.now()
  animationFrame = window.requestAnimationFrame(tick)
}

function stopCanvas() {
  if (!canvases) return
  window.cancelAnimationFrame(animationFrame)
  window.removeEventListener('resize', resize)
  canvases.back.canvas.remove()
  canvases.front.canvas.remove()
  canvases = undefined
}

function addScene(season: Season, containers: SceneLayers) {
  const scene = season.create(window.innerWidth, window.innerHeight)
  if (!scene.mount) { scenes.set(season.id, { scene }); return }
  const nodes = { back: document.createElement('div'), front: document.createElement('div') }
  for (const name of ['back', 'front'] as const) {
    nodes[name].dataset.seasonalScene = season.id
    containers[name].append(nodes[name])
  }
  scene.mount(nodes)
  scenes.set(season.id, { scene, nodes })
}

function sync() {
  const preview = import.meta.env.DEV ? getSeasonalPreview() : 'auto'
  const now = new Date()
  const active = motion.matches || document.hidden ? [] : seasons.filter(season =>
    preview === 'auto' ? isSeasonActive(season, now) : season.id === preview)

  for (const [id, { scene, nodes }] of scenes) {
    if (active.some(season => season.id === id)) continue
    scene.dispose?.()
    nodes?.back.remove()
    nodes?.front.remove()
    scenes.delete(id)
  }
  if (!active.length) {
    stopCanvas()
    layers?.back.remove()
    layers?.front.remove()
    layers = undefined
    return
  }
  if (!layers) {
    layers = { back: createLayer('back'), front: createLayer('front') }
    document.body.append(layers.back, layers.front)
  }
  for (const season of active) {
    if (!scenes.has(season.id)) addScene(season, layers)
  }
  if ([...scenes.values()].some(({ scene }) => scene.back || scene.front)) startCanvas(layers)
  else stopCanvas()
  const themeIds = active.map(season => season.id).join(' ')
  for (const layer of Object.values(layers)) {
    if (layer.dataset.seasonalThemes !== themeIds) layer.dataset.seasonalThemes = themeIds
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

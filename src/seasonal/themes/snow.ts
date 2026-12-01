// Deux motifs de flocons sur les calques saisonniers, animés par des transformations CSS.
import { defineSeason } from '../engine'
import './snow.css'

const masks = [
  'M0 -12L-8 -19M0 -12L8 -19M0 -20L-5 -25M0 -20L5 -25',
  'M0 -15L-10 -23M0 -15L10 -23',
].map(branch => {
  const arms = Array.from({ length: 6 }, (_, index) =>
    `<path transform="rotate(${index * 60})" d="M0 0V-28${branch}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="translate(32 32)" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round">${arms}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})

function placeFlake(fall: HTMLElement) {
  fall.style.setProperty('--snow-x', `${Math.random() * 100}%`)
}

function createFlake(minSize: number, maxSize: number, speed: number) {
  const fall = document.createElement('div')
  const sway = document.createElement('div')
  const flake = document.createElement('div')
  const size = minSize + Math.random() * (maxSize - minSize)
  const velocity = speed * (0.6 + Math.random() * 0.8)
  const progress = Math.random()
  const drift = 0.3 + Math.random() * 0.7
  const swayTime = 2 * Math.PI / drift
  const spin = (Math.random() - 0.5) * 1.2

  fall.className = 'snow-fall'
  sway.className = 'snow-sway'
  flake.className = 'snow-flake'
  placeFlake(fall)
  fall.style.setProperty('--snow-size', `${size}px`)
  sway.style.setProperty('--snow-sway', `${18 / drift}px`)
  sway.style.setProperty('--snow-sway-time', `${swayTime}s`)
  sway.style.setProperty('--snow-sway-delay', `${-Math.random() * swayTime}s`)
  flake.style.setProperty('--snow-mask', masks[Math.random() < 0.5 ? 0 : 1])
  if (spin !== 0) {
    const spinTime = 2 * Math.PI / Math.abs(spin)
    flake.style.setProperty('--snow-spin', `${Math.sign(spin)}turn`)
    flake.style.setProperty('--snow-spin-time', `${spinTime}s`)
    flake.style.setProperty('--snow-spin-delay', `${-Math.random() * spinTime}s`)
  }
  sway.append(flake)
  fall.append(sway)

  function resize(height: number) {
    const travel = height + size
    const duration = travel / velocity
    fall.style.setProperty('--snow-travel', `${travel}px`)
    fall.style.setProperty('--snow-fall-time', `${duration}s`)
    fall.style.setProperty('--snow-fall-delay', `${-progress * duration}s`)
  }
  return { fall, resize }
}

function mountFlakes(layer: HTMLElement, minSize: number, maxSize: number, speed: number) {
  const flakes = Array.from({ length: 5 }, () => createFlake(minSize, maxSize, speed))
  const resize = (height: number) => { for (const flake of flakes) flake.resize(height) }
  resize(layer.clientHeight)
  layer.append(...flakes.map(flake => flake.fall))

  const observer = new ResizeObserver(([entry]) => resize(entry.contentRect.height))
  observer.observe(layer)
  const reposition = (event: AnimationEvent) => {
    if (event.animationName === 'snowFall' && event.target instanceof HTMLElement) placeFlake(event.target)
  }
  layer.addEventListener('animationiteration', reposition)
  return () => { observer.disconnect(); layer.removeEventListener('animationiteration', reposition) }
}

defineSeason({
  id: 'neige',
  label: 'Neige',
  start: { month: 12, day: 1 },
  end: { month: 12, day: 31, hour: 23, minute: 59 },
  create: () => {
    let disposeBack: (() => void) | undefined, disposeFront: (() => void) | undefined
    return {
      mount: ({ back, front }) => {
        disposeBack = mountFlakes(back, 6, 11, 22)
        disposeFront = mountFlakes(front, 14, 22, 50)
      },
      dispose: () => { disposeBack?.(); disposeFront?.() },
    }
  },
})
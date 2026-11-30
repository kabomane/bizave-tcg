// Neige : flocons à six branches qui tombent en tournant, sur les deux calques.
import { defineSeason, type Frame, type Palette } from '../engine'

const COLORS: Record<Palette, string> = {
  light: '140,155,178', // gris-bleu : le blanc serait invisible sur le parchemin #f3f1eb
  dark: '239,237,230',  // --ink du thème sombre (#efede6)
}

type Variant = 0 | 1
type Flake = {
  x: number; y: number; size: number; vy: number
  drift: number; phase: number; rot: number; vr: number; variant: Variant
}

const sprites = new Map<string, HTMLCanvasElement>()

// Chaque forme est dessinée une seule fois puis réutilisée (léger sur mobile).
function sprite(palette: Palette, variant: Variant) {
  const key = palette + variant
  const cached = sprites.get(key)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')!
  c.translate(32, 32)
  c.strokeStyle = `rgb(${COLORS[palette]})`
  c.lineWidth = 4.5
  c.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    c.save()
    c.rotate(i * Math.PI / 3)
    c.beginPath()
    c.moveTo(0, 0); c.lineTo(0, -28)
    if (variant === 0) {
      c.moveTo(0, -12); c.lineTo(-8, -19); c.moveTo(0, -12); c.lineTo(8, -19)
      c.moveTo(0, -20); c.lineTo(-5, -25); c.moveTo(0, -20); c.lineTo(5, -25)
    } else {
      c.moveTo(0, -15); c.lineTo(-10, -23); c.moveTo(0, -15); c.lineTo(10, -23)
    }
    c.stroke()
    c.restore()
  }
  sprites.set(key, canvas)
  return canvas
}

function flakes(count: number, minSize: number, maxSize: number, speed: number, width: number, height: number): Flake[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: minSize + Math.random() * (maxSize - minSize),
    vy: speed * (0.6 + Math.random() * 0.8),
    drift: 0.3 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 1.2,
    variant: Math.random() < 0.5 ? 0 : 1,
  }))
}

function layer(list: Flake[], alpha: number) {
  return ({ ctx, width, height, dt, time, palette }: Frame) => {
    ctx.globalAlpha = alpha
    for (const f of list) {
      f.y += f.vy * dt
      f.x += Math.sin(time * f.drift + f.phase) * 18 * dt
      f.rot += f.vr * dt
      const half = f.size / 2
      if (f.y > height + half) { f.y = -half; f.x = Math.random() * width }
      if (f.x > width + half) f.x = -half
      else if (f.x < -half) f.x = width + half
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.rot)
      ctx.drawImage(sprite(palette, f.variant), -half, -half, f.size, f.size)
      ctx.restore()
    }
  }
}

defineSeason({
  id: 'neige',
  label: 'Neige',
  start: { month: 12, day: 1 },                        // ← GARDE-FOU : début
  end: { month: 12, day: 31, hour: 23, minute: 59 },   // ← GARDE-FOU : fin
  create: (width, height) => ({
    // petits, lents, derrière le contenu
    back: layer(flakes(34, 6, 11, 22, width, height), 0.55),
    // gros, rapides, devant
    front: layer(flakes(10, 14, 22, 50, width, height), 0.85),
  }),
})

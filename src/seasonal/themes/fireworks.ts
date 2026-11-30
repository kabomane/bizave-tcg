// Feux d'artifice : des fusées montent du bas, explosent à leur sommet,
// les étincelles retombent en s'estompant.
import { defineSeason, type Frame, type Palette } from '../engine'

// Clair : teintes foncées et opaques pour rester lisibles sur le parchemin.
// Sombre : teintes claires, additionnées entre elles (effet lumineux).
const COLORS: Record<Palette, string[]> = {
  light: ['142,48,64', '184,137,46', '59,95,138', '62,106,82'],
  dark: ['214,140,154', '232,199,122', '143,180,224', '143,199,165', '239,237,230'],
}
const ROCKET_GRAVITY = 260 // px/s²
const SPARK_GRAVITY = 90

// `tone` (0 → 1) choisit la couleur dans la palette courante :
// une bascule clair/sombre en plein vol garde la même teinte relative.
type Rocket = { x: number; y: number; vy: number; tone: number }
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; tone: number }
type Show = { rockets: Rocket[]; sparks: Spark[] }

function launch(show: Show, width: number, height: number) {
  const apex = height * (0.12 + Math.random() * 0.3) // explosion entre 12 % et 42 % du haut
  show.rockets.push({
    x: width * (0.1 + Math.random() * 0.8),
    y: height + 10,
    vy: -Math.sqrt(2 * ROCKET_GRAVITY * (height + 10 - apex)),
    tone: Math.random(),
  })
}

function burst(show: Show, rocket: Rocket) {
  const count = 45 + Math.floor(Math.random() * 30)
  const secondTone = Math.random() < 0.3 ? Math.random() : rocket.tone // parfois bicolore
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2
    const speed = (70 + Math.random() * 100) * (0.7 + Math.random() * 0.3)
    show.sparks.push({
      x: rocket.x, y: rocket.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      age: 0, life: 1.1 + Math.random() * 0.6,
      tone: i % 2 ? secondTone : rocket.tone,
    })
  }
}

function layer(show: Show) {
  return ({ ctx, dt, palette }: Frame) => {
    const colors = COLORS[palette]
    const color = (tone: number) => colors[Math.floor(tone * colors.length) % colors.length]
    ctx.globalCompositeOperation = palette === 'dark' ? 'lighter' : 'source-over'
    ctx.lineCap = 'round'

    for (let i = show.rockets.length - 1; i >= 0; i--) {
      const r = show.rockets[i]
      r.vy += ROCKET_GRAVITY * dt
      r.y += r.vy * dt
      ctx.strokeStyle = `rgba(${color(r.tone)},0.9)`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(r.x, r.y)
      ctx.lineTo(r.x, r.y - r.vy * 0.06) // traînée sous la fusée
      ctx.stroke()
      if (r.vy >= -30) { burst(show, r); show.rockets.splice(i, 1) } // sommet atteint
    }

    const drag = Math.pow(0.25, dt) // freinage de l'air, indépendant du framerate
    for (let i = show.sparks.length - 1; i >= 0; i--) {
      const s = show.sparks[i]
      s.age += dt
      if (s.age >= s.life) { show.sparks.splice(i, 1); continue }
      s.vx *= drag
      s.vy = s.vy * drag + SPARK_GRAVITY * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      ctx.strokeStyle = `rgba(${color(s.tone)},${1 - s.age / s.life})`
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05)
      ctx.stroke()
    }
  }
}

defineSeason({
  id: 'feux',
  label: 'Feux d’artifice',
  start: { month: 1, day: 1, hour: 0, minute: 0 },     // ← GARDE-FOU : début
  end: { month: 1, day: 3, hour: 23, minute: 59 },     // ← GARDE-FOU : fin
  create: () => {
    const back: Show = { rockets: [], sparks: [] }
    const front: Show = { rockets: [], sparks: [] }
    const drawBack = layer(back)
    let next = 0.3
    return {
      back: frame => {
        next -= frame.dt
        if (next <= 0) {
          launch(Math.random() < 0.3 ? front : back, frame.width, frame.height) // ~30 % devant
          if (Math.random() < 0.25) launch(back, frame.width, frame.height)     // tirs doublés
          next = 0.5 + Math.random() * 0.9
        }
        drawBack(frame)
      },
      front: layer(front),
    }
  },
})

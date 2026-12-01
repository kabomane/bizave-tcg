import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import catalogue from './catalogue.json'
import christmasCards from './christmas-cards.json'
import thumbnails from './illustration-thumbnails.json'
import order from './card-order.json'

const directory = resolve('public/assets/cards')
const illustratedCards = [...catalogue, ...christmasCards]
const sources = new Set(illustratedCards.flatMap(card => Object.values(card.artwork)))
const references = new Set([...sources, ...Object.values(thumbnails)])
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])

describe('assets publiés', () => {
  it('résout les illustrations et les vignettes de toutes les cartes', () => {
    for (const url of references) expect(existsSync(resolve('public', url.slice(1))), url).toBe(true)
    expect(Object.keys(thumbnails).sort()).toEqual([...sources].filter(url => url.endsWith('.webp')).sort())
  })
  it('ne conserve aucun dossier retiré du catalogue', () => {
    const ids = new Set(illustratedCards.map(card => card.id))
    expect(readdirSync(directory, { withFileTypes: true }).filter(entry => !entry.isDirectory() || !ids.has(entry.name)).map(entry => entry.name)).toEqual([])
  })
  it('ne publie aucun PNG ni aucun fichier orphelin', () => {
    const files = walk(directory)
    expect(files.filter(file => /\.png$/i.test(file))).toEqual([])
    expect(files.map(file => '/assets/cards/' + relative(directory, file).replaceAll('\\', '/')).filter(url => !references.has(url))).toEqual([])
  })
  it('attribue une position à chaque carte de série et un numéro distinct à chaque promo', () => {
    expect(new Set(order).size).toBe(order.length)
    expect([...order].sort()).toEqual(catalogue.filter(card => !card.promoNumber).map(card => card.id).sort())
    const promoNumbers = catalogue.flatMap(card => card.promoNumber ? [card.promoNumber] : [])
    expect(new Set(promoNumbers).size).toBe(promoNumbers.length)
    for (const number of promoNumbers) expect(number).toMatch(/^PR-\d{3}$/)
  })
})

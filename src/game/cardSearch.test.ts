import { describe, expect, it } from 'vitest'
import { createCardSearch } from './cardSearch'

describe('recherche de cartes', () => {
  const card = { title: 'Matthieu étudiant', description: 'Anglais au Québec' }
  const matches = (query: string) => createCardSearch(query)(card)
  it('cherche dans le titre et la description, sans tenir compte des accents ou de la casse', () => {
    expect(matches('ETUDIANT')).toBe(true)
    expect(matches('quebec')).toBe(true)
    expect(matches('matthieu anglais')).toBe(true)
  })
  it('accepte une recherche vide et normalise les espaces', () => {
    expect(matches('   ')).toBe(true)
    expect(matches(' Matthieu   Québec ')).toBe(true)
  })
  it('exige que tous les termes soient présents', () => {
    expect(matches('Matthieu Japon')).toBe(false)
    expect(matches('inconnue')).toBe(false)
  })
})

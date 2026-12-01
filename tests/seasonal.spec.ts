import { expect, test } from '@playwright/test'
import { expandSettings } from './settings-helpers'

test.use({ timezoneId: 'Europe/Paris', reducedMotion: 'no-preference' })

test('les calques suivent les dates locales sans rechargement', async ({ page }) => {
  const snowStart = Date.parse('2026-11-30T23:00:00Z')
  await page.clock.install({ time: snowStart - 60_000 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Vos boosters' })).toBeVisible()
  const layers = page.locator('[data-seasonal-layer]')
  const canvases = layers.locator('canvas')

  await page.clock.pauseAt(snowStart - 1)
  await expect(layers).toHaveCount(0)
  await page.clock.runFor(1001)
  await expect(page.locator('[data-seasonal-themes="neige"]')).toHaveCount(2)
  await expect(canvases).toHaveCount(0)
  await expect(layers.locator('.snow-flake')).toHaveCount(10)

  await page.clock.setSystemTime(new Date('2026-12-31T22:59:58Z'))
  await page.clock.runFor(1000)
  await expect(page.locator('[data-seasonal-themes="neige"]')).toHaveCount(2)
  await page.clock.runFor(2000)
  await expect(page.locator('[data-seasonal-themes="feux"]')).toHaveCount(2)
  await expect(canvases).toHaveCount(2)
  await expect(layers.locator('.snow-flake')).toHaveCount(0)

  await page.clock.setSystemTime(new Date('2027-01-03T22:59:58Z'))
  await page.clock.runFor(1000)
  await expect(page.locator('[data-seasonal-themes="feux"]')).toHaveCount(2)
  await page.clock.runFor(2000)
  await expect(layers).toHaveCount(0)
})

test('le sélecteur de développement prévisualise les effets et respecte le mouvement réduit', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-01T12:00:00Z'))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/parametres?saison=neige')
  await expandSettings(page, 'development')
  const layers = page.locator('[data-seasonal-layer]')
  const select = page.getByRole('combobox', { name: 'Effet saisonnier' })
  await expect(select).toHaveText('Automatique')
  await expect(layers).toHaveCount(0)
  await select.press('ArrowDown')
  await page.getByRole('option', { name: 'Neige' }).press('Enter')
  await expect(page.locator('[data-seasonal-themes="neige"]')).toHaveCount(2)
  await expect(layers.last()).toHaveCSS('pointer-events', 'none')
  await expect(layers.last()).toHaveAttribute('aria-hidden', 'true')

  await select.click()
  await page.getByRole('option', { name: 'Feux d’artifice' }).click()
  await expect(page.locator('[data-seasonal-themes="feux"]')).toHaveCount(2)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(layers).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(layers).toHaveCount(2)

  await select.click()
  await page.getByRole('option', { name: 'Automatique' }).click()
  await expect(layers).toHaveCount(0)
})

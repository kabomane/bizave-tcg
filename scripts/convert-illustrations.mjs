import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import process from 'node:process'
import console from 'node:console'
import sharp from 'sharp'

const root = process.cwd(), cataloguePath = path.join(root, 'src/data/catalogue.json')
const christmasPath = path.join(root, 'src/data/christmas-cards.json')
const thumbnailsPath = path.join(root, 'src/data/illustration-thumbnails.json')
const originals = path.join(root, 'illustrations/originals'), publicRoot = path.join(root, 'public')
const args = process.argv.slice(2)
const thumbnailsOnly = args.length === 1 && args[0] === '--thumbnails'
if (args.length && !thumbnailsOnly && (args.length !== 2 || args[0] !== '--only' || !args[1])) throw new Error('Usage : npm run illustrations [-- --only <id> | --thumbnails]')
const only = args[1]
const catalogue = JSON.parse(await fs.readFile(cataloguePath, 'utf8'))
const christmas = JSON.parse(await fs.readFile(christmasPath, 'utf8'))
const previousThumbnails = JSON.parse(await fs.readFile(thumbnailsPath, 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '{}'
  throw error
}))
const byId = new Map(catalogue.map(card => [card.id, card]))
const entries = thumbnailsOnly ? [] : (await fs.readdir(originals, { withFileTypes: true }).catch(error => {
  if (error.code === 'ENOENT') throw new Error('Dossier illustrations/originals/ absent. Créez-le et déposez-y les originaux avant de lancer npm run illustrations.')
  throw error
})).filter(entry => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name)).sort((a, b) => a.name.localeCompare(b.name))
const unknown = entries.filter(entry => !byId.has(path.parse(entry.name).name))
if (unknown.length) throw new Error('Originaux sans carte dans le catalogue : ' + unknown.map(entry => entry.name).join(', '))
const ids = entries.map(entry => path.parse(entry.name).name)
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index)
if (duplicates.length) throw new Error('Plusieurs originaux pour une même carte : ' + [...new Set(duplicates)].join(', '))
if (only && (!byId.has(only) || !ids.includes(only))) throw new Error('Aucun original pour la carte : ' + only)

const fingerprint = buffer => createHash('sha256').update(buffer).digest('hex').slice(0, 10)
const thumbName = /^thumb\.[a-f0-9]{10}\.webp$/
function publicFile(url) {
  const file = path.resolve(publicRoot, url.replace(/^\//, ''))
  if (!file.startsWith(publicRoot + path.sep)) throw new Error('Chemin hors de public : ' + url)
  return file
}
async function writeAsset(url, buffer) {
  const file = publicFile(url)
  await fs.mkdir(path.dirname(file), { recursive: true })
  try { await fs.writeFile(file, buffer, { flag: 'wx' }) }
  catch (error) {
    if (error.code !== 'EEXIST') throw error
    if (!(await fs.readFile(file)).equals(buffer)) throw new Error('Fichier existant incohérent : ' + file, { cause: error })
  }
}
async function writeJson(file, value) {
  const contents = JSON.stringify(value, null, 2) + '\n'
  const previous = await fs.readFile(file, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return ''
    throw error
  })
  if (contents === previous) return
  const temporary = `${file}.${process.pid}.tmp`
  try {
    await fs.writeFile(temporary, contents)
    await fs.rename(temporary, file)
  } finally {
    await fs.rm(temporary, { force: true })
  }
}

// Validate and encode the whole selection before changing any published resource.
const converted = []
for (const entry of entries.filter(entry => !only || path.parse(entry.name).name === only)) {
  const id = path.parse(entry.name).name, source = path.join(originals, entry.name)
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error('Identifiant de carte invalide : ' + id)
  const metadata = await sharp(source).metadata()
  const swapped = metadata.orientation >= 5 && metadata.orientation <= 8
  const width = swapped ? metadata.height : metadata.width, height = swapped ? metadata.width : metadata.height
  if (Math.abs(width / height / (3 / 4) - 1) > .01) console.warn(`Avertissement ${id} : ratio ${width} × ${height}, recadrage au centre.`)
  if (width < 900 || height < 1200) console.warn(`Avertissement ${id} : source ${width} × ${height}, agrandissement à 900 × 1200.`)
  const buffer = await sharp(source).rotate().resize(900, 1200, { fit: 'cover', position: 'centre' }).toColourspace('srgb').webp({ quality: 85, effort: 6 }).toBuffer()
  const url = `/assets/cards/${id}/illustration.${fingerprint(buffer)}.webp`
  const card = byId.get(id)
  card.artwork.standard = url; card.artwork.fullArt = url
  converted.push({ id, buffer, url, sourceBytes: (await fs.stat(source)).size })
}

const sources = new Set([...catalogue, ...christmas].flatMap(card => Object.values(card.artwork)))
const staged = new Map(converted.map(item => [item.url, item.buffer]))
const thumbnails = {}
for (const url of [...sources].sort()) {
  const file = publicFile(url)
  const bytes = staged.get(url)
  if (!bytes) await fs.access(file).catch(error => { throw new Error('Asset manquant : ' + url, { cause: error }) })
  if (!url.endsWith('.webp')) continue
  const previous = previousThumbnails[url]
  if (!thumbnailsOnly && previous && path.posix.dirname(previous) === path.posix.dirname(url) && thumbName.test(path.posix.basename(previous)) &&
      await fs.access(publicFile(previous)).then(() => true, error => { if (error.code === 'ENOENT') return false; throw error })) {
    thumbnails[url] = previous
    continue
  }
  const image = sharp(bytes ?? file)
  const { width, height } = await image.metadata()
  if (width !== 900 || height !== 1200) continue
  const buffer = await image.resize(450, 600).webp({ quality: 80, effort: 6 }).toBuffer()
  const thumb = `${path.posix.dirname(url)}/thumb.${fingerprint(buffer)}.webp`
  thumbnails[url] = thumb
  staged.set(thumb, buffer)
}

for (const [url, buffer] of staged) await writeAsset(url, buffer)
await writeJson(thumbnailsPath, thumbnails)
if (!thumbnailsOnly) await writeJson(cataloguePath, catalogue)

const liveThumbnails = new Set(Object.values(thumbnails).map(publicFile))
const convertedFolders = new Set(converted.map(item => path.dirname(publicFile(item.url))))
const sourceFiles = new Set([...sources].map(publicFile))
const folders = new Set([...sourceFiles].map(file => path.dirname(file)))
for (const folder of folders) {
  for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    const file = path.join(folder, entry.name)
    if (thumbName.test(entry.name) && !liveThumbnails.has(file)) await fs.unlink(file)
    if (convertedFolders.has(folder) && !sourceFiles.has(file) && (/^illustration\./.test(entry.name) || entry.name === 'standard.svg' || entry.name === 'full-art.svg')) await fs.unlink(file)
  }
}
for (const item of converted) {
  console.log(`${item.id} : ${item.sourceBytes} → ${item.buffer.length} octets (${path.posix.basename(item.url)})`)
}
console.log(`Total : ${converted.length} illustration(s), ${converted.reduce((sum, item) => sum + item.sourceBytes, 0)} → ${converted.reduce((sum, item) => sum + item.buffer.length, 0)} octets.`)
console.log(`Vignettes : ${liveThumbnails.size}.`)

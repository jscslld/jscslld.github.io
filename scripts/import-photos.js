import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../', import.meta.url))
const albums = JSON.parse(await readFile(join(root, 'photo-albums.json'), 'utf8'))
const imageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff'])
const groups = []
const ids = new Set()

for (const { date, slug, title } of albums.sort((a, b) => b.date.localeCompare(a.date))) {
  const id = `${date}-${slug}`
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    || !title || ids.has(id)) {
    throw new Error(`Invalid album configuration: ${id}`)
  }
  ids.add(id)
  const source = join(root, 'photo-originals', id)
  const url = `/assets/photos/albums/${id}`
  const output = join(root, 'public', url.slice(1))
  const files = (await readdir(source, { withFileTypes: true }))
  const names = files.filter(file => file.isFile() && imageExtensions.has(extname(file.name).toLowerCase()))
    .map(file => file.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  if (!names.length) throw new Error(`No photos found: ${id}`)
  await mkdir(output, { recursive: true })

  const photos = []
  const imported = new Set()
  for (const name of names) {
    const bytes = await readFile(join(source, name))
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12)
    if (imported.has(hash)) continue
    imported.add(hash)
    const base = `${slug}-${hash}`
    const full = `${base}.webp`
    const thumb = `${base}-thumb.webp`
    const image = sharp(bytes).rotate()
    const [thumbnail] = await Promise.all([
      image.clone().resize({ width: 760, height: 760, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 86 }).toFile(join(output, thumb)),
      image.resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 90 }).toFile(join(output, full)),
    ])
    photos.push({ full: `${url}/${full}`, thumb: `${url}/${thumb}`, alt: `${title} · Photo ${photos.length + 1}`, width: thumbnail.width, height: thumbnail.height })
  }
  groups.push({ id, date, title, photos })
  console.log(`${date}  ${title}  (${photos.length})`)
}

await writeFile(join(root, 'src/content/photos.generated.json'), JSON.stringify(groups, null, 2) + '\n')

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { publications } from '../src/content/research.js'

const dist = new URL('../dist/', import.meta.url)
const template = await readFile(new URL('index.html', dist), 'utf8')

const pages = [
  { path: 'photos/', title: 'Photos' },
  ...publications.filter(paper => paper.abstract).map(paper => ({
    path: `publication/${paper.id}/`,
    title: paper.title,
  })),
]

for (const { path, title } of pages) {
  const page = new URL(path, dist)
  const escapedTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  await mkdir(page, { recursive: true })
  await writeFile(new URL('index.html', page), template.replace(/<title>.*?<\/title>/, () => `<title>${escapedTitle} · Lidong Lu</title>`))
}

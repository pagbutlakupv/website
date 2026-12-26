/**
 * Archives all public content of the current site to `content-archive/`.
 *
 *   node src/scripts/import-content/fetch.ts            # fetch, resuming if interrupted
 *   node src/scripts/import-content/fetch.ts --refresh  # also re-download the raw JSON
 *   node src/scripts/import-content/fetch.ts --verify   # check files against the manifest, offline
 */
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { access, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'

const SITE_URL = 'https://pagbutlak.org'
const ARCHIVE_DIR = path.resolve('content-archive')
const RAW_DIR = path.join(ARCHIVE_DIR, 'raw')
const MANIFEST_PATH = path.join(ARCHIVE_DIR, 'manifest.json')
const RESOURCES = ['posts', 'pages', 'media', 'categories', 'tags', 'users', 'comments']
const PAGE_SIZE = 100
const CONCURRENCY = 4
const MAX_ATTEMPTS = 3
const TIMEOUT_MS = 5 * 60 * 1000

type Item = {
  id: number
  source_url?: string
  media_details?: { filesize?: number }
  content?: { rendered: string }
}
type ResourceSummary = { reportedTotal: number; saved: number }
type Download = { urls: string[]; file: string; expectedSize?: number }
type Failure = { file: string; error: string }
type ArchivedFile = { size: number; sha256: string }
type Manifest = {
  source: string
  fetchedAt: string
  resources: Record<string, ResourceSummary>
  sizeMismatches: string[]
  files: Record<string, ArchivedFile>
}

const main = async () => {
  if (process.argv.includes('--verify')) return verify()

  const summaryPath = path.join(RAW_DIR, 'summary.json')
  if (process.argv.includes('--refresh') || !(await exists(summaryPath))) {
    await fetchRaw({ summaryPath })
  }

  const { fetchedAt, resources } = JSON.parse(await readFile(summaryPath, 'utf8')) as Pick<
    Manifest,
    'fetchedAt' | 'resources'
  >
  const downloads = await listDownloads()
  const failures = await downloadAll(downloads)

  const files = await hashArchive()
  const sizeMismatches = downloads
    .filter(({ file, expectedSize }) => {
      const archived = files[file]
      return archived && expectedSize && archived.size !== expectedSize
    })
    .map(({ file }) => file)

  const manifest: Manifest = { source: SITE_URL, fetchedAt, resources, sizeMismatches, files }
  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2))

  console.table(resources)
  console.log(`Media: ${downloads.length - failures.length}/${downloads.length} archived`)
  if (sizeMismatches.length) console.warn('Size differs from the reported size:', sizeMismatches)
  if (failures.length) {
    console.error('Failed downloads (rerun to retry):', failures)
    process.exitCode = 1
  }
}

/** Saves responses byte for byte, replacing the previous copy only once everything succeeded. */
const fetchRaw = async ({ summaryPath }: { summaryPath: string }) => {
  const stagingDir = `${RAW_DIR}.partial`
  await rm(stagingDir, { recursive: true, force: true })
  await mkdir(stagingDir, { recursive: true })

  const summaries = await Promise.all(
    RESOURCES.map(async (resource) => {
      let page = 1
      let pageCount = 1
      let reportedTotal = 0
      const ids = new Set<number>()

      for (; page <= pageCount; page++) {
        const url = `${SITE_URL}/wp-json/wp/v2/${resource}?per_page=${PAGE_SIZE}&page=${page}&orderby=id&order=asc`
        const response = await request(url)
        const body = await response.text()
        pageCount = Number(response.headers.get('x-wp-totalpages'))
        reportedTotal = Number(response.headers.get('x-wp-total'))
        for (const { id } of JSON.parse(body) as Item[]) ids.add(id)
        await writeFile(path.join(stagingDir, `${resource}-${page}.json`), body)
      }

      return [resource, { reportedTotal, saved: ids.size }] as const
    }),
  )

  const sitemap = await request(`${SITE_URL}/sitemap-1.xml`)
  await writeFile(path.join(stagingDir, 'sitemap-1.xml'), await sitemap.text())

  const summary = { fetchedAt: new Date().toISOString(), resources: Object.fromEntries(summaries) }
  await writeFile(
    path.join(stagingDir, path.basename(summaryPath)),
    JSON.stringify(summary, null, 2),
  )

  await rm(RAW_DIR, { recursive: true, force: true })
  await rename(stagingDir, RAW_DIR)
}

/** Combines the media library with uploads that only appear in post and page bodies. */
const listDownloads = async (): Promise<Download[]> => {
  const downloads = new Map<string, Download>()

  for (const { source_url: url, media_details: details } of await readRaw('media')) {
    if (!url) continue
    const file = toArchivePath(url)
    downloads.set(file, { urls: [url], file, expectedSize: details?.filesize })
  }

  for (const { content } of [...(await readRaw('posts')), ...(await readRaw('pages'))]) {
    const uploads = content?.rendered.match(/\/wp-content\/uploads\/[^\s"'<>?&]+/g) ?? []

    for (const upload of uploads) {
      const url = `${SITE_URL}${upload}`
      // Bodies may point to a resized copy, e.g. photo-1024x768.jpg
      const originalUrl = url.replace(/-\d+x\d+(?=\.\w+$)/, '')
      const file = toArchivePath(originalUrl)
      const isArchived = downloads.has(file) || downloads.has(toArchivePath(url))
      if (!isArchived) downloads.set(file, { urls: [...new Set([originalUrl, url])], file })
    }
  }

  return [...downloads.values()]
}

const toArchivePath = (url: string) => {
  const { pathname } = new URL(url)
  const relativePath = decodeURIComponent(pathname).replace(/^\/(wp-content\/uploads\/)?/, '')
  const file = path.posix.join('media', relativePath)
  if (!file.startsWith('media/')) throw new Error(`Unsafe media path: ${url}`)
  return file
}

const downloadAll = async (downloads: Download[]) => {
  const queue = [...downloads]
  const failures: Failure[] = []
  let completed = 0

  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        await download(next)
      } catch (error) {
        failures.push({ file: next.file, error: String(error) })
      }
      completed++
      if (completed % 50 === 0) console.log(`${completed}/${downloads.length}`)
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, work))
  return failures
}

const download = async ({ urls, file }: Download) => {
  const destination = path.join(ARCHIVE_DIR, file)
  if (await exists(destination)) return

  await mkdir(path.dirname(destination), { recursive: true })
  const partial = `${destination}.partial`
  let lastError: unknown

  for (const url of urls) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        const response = await request(url)
        if (!response.body) throw new Error(`Empty response: ${url}`)
        await pipeline(
          Readable.fromWeb(response.body as ReadableStream),
          createWriteStream(partial),
        )

        const { size } = await stat(partial)
        const announcedSize = Number(response.headers.get('content-length'))
        const isTruncated = !response.headers.has('content-encoding') && announcedSize > size
        if (size === 0 || isTruncated) throw new Error(`Incomplete download: ${url}`)

        await rename(partial, destination)
        return
      } catch (error) {
        lastError = error
        await rm(partial, { force: true })
        if (error instanceof NotFoundError) break
        if (attempt < MAX_ATTEMPTS) await wait(attempt * 2000)
      }
    }
  }

  throw lastError
}

const verify = async () => {
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf8')) as Manifest
  const files = await hashArchive()
  const damaged = Object.keys(manifest.files).filter(
    (file) => files[file]?.sha256 !== manifest.files[file].sha256,
  )
  const untracked = Object.keys(files).filter((file) => !manifest.files[file])

  console.log(`${Object.keys(manifest.files).length - damaged.length} files intact`)
  if (untracked.length) console.warn('Not in the manifest:', untracked)
  if (damaged.length) {
    console.error('Missing or changed:', damaged)
    process.exitCode = 1
  }
}

const hashArchive = async () => {
  const files: Record<string, ArchivedFile> = {}

  for (const directory of ['raw', 'media']) {
    const root = path.join(ARCHIVE_DIR, directory)
    if (!(await exists(root))) continue
    const entries = await readdir(root, { recursive: true, withFileTypes: true })

    for (const entry of entries) {
      if (!entry.isFile() || entry.name.endsWith('.partial')) continue
      const absolutePath = path.join(entry.parentPath, entry.name)
      const hash = createHash('sha256')
      await pipeline(createReadStream(absolutePath), hash)
      const file = path.relative(ARCHIVE_DIR, absolutePath).split(path.sep).join('/')
      files[file] = { size: (await stat(absolutePath)).size, sha256: hash.digest('hex') }
    }
  }

  return Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)))
}

const readRaw = async (resource: string): Promise<Item[]> => {
  const names = await readdir(RAW_DIR)
  const pages = names.filter((name) => name.startsWith(`${resource}-`) && name.endsWith('.json'))
  const contents = await Promise.all(
    pages.map((name) => readFile(path.join(RAW_DIR, name), 'utf8')),
  )
  return contents.flatMap((content) => JSON.parse(content) as Item[])
}

class NotFoundError extends Error {}

const request = async (url: string) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (response.status === 404) throw new NotFoundError(`404: ${url}`)
  if (!response.ok) throw new Error(`${response.status}: ${url}`)
  return response
}

const exists = async (file: string) =>
  access(file).then(
    () => true,
    () => false,
  )

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

await main()

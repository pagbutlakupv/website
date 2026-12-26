/**
 * Imports `content-archive/` into the configured database. Articles, people and categories are
 * matched by slug, media by filename. Existing documents are left alone unless IMPORT_UPDATE=1 is set,
 * which overwrites article bodies, sections and credits (including edits made in the CMS) and
 * fills in missing bios and avatars.
 *
 *   docker compose exec payload pnpm payload run src/scripts/import-content/load.ts
 *   docker compose exec -e IMPORT_UPDATE=1 payload pnpm payload run src/scripts/import-content/load.ts
 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import config from '@payload-config'
import {
  convertHTMLToLexical,
  editorConfigFactory,
  type SanitizedServerEditorConfig,
} from '@payloadcms/richtext-lexical'
// @ts-expect-error -- jsdom ships without types
import { JSDOM } from 'jsdom'
import type { Payload, PayloadRequest, RichTextField } from 'payload'
import { createLocalReq, getPayload } from 'payload'
import sharp from 'sharp'

import type { Article, Media, Person } from '@/payload-types'

const ARCHIVE_DIR = path.resolve('content-archive')
const SITE_HOSTS = ['pagbutlak.org', 'www.pagbutlak.org']
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_IMAGE_WIDTH = 2560
const MEDIA_CONCURRENCY = 3
const SECTION_CATEGORIES = ['about', 'features', 'kultura', 'news', 'opinions', 'uncategorized']
const SHOULD_UPDATE = process.env.IMPORT_UPDATE === '1'
const EDITORIAL_BOARD = 'Pagbutlak Editorial Board'
const EDITORIAL_BOARD_BLURB = /^The Pagbutlak editors represents?\b/
const BLURB_TERMS =
  /\b(student|sophomore|junior|senior|freshman|major|mag-aaral|pag-aaral|instructor|author|member|pseudonym|Juris Doctor|Pagbutlak)\b/i
const TOP_LABELS = /^(news|opinion|essay|editorial|in-depth|features?|kultura)$/i
const TOP_DATE = /^[A-Z][a-z]+ \d{1,2}, \d{4}$/

type Rendered = { rendered: string }
type RawTerm = { id: number; name: string; slug: string }
type RawMedia = {
  id: number
  source_url: string
  mime_type: string
  alt_text: string
  caption: Rendered
}
type RawPost = {
  id: number
  slug: string
  date_gmt: string
  title: Rendered
  excerpt: Rendered
  content: Rendered
  featured_media: number
  categories: number[]
}
type Role = NonNullable<Article['credits']>[number]['role']
type Credit = { role: Role; name: string }
type Mapping = { section: Article['section']; credits: Credit[] }
type Content = Article['content']
type Node = Content['root']['children'][number]
type MediaIndex = Map<string, { id: number; filename: string }>
type Context = { payload: Payload; req: PayloadRequest; editorConfig: SanitizedServerEditorConfig }
type Block = { kind: 'html'; html: string } | { kind: 'image'; file: string }

const main = async () => {
  const payload = await getPayload({ config })
  const admins = await payload.find({
    collection: 'users',
    limit: 1,
    where: { role: { equals: 'admin' } },
  })
  if (!admins.docs[0]) throw new Error('Create an admin user first.')

  const req = await createLocalReq(
    { user: { ...admins.docs[0], collection: 'users' }, context: { disableRevalidate: true } },
    payload,
  )
  const field = payload.collections.articles.config.flattenedFields.find(
    ({ name }) => name === 'content',
  ) as RichTextField
  const context: Context = { payload, req, editorConfig: editorConfigFactory.fromField({ field }) }

  const posts = (await readRaw<RawPost>('posts')).sort((a, b) => a.id - b.id)
  const mappings = await readMappings()
  const warnings: string[] = []

  const media = await loadMedia({ ...context, posts, warnings })
  const categories = await loadCategories(context)
  const people = await loadPeople({ ...context, posts, mappings, media })
  const { created, updated } = await loadArticles({
    ...context,
    posts,
    mappings,
    media,
    categories,
    people,
    warnings,
  })

  await loadRedirects({ ...context, posts })

  await writeFile(path.join(ARCHIVE_DIR, 'import-report.json'), JSON.stringify(warnings, null, 2))
  console.log(
    `Articles created: ${created}, updated: ${updated}, total: ${posts.length}. Warnings: ${warnings.length}`,
  )
  warnings.forEach((warning) => console.warn(`- ${warning}`))
  await payload.destroy()
}

const loadMedia = async ({
  payload,
  req,
  editorConfig,
  posts,
  warnings,
}: Context & { posts: RawPost[]; warnings: string[] }) => {
  const captions = collectCaptions(posts)
  const index: MediaIndex = new Map()
  const queue = await readRaw<RawMedia>('media')
  const total = queue.length

  const work = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const file = toUploadPath(item.source_url)
      if (!file || item.mime_type.startsWith('video/')) {
        warnings.push(`Video not imported: ${item.source_url}`)
        continue
      }

      const { original, name, mimetype } = await readUpload(file)
      const existing = await payload.find({
        collection: 'media',
        limit: 1,
        where: { filename: { equals: name } },
        req,
      })
      let doc: Media | undefined = existing.docs[0]

      if (!doc) {
        const caption = toText(item.caption.rendered) || captions.get(file)
        const isPdf = mimetype === 'application/pdf'
        const isDamaged = !isPdf && !(await isDecodable(original))
        if (isDamaged) warnings.push(`Damaged image re-encoded, check it: ${file}`)
        const data =
          isPdf || (!isDamaged && original.length <= MAX_IMAGE_BYTES)
            ? original
            : await reencode({ original, mimetype })

        doc = await payload.create({
          collection: 'media',
          data: {
            alt: item.alt_text || undefined,
            caption: caption
              ? convertHTMLToLexical({ editorConfig, html: `<p>${escapeHtml(caption)}</p>`, JSDOM })
              : undefined,
          },
          file: { data, name, mimetype, size: data.length },
          req: { ...req, context: { ...req.context } } as PayloadRequest,
        })
      }

      // Payload renames uploads whose filename is taken, e.g. by files left from a failed run
      if (doc.filename !== name) {
        throw new Error(`Expected ${name} but saved ${doc.filename}. Remove both, then rerun.`)
      }

      index.set(file, { id: doc.id, filename: doc.filename! })
      if (index.size % 50 === 0) console.log(`Media ${index.size}/${total}`)
    }
  }

  await Promise.all(Array.from({ length: MEDIA_CONCURRENCY }, work))
  return index
}

const readUpload = async (file: string) => {
  const original = await readFile(path.join(ARCHIVE_DIR, 'media', file))
  const name = file.toLowerCase().replace(/[^a-z0-9._-]+/g, '-')
  if (name.endsWith('.pdf')) return { original, name, mimetype: 'application/pdf' }

  // Some files have an extension that doesn't match their format
  const { format } = await sharp(original).metadata()
  const isOversized = original.length > MAX_IMAGE_BYTES
  const outputFormat = isOversized ? 'webp' : format
  const extension = outputFormat === 'jpeg' ? 'jpg' : outputFormat
  return {
    original,
    name: `${name.replace(/\.[^.]+$/, '')}.${extension}`,
    mimetype: `image/${outputFormat}`,
  }
}

const isDecodable = async (image: Buffer) =>
  sharp(image)
    .stats()
    .then(
      () => true,
      () => false,
    )

const reencode = async ({ original, mimetype }: { original: Buffer; mimetype: string }) =>
  sharp(original, { failOn: 'none' })
    .rotate()
    .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
    .toFormat(mimetype.replace('image/', '') as 'webp', { quality: 90 })
    .toBuffer()

const collectCaptions = (posts: RawPost[]) => {
  const captions = new Map<string, string>()
  for (const { content } of posts) {
    for (const figure of parse(content.rendered).querySelectorAll('figure')) {
      const images = figure.querySelectorAll('img')
      const caption = figure.querySelector('figcaption')?.textContent?.trim()
      const file = images.length === 1 && toUploadPath(images[0].src)
      if (file && caption) captions.set(file, caption)
    }
  }
  return captions
}

const loadCategories = async ({ payload, req }: Context) => {
  const index = new Map<number, number>()
  for (const { id, name, slug } of await readRaw<RawTerm>('categories')) {
    if (SECTION_CATEGORIES.includes(slug)) continue
    const existing = await payload.find({
      collection: 'categories',
      limit: 1,
      where: { slug: { equals: slug } },
      req,
    })
    const doc =
      existing.docs[0] ??
      (await payload.create({
        collection: 'categories',
        data: { title: toText(name), slug },
        req,
      }))
    index.set(id, doc.id)
  }
  return index
}

const loadPeople = async ({
  payload,
  req,
  posts,
  mappings,
  media,
}: Context & { posts: RawPost[]; mappings: Map<number, Mapping>; media: MediaIndex }) => {
  const portraits = await loadPortraits({ payload, req, posts, mappings, media })
  const rolesByName = new Map<string, Set<Role>>()
  for (const { credits } of mappings.values()) {
    for (const { name, role } of credits) {
      rolesByName.set(name, (rolesByName.get(name) ?? new Set()).add(role))
    }
  }

  const index = new Map<string, number>()
  for (const [name, roles] of rolesByName) {
    const slug = toSlug(name)
    const existing = await payload.find({
      collection: 'people',
      limit: 1,
      where: { slug: { equals: slug } },
      req,
    })
    const doc =
      existing.docs[0] ??
      (await payload.create({
        collection: 'people',
        data: {
          name,
          slug,
          affiliation: 'staff',
          position: toPosition(roles),
          // Hidden from the staff page until editors confirm who is current
          isActive: false,
          bio: findBio({ name, posts, mappings }),
          avatar: portraits.get(name),
        },
        req,
      }))
    if (SHOULD_UPDATE && (!doc.bio || !doc.avatar)) {
      const data = {
        bio: doc.bio || findBio({ name, posts, mappings }),
        avatar: doc.avatar || portraits.get(name),
      }
      await payload.update({ collection: 'people', id: doc.id, data, req })
    }
    index.set(name, doc.id)
  }
  return index
}

/** Maps names to media, from the newest author card or else a file in `avatars/` named by slug. */
const loadPortraits = async ({
  payload,
  req,
  posts,
  mappings,
  media,
}: Omit<Context, 'editorConfig'> & {
  posts: RawPost[]
  mappings: Map<number, Mapping>
  media: MediaIndex
}) => {
  const portraits = new Map<string, number>()
  for (const { id, content } of posts) {
    const names = toNames(mappings.get(id)?.credits ?? [])
    for (const { name, image } of findAuthorCards({ body: parse(content.rendered), names })) {
      const upload = media.get(toUploadPath(image.src) ?? '')
      if (upload) portraits.set(name, upload.id)
    }
  }

  const directory = path.join(ARCHIVE_DIR, 'avatars')
  const files = await readdir(directory).catch(() => [])
  for (const name of new Set([...mappings.values()].flatMap(({ credits }) => toNames(credits)))) {
    const file = files.find((candidate) => path.parse(candidate).name === toSlug(name))
    if (!file || portraits.has(name)) continue

    const filename = `avatar-${file}`
    const existing = await payload.find({
      collection: 'media',
      limit: 1,
      where: { filename: { equals: filename } },
      req,
    })
    const data = await readFile(path.join(directory, file))
    const doc =
      existing.docs[0] ??
      (await payload.create({
        collection: 'media',
        data: { alt: name },
        file: { data, name: filename, mimetype: 'image/png', size: data.length },
        req,
      }))
    portraits.set(name, doc.id)
  }
  return portraits
}

/** Finds the boxes that pair an author's portrait with their blurb. */
const findAuthorCards = ({ body, names }: { body: HTMLElement; names: string[] }) =>
  [...body.querySelectorAll('p, .wp-block-post-author-biography')].flatMap((element) => {
    const text = normalize(element.textContent)
    const name = names.find((candidate) => isAuthorBlurb({ text, names: [candidate] }))
    const images = element
      .closest('.wp-block-columns, .wp-block-media-text')
      ?.querySelectorAll('img')
    return name && images?.length === 1 ? [{ name, image: images[0] }] : []
  })

const toNames = (credits: Credit[]) => [...new Set(credits.map(({ name }) => name))]

const toPosition = (roles: Set<Role>): Person['position'] => {
  if (roles.has('writer')) return 'staff-writer'
  return roles.has('photographer') ? 'staff-photographer' : 'staff-artist'
}

/** Uses the author blurb from the person's most recent post. */
const findBio = ({
  name,
  posts,
  mappings,
}: {
  name: string
  posts: RawPost[]
  mappings: Map<number, Mapping>
}) => {
  for (const { id, content } of [...posts].reverse()) {
    const isWriter = mappings.get(id)?.credits.some((c) => c.name === name && c.role === 'writer')
    if (!isWriter) continue
    const paragraphs = [...parse(content.rendered).querySelectorAll('p')]
      .map(({ textContent }) => normalize(textContent))
      .filter(Boolean)
    const blurb = paragraphs
      .slice(-4)
      .reverse()
      .find((text) => isAuthorBlurb({ text, names: [name] }))
    if (blurb) return blurb
  }
}

const isAuthorBlurb = ({ text, names }: { text: string; names: string[] }) => {
  if (names.includes(EDITORIAL_BOARD) && EDITORIAL_BOARD_BLURB.test(text)) return true

  const opening = text.slice(0, 60).toLowerCase()
  const isAboutAuthor = names
    .filter((name) => name !== EDITORIAL_BOARD)
    .some((name) => opening.includes(name.split(' ').at(-1)!.toLowerCase()))
  return isAboutAuthor && text.length > 55 && text.length < 450 && BLURB_TERMS.test(text)
}

const loadArticles = async ({
  payload,
  req,
  editorConfig,
  posts,
  mappings,
  media,
  categories,
  people,
  warnings,
}: Context & {
  posts: RawPost[]
  mappings: Map<number, Mapping>
  media: MediaIndex
  categories: Map<number, number>
  people: Map<string, number>
  warnings: string[]
}) => {
  const files = new Map(
    (await readRaw<RawMedia>('media')).map(({ id, source_url }) => [id, toUploadPath(source_url)]),
  )
  let created = 0
  let updated = 0

  for (const post of posts) {
    const mapping = mappings.get(post.id)
    if (!mapping) throw new Error(`No mapping for ${post.slug}`)

    const slug = toArticleSlug(post.slug)
    const existing = await payload.find({
      collection: 'articles',
      limit: 1,
      where: { slug: { equals: slug } },
      req,
    })
    if (existing.docs[0] && !SHOULD_UPDATE) continue

    const title = toText(post.title.rendered)
    const heroFile = files.get(post.featured_media)
    const heroImage = heroFile ? media.get(heroFile)?.id : undefined
    const warn = (message: string) => warnings.push(`${slug}: ${message}`)
    const blocks = toBlocks({
      html: post.content.rendered,
      names: toNames(mapping.credits),
      media,
      warn,
    })
    const { credits } = mapping
    const body = dropAuthorFooter({
      blocks: dropRepeatedHeader({ blocks, credits, heroFile }),
      credits,
    })
    const articleCredits = credits.map(({ role, name }) => ({ role, person: people.get(name)! }))
    const content = toContent({ blocks: body, media, editorConfig })

    if (existing.docs[0]) {
      await payload.update({
        collection: 'articles',
        id: existing.docs[0].id,
        data: { content, section: mapping.section, credits: articleCredits },
        req,
      })
      updated++
      continue
    }

    await payload.create({
      collection: 'articles',
      data: {
        title,
        slug,
        section: mapping.section,
        heroImage,
        content,
        categories: post.categories.flatMap((id) => categories.get(id) ?? []),
        credits: articleCredits,
        publishedAt: `${post.date_gmt}.000Z`,
        meta: { title, description: toDescription(post.excerpt.rendered), image: heroImage },
        _status: 'published',
      },
      req,
    })
    created++
  }

  return { created, updated }
}

/** Keeps old links working for slugs that contained emoji or symbols. */
const loadRedirects = async ({ payload, req, posts }: Context & { posts: RawPost[] }) => {
  for (const { slug: encodedSlug } of posts) {
    const slug = toArticleSlug(encodedSlug)
    const oldSlug = decodeURIComponent(encodedSlug)
    if (slug === oldSlug) continue

    const from = `/articles/${oldSlug}`
    const existing = await payload.count({
      collection: 'redirects',
      where: { from: { equals: from } },
      req,
    })
    if (existing.totalDocs) continue
    await payload.create({
      collection: 'redirects',
      data: { from, to: { type: 'custom', url: `/articles/${slug}` } },
      req,
    })
  }
}

/** Flattens layout wrappers into a list of text blocks and images. */
const toBlocks = ({
  html,
  names,
  media,
  warn,
}: {
  html: string
  names: string[]
  media: MediaIndex
  warn: (message: string) => void
}) => {
  const blocks: Block[] = []
  const addHtml = (value: string) => blocks.push({ kind: 'html', html: value })
  const addLink = ({ url, label }: { url: string; label: string }) =>
    addHtml(`<p><a href="${escapeHtml(url)}">${escapeHtml(label)}</a></p>`)

  const addImage = (image: HTMLImageElement) => {
    const file = toUploadPath(image.src)
    if (file && media.has(file)) blocks.push({ kind: 'image', file })
    else warn(`image missing: ${image.src.split('?')[0]}`)
  }

  const visit = (element: Element) => {
    if (
      element.matches('script, style, object, svg, .wp-block-spacer, .wp-block-post-author__avatar')
    )
      return
    if (element.matches('.fb-post')) {
      return addLink({ url: element.getAttribute('data-href')!, label: 'View post on Facebook' })
    }
    if (element.matches('.instagram-media')) {
      const url = element.getAttribute('data-instgrm-permalink')!.split('?')[0]
      return addLink({ url, label: 'View post on Instagram' })
    }
    if (element.matches('iframe')) {
      const url = (element as HTMLIFrameElement).src.split('?')[0]
      warn(`embed replaced with a link: ${url}`)
      return addLink({ url, label: 'Watch video' })
    }
    if (element.matches('.wp-block-file')) {
      // Links to uploads were already localized
      const link = element.querySelector('a')!
      const url = link.getAttribute('href')!
      if (!url.startsWith('/api/media/')) return warn(`file missing: ${url}`)
      return addLink({ url, label: link.textContent! })
    }
    if (element.matches('table')) {
      for (const row of element.querySelectorAll('tr')) {
        const cells = [...row.children].map((cell) => cell.innerHTML)
        addHtml(`<p>${cells.join(' | ')}</p>`)
      }
      return
    }
    if (element.matches('hr')) return addHtml('<hr>')
    if (element.matches('img')) return addImage(element as HTMLImageElement)
    // Captions are stored on the media itself
    if (element.matches('figcaption') && element.parentElement?.querySelector('img')) return

    const isTextBlock = element.matches('p, h1, h2, h3, h4, h5, h6, ul, ol')
    const isLayoutList = element.matches('.wp-block-jetpack-timeline')
    const hasNestedBlocks = element.querySelector('p, h1, h2, h3, h4, h5, h6, ul, ol, figure, div')

    if ((isTextBlock && !isLayoutList) || !hasNestedBlocks) {
      const images = [...element.querySelectorAll('img')]
      images.forEach((image) => {
        addImage(image)
        image.remove()
      })
      if (normalize(element.textContent)) addHtml(toSupportedHtml(element))
      return
    }

    for (const child of [...element.childNodes]) {
      if (child.nodeType === 1) visit(child as Element)
      else if (child.nodeType === 3 && normalize(child.textContent)) {
        addHtml(`<p>${escapeHtml(normalize(child.textContent))}</p>`)
      }
    }
  }

  const body = parse(html)
  for (const { image } of findAuthorCards({ body, names })) image.remove()
  for (const link of body.querySelectorAll('a')) localizeLink({ link, media })
  for (const child of [...body.children]) visit(child)
  return blocks
}

/** Articles support headings up to h4 and have no quote node. */
const toSupportedHtml = (element: Element) => {
  const tag = element.tagName.toLowerCase()
  if (tag === 'h5' || tag === 'h6') return `<h4>${element.innerHTML}</h4>`
  return /^(p|h[1-4]|ul|ol)$/.test(tag) ? element.outerHTML : `<p>${element.innerHTML}</p>`
}

const localizeLink = ({ link, media }: { link: HTMLAnchorElement; media: MediaIndex }) => {
  if (!link.href.startsWith('http')) return
  const url = new URL(link.href)
  if (!SITE_HOSTS.includes(url.hostname)) return

  const upload = media.get(toUploadPath(link.href) ?? '')
  const slug = url.pathname.match(/^\/\d{4}\/\d{2}\/\d{2}\/([^/]+)/)?.[1]
  if (upload) link.setAttribute('href', `/api/media/file/${upload.filename}`)
  else if (slug) link.setAttribute('href', `/articles/${toArticleSlug(slug)}`)
}

/** Removes the byline, date, section label and hero image, which the article page already shows. */
const dropRepeatedHeader = ({
  blocks,
  credits,
  heroFile,
}: {
  blocks: Block[]
  credits: Credit[]
  heroFile?: string
}) => {
  const lastNames = credits.map(({ name }) => name.split(' ').at(-1)!.toLowerCase())
  const isRepeated = (block: Block) => {
    if (block.kind === 'image') return block.file === heroFile
    const text = toText(block.html)
    const isNamed = lastNames.some((name) => text.toLowerCase().includes(name))
    const isByline =
      isNamed &&
      text.length < 110 &&
      (/^(by|ni)\b/i.test(text) || credits.some((c) => c.name === text))
    return isByline || TOP_LABELS.test(text) || TOP_DATE.test(text)
  }

  return blocks.filter((block, position) => position >= 6 || !isRepeated(block))
}

/** Removes author blurbs, which belong to People, and sign-offs that repeat the credits. */
const dropAuthorFooter = ({ blocks, credits }: { blocks: Block[]; credits: Credit[] }) => {
  const names = credits.map(({ name }) => name)
  const lowerNames = names.map((name) => name.toLowerCase())
  const lastNames = lowerNames.map((name) => name.split(' ').at(-1)!)

  const isSignOff = (text: string) => {
    if (/^The (\d+\w+ )?Pagbutlak Editorial Board$/i.test(text)) return true
    const isCreditLine =
      text.length < 110 &&
      /^(ulat ni|coverage by|photos by)\b/i.test(text) &&
      lastNames.some((name) => text.toLowerCase().includes(name))
    return (
      isCreditLine ||
      text.split(/ & | and |, /).every((part) => lowerNames.includes(part.toLowerCase()))
    )
  }

  const remaining = blocks.filter((block, position) => {
    if (block.kind === 'image' || position < blocks.length - 6) return true
    const text = toText(block.html)
    return !isAuthorBlurb({ text, names }) && !isSignOff(text)
  })
  const isDivider = (block?: Block) => block?.kind === 'html' && block.html === '<hr>'
  while (isDivider(remaining.at(-1))) remaining.pop()
  return remaining
}

const toContent = ({
  blocks,
  media,
  editorConfig,
}: {
  blocks: Block[]
  media: MediaIndex
  editorConfig: SanitizedServerEditorConfig
}): Content => {
  const children = blocks.flatMap((block, position): Node[] => {
    if (block.kind === 'html') {
      return convertHTMLToLexical({ editorConfig, html: block.html, JSDOM }).root.children as Node[]
    }
    return [
      {
        type: 'block',
        version: 2,
        format: '',
        fields: {
          id: `media-${position}`,
          blockType: 'mediaBlock',
          blockName: '',
          media: media.get(block.file)!.id,
        },
      },
    ]
  })

  return {
    root: { type: 'root', children, direction: 'ltr', format: '', indent: 0, version: 1 },
  }
}

const toDescription = (excerpt: string) => {
  const text = toText(excerpt)
    .replace(/\s*(\[…\]|…)$/, '')
    .trim()
  return text.length <= 155 ? text : `${text.slice(0, 154).replace(/\s+\S*$/, '')}…`
}

const toUploadPath = (url: string) => {
  const match = url.match(/\/wp-content\/uploads\/([^?#]+)/)
  if (!match) return undefined
  return decodeURIComponent(match[1]).replace(/-\d+x\d+(?=\.\w+$)/, '')
}

const toArticleSlug = (slug: string) => toSlug(decodeURIComponent(slug))

const toSlug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const parse = (html: string): HTMLElement => new JSDOM(html).window.document.body

const toText = (html: string) => normalize(parse(html).textContent)

const normalize = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const readRaw = async <T>(resource: string): Promise<T[]> => {
  const directory = path.join(ARCHIVE_DIR, 'raw')
  const names = await readdir(directory)
  const pages = names.filter((name) => name.startsWith(`${resource}-`) && name.endsWith('.json'))
  const contents = await Promise.all(
    pages.map((name) => readFile(path.join(directory, name), 'utf8')),
  )
  return contents.flatMap((content) => JSON.parse(content) as T[])
}

const readMappings = async () => {
  const csv = await readFile(path.join(ARCHIVE_DIR, 'mappings', 'articles.csv'), 'utf8')
  const [header, ...rows] = parseCsv(csv)
  const column = (row: string[], name: string) => row[header.indexOf(name)]

  return new Map(
    rows.map((row): [number, Mapping] => [
      Number(column(row, 'id')),
      {
        section: column(row, 'section') as Article['section'],
        credits: column(row, 'credits')
          .split(';')
          .filter((credit) => credit.trim())
          .map((credit) => {
            const [role, name] = credit.split(':').map((part) => part.trim())
            return { role: role as Role, name }
          }),
      },
    ]),
  )
}

const parseCsv = (csv: string) => {
  const rows: string[][] = [[]]
  for (const [, quoted, plain, end] of csv.matchAll(
    /(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|$)/g,
  )) {
    rows.at(-1)!.push(quoted?.replace(/""/g, '"') ?? plain)
    if (end !== ',') rows.push([])
  }
  return rows.filter((row) => row.length > 1)
}

try {
  await main()
  process.exit(0)
} catch (error) {
  console.error(error)
  process.exit(1)
}

// storage-adapter-import-placeholder
import { postgresAdapter } from '@payloadcms/db-postgres'

import sharp from 'sharp' // sharp-import
import path from 'path'
import { buildConfig, PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'

import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Articles } from './collections/Articles'
import { Authors } from './collections/Authors'
import { Invitations } from './collections/Invitations'
import { Issues } from './collections/Issues'
import { Multimedia } from './collections/Multimedia'
import { Users } from './collections/Users'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { plugins } from './plugins'
import { defaultLexical } from '@/fields/defaultLexical'
import { preventUnauthorizedSchedulePublish } from '@/hooks/preventUnauthorizedSchedulePublish'
import { getServerSideURL } from './utilities/getURL'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    components: {
      // The `BeforeLogin` component renders a message that you see while logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below.
      beforeLogin: ['@/components/BeforeLogin'],
      // The `BeforeDashboard` component renders the 'welcome' block that you see after logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below.
      beforeDashboard: ['@/components/BeforeDashboard'],
      graphics: {
        Icon: '@/components/AdminGraphics/Icon',
        Logo: '@/components/AdminGraphics/Logo',
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' | Pagbutlak CMS',
      description:
        'Content management system for UPV Pagbutlak, the official student and community publication of UP Visayas - College of Arts and Sciences.',
      icons: [
        {
          type: 'image/x-icon',
          rel: 'icon',
          url: '/favicon.ico',
        },
        {
          type: 'image/png',
          rel: 'apple-touch-icon',
          sizes: '180x180',
          url: '/apple-icon.png',
        },
      ],
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
  }),
  collections: [
    Pages,
    Articles,
    Authors,
    Media,
    Categories,
    Multimedia,
    Issues,
    Users,
    Invitations,
  ],
  cors: [getServerSideURL()].filter(Boolean),
  globals: [Header, Footer],
  plugins: [
    ...plugins,
    // storage-adapter-placeholder
  ],
  secret: process.env.PAYLOAD_SECRET,
  sharp,
  upload: {
    // Whole multipart request; Payload defaults to 50MB, below Media's 75MB PDF limit
    requestSizeLimit: 100 * 1024 * 1024, // 100MB
    limits: {
      // Ceiling for the multipart parser; per-mimetype limits are enforced in Media's beforeValidate hook
      fileSize: 100 * 1024 * 1024, // 100MB
    },
  },
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    access: {
      run: ({ req }: { req: PayloadRequest }): boolean => {
        // Allow logged in users to execute this endpoint (default)
        if (req.user) return true

        // If there is no logged in user, then check
        // for the Vercel Cron secret to be present as an
        // Authorization header:
        const authHeader = req.headers.get('authorization')
        return authHeader === `Bearer ${process.env.CRON_SECRET}`
      },
    },
    // jobs.queue() skips collection hooks by default; needed for preventUnauthorizedSchedulePublish.
    runHooks: true,
    jobsCollectionOverrides: ({ defaultJobsCollection }) => ({
      ...defaultJobsCollection,
      hooks: {
        ...defaultJobsCollection.hooks,
        beforeChange: [
          ...(defaultJobsCollection.hooks?.beforeChange ?? []),
          preventUnauthorizedSchedulePublish,
        ],
      },
    }),
    tasks: [],
  },
})

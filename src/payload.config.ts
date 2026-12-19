import path from 'path'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { CycleEvents } from './collections/CycleEvents'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Memberships } from './collections/Memberships'
import { PayoutRequests } from './collections/PayoutRequests'
import { RewardLedger } from './collections/RewardLedger'
import { createRewardPackages } from './collections/RewardPackages'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'
import { PaymentSettings } from './globals/PaymentSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const RewardPackages = createRewardPackages()

export default buildConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    meta: {
      titleSuffix: ' · Giftloop Admin',
      description: 'The staff workspace for Giftloop.',
      icons: { icon: '/giftloop-icon.svg' },
      defaultOGImageType: 'off',
      openGraph: { siteName: 'Giftloop', description: 'The staff workspace for Giftloop.' },
    },
    components: {
      graphics: {
        Logo: '/components/admin/Brand#AdminLogo',
        Icon: '/components/admin/Brand#AdminIcon',
      },
      beforeLogin: ['/components/admin/Brand#AdminLoginIntro'],
      beforeDashboard: ['/components/admin/Brand#AdminOverview'],
      beforeNav: ['/components/admin/Brand#AdminSidebarBrand'],
      providers: ['/components/admin/WorkspaceLanguage#WorkspaceLanguage'],
    },
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { 'en': adminLanguage },
  },
  collections: [
    Admins,
    Users,
    RewardPackages,
    Memberships,
    CycleEvents,
    RewardLedger,
    PayoutRequests,
    Media,
    Folders,
    Tags,
  ],
  globals: [PaymentSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    push: true,
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
  }),
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
})

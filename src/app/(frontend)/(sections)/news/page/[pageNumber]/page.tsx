import { createPaginatedSectionPage } from '@/components/SectionArchive/createPaginatedSectionPage'

export const revalidate = 600

const sectionPage = createPaginatedSectionPage({
  section: 'news',
  sectionLabel: 'News',
  basePath: '/news',
})

export const generateMetadata = sectionPage.generateMetadata
export const generateStaticParams = sectionPage.generateStaticParams

export default sectionPage.Page

import { createPaginatedSectionPage } from '@/components/SectionArchive/createPaginatedSectionPage'

export const revalidate = 600

const sectionPage = createPaginatedSectionPage({
  section: 'opinion',
  sectionLabel: 'Opinion',
  basePath: '/opinion',
})

export const generateMetadata = sectionPage.generateMetadata
export const generateStaticParams = sectionPage.generateStaticParams

export default sectionPage.Page

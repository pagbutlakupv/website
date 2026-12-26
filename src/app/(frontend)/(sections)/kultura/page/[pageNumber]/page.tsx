import { createPaginatedSectionPage } from '@/components/SectionArchive/createPaginatedSectionPage'

export const revalidate = 600

const sectionPage = createPaginatedSectionPage({
  section: 'kultura',
  sectionLabel: 'Kultura',
  basePath: '/kultura',
})

export const generateMetadata = sectionPage.generateMetadata
export const generateStaticParams = sectionPage.generateStaticParams

export default sectionPage.Page

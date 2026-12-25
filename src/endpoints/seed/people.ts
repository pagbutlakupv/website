import type { RequiredDataFromCollectionSlug } from 'payload'

type SeedPerson = Omit<RequiredDataFromCollectionSlug<'people'>, 'slug'>

// `seed()` destructures these by order to assign credits
export const PEOPLE: SeedPerson[] = [
  {
    name: 'Juan Dela Cruz',
    affiliation: 'staff',
    position: 'editor-in-chief',
    specializations: ['writing', 'editing'],
  },
  {
    name: 'Maria Santos',
    affiliation: 'staff',
    position: 'staff-writer',
    specializations: ['writing'],
  },
  {
    name: 'Ana Reyes',
    affiliation: 'staff',
    position: 'staff-writer',
    specializations: ['writing', 'research'],
  },
  {
    name: 'Mark Villanueva',
    affiliation: 'contributor',
    organization: 'UPV Student Council',
    specializations: ['writing'],
  },
  {
    name: 'Liza Fernandez',
    affiliation: 'staff',
    position: 'staff-writer',
    specializations: ['writing'],
    isActive: false,
  },
  {
    name: 'Paolo Garcia',
    affiliation: 'staff',
    position: 'staff-photographer',
    specializations: ['photography'],
  },
  {
    name: 'Carla Mendoza',
    affiliation: 'staff',
    position: 'staff-videographer',
    specializations: ['videography', 'photography'],
  },
  {
    name: 'Miguel Torres',
    affiliation: 'staff',
    position: 'multimedia-editor',
    specializations: ['videography', 'editing'],
  },
  {
    name: 'Bea Ramos',
    affiliation: 'staff',
    position: 'layout-artist',
    specializations: ['layout', 'graphic-design'],
  },
]

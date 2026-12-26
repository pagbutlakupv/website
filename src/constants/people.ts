export const AFFILIATIONS = [
  { label: 'Staff', value: 'staff' },
  { label: 'Contributor', value: 'contributor' },
] as const

// Order determines how groups are listed on the staff page
export const STAFF_POSITIONS = [
  { label: 'Editor-in-Chief', value: 'editor-in-chief' },
  { label: 'Associate Editor', value: 'associate-editor' },
  { label: 'Managing Editor', value: 'managing-editor' },
  { label: 'News Editor', value: 'news-editor' },
  { label: 'Features Editor', value: 'features-editor' },
  { label: 'Opinion Editor', value: 'opinion-editor' },
  { label: 'Kultura Editor', value: 'kultura-editor' },
  { label: 'Multimedia Editor', value: 'multimedia-editor' },
  { label: 'Creative Director', value: 'creative-director' },
  { label: 'Staff Writer', value: 'staff-writer' },
  { label: 'Staff Photographer', value: 'staff-photographer' },
  { label: 'Staff Videographer', value: 'staff-videographer' },
  { label: 'Staff Artist', value: 'staff-artist' },
  { label: 'Layout Artist', value: 'layout-artist' },
] as const

export const SPECIALIZATIONS = [
  { label: 'Writing', value: 'writing' },
  { label: 'Editing', value: 'editing' },
  { label: 'Photography', value: 'photography' },
  { label: 'Videography', value: 'videography' },
  { label: 'Illustration', value: 'illustration' },
  { label: 'Graphic Design', value: 'graphic-design' },
  { label: 'Layout', value: 'layout' },
  { label: 'Research', value: 'research' },
] as const

// Order determines how credits are listed on content pages
export const CREDIT_ROLES = [
  { label: 'Writer', value: 'writer' },
  { label: 'Editor', value: 'editor' },
  { label: 'Researcher', value: 'researcher' },
  { label: 'Photographer', value: 'photographer' },
  { label: 'Videographer', value: 'videographer' },
  { label: 'Video Editor', value: 'video-editor' },
  { label: 'Presenter', value: 'presenter' },
  { label: 'Illustrator', value: 'illustrator' },
  { label: 'Graphic Artist', value: 'graphic-artist' },
  { label: 'Layout Artist', value: 'layout-artist' },
] as const

export type CreditRole = (typeof CREDIT_ROLES)[number]['value']

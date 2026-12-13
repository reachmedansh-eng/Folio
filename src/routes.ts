/** Every route in the app, so links never hard-code paths. */
export const ROUTES = {
  onboarding: '/',
  credentials: '/credentials',
  about: '/about',
  how: '/how-it-works',
  dashboard: '/dashboard',
  /** My Folio: the student's actual website */
  folio: '/dashboard/folio',
  /** Edit My Folio: the Website Editor */
  edit: '/dashboard/edit',
  templates: '/dashboard/templates',
  profile: '/dashboard/profile',
  settings: '/dashboard/settings',
  share: '/dashboard/share',
  examples: '/dashboard/examples',
  resources: '/dashboard/resources',
} as const

/* Website Editor areas. Preview is the real website, shown from inside the editor. */
export const EDIT = {
  content: `${ROUTES.edit}/content`,
  appearance: `${ROUTES.edit}/appearance`,
  /** The page's sections: order, optional sections, layouts */
  sections: `${ROUTES.edit}/sections`,
  template: `${ROUTES.edit}/template`,
  preview: `${ROUTES.edit}/preview`,
} as const

export const editCategory = (id: string) => `${EDIT.content}/${id}`
export const editEntry = (category: string, entryId: string) => `${EDIT.content}/${category}/${entryId}`
export const ADD_SECTION = `${EDIT.sections}/add`
export const editSection = (id: string) => `${EDIT.sections}/x/${id}`
export const editSectionItem = (id: string, itemId: string) => `${EDIT.sections}/x/${id}/${itemId}`
export const examplePage = (id: string) => `${ROUTES.examples}/${id}`
export const templatePreview = (id: string) => `${ROUTES.templates}/${id}/preview`

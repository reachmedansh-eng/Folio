import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Experience } from './components/Experience'
import { EDIT, ROUTES, editCategory } from './routes'
import { RequireAuth } from './auth/guards'

const CredentialsPage = lazy(() => import('./pages/CredentialsPage'))
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })))
const HowItWorksPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.HowItWorksPage })))
const DashboardLayout = lazy(() => import('./dashboard/DashboardLayout'))
const HomeView = lazy(() => import('./dashboard/views/core').then((m) => ({ default: m.HomeView })))
const MyFolioPage = lazy(() => import('./editor/FolioSite'))
const EditorPage = lazy(() => import('./editor/EditorPage'))
const ShareView = lazy(() => import('./dashboard/views/core').then((m) => ({ default: m.ShareView })))
const TemplateSelectionView = lazy(() => import('./templates/views').then((m) => ({ default: m.TemplateSelectionView })))
const TemplatePreviewPage = lazy(() => import('./templates/views').then((m) => ({ default: m.TemplatePreviewPage })))
const ExamplesView = lazy(() => import('./dashboard/views/examples').then((m) => ({ default: m.ExamplesView })))
const ExamplePage = lazy(() => import('./dashboard/views/examples').then((m) => ({ default: m.ExamplePage })))
const ResourcesView = lazy(() => import('./dashboard/views/more').then((m) => ({ default: m.ResourcesView })))
const ProfileView = lazy(() => import('./dashboard/views/more').then((m) => ({ default: m.ProfileView })))
const SettingsView = lazy(() => import('./dashboard/views/more').then((m) => ({ default: m.SettingsView })))

/** Links from before the editor existed ("Build") land on the matching editor screen. */
function LegacyBuild() {
  const { category } = useParams()
  return <Navigate to={category ? editCategory(category) : EDIT.content} replace />
}

function Onboarding() {
  // Web fonts change text metrics, so re-measure once they are ready.
  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
  }, [])

  return (
    <main>
      <Experience />
    </main>
  )
}

export default function App() {
  const { pathname } = useLocation()

  // Each page starts at the top.
  // Moving between the editor's own screens keeps the page where it is.
  const page = pathname.startsWith(ROUTES.edit) && !pathname.startsWith(EDIT.preview) ? ROUTES.edit : pathname
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path={ROUTES.onboarding} element={<Onboarding />} />
        <Route path={ROUTES.credentials} element={<CredentialsPage />} />
        <Route path={ROUTES.about} element={<AboutPage />} />
        <Route path={ROUTES.how} element={<HowItWorksPage />} />
        <Route
          path={ROUTES.dashboard}
          element={
            <RequireAuth>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<HomeView />} />
          <Route path="folio" element={<MyFolioPage />} />
          <Route path="edit/:area?/:a?/:b?/:c?" element={<EditorPage />} />
          <Route path="build" element={<LegacyBuild />} />
          <Route path="build/:category" element={<LegacyBuild />} />
          <Route path="templates" element={<TemplateSelectionView />} />
          <Route path="templates/:templateId/preview" element={<TemplatePreviewPage />} />
          <Route path="profile" element={<ProfileView />} />
          <Route path="settings" element={<SettingsView />} />
          <Route path="preview" element={<Navigate to={ROUTES.folio} replace />} />
          <Route path="share" element={<ShareView />} />
          <Route path="examples" element={<ExamplesView />} />
          <Route path="examples/:exampleId" element={<ExamplePage />} />
          <Route path="resources" element={<ResourcesView />} />
        </Route>
        <Route path="*" element={<Onboarding />} />
      </Routes>
    </Suspense>
  )
}

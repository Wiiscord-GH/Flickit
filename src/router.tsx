import { createBrowserRouter } from 'react-router'
import RootLayout from './layouts/RootLayout'
import ErrorPage from './pages/ErrorPage'
import GuidePage from './pages/GuidePage'
import GuidesPage from './pages/GuidesPage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import NotFoundPage from './pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <MapPage /> },
      { path: 'anleitungen', element: <GuidesPage /> },
      { path: 'anleitungen/thema/:entryId', element: <GuidesPage /> },
      { path: 'anleitungen/:guideId', element: <GuidePage /> },
      { path: 'anmelden', element: <LoginPage /> },
      // Neue Seiten hier eintragen, z. B.:
      // { path: 'beispiel', element: <BeispielPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

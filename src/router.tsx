import { createBrowserRouter } from 'react-router'
import RootLayout from './layouts/RootLayout'
import CreateAccountPage from './pages/CreateAccountPage'
import CreateStationPage from './pages/CreateStationPage'
import ErrorPage from './pages/ErrorPage'
import GuidePage from './pages/GuidePage'
import GuidesPage from './pages/GuidesPage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import NotFoundPage from './pages/NotFoundPage'
import ReportsPage from './pages/ReportsPage'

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
      { path: 'meldungen', element: <ReportsPage /> },
      { path: 'station-anlegen', element: <CreateStationPage /> },
      { path: 'konto-anlegen', element: <CreateAccountPage /> },
      // Neue Seiten hier eintragen, z. B.:
      // { path: 'beispiel', element: <BeispielPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

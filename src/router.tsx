import { createBrowserRouter } from 'react-router'
import RootLayout from './layouts/RootLayout'
import ErrorPage from './pages/ErrorPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      // Neue Seiten hier eintragen, z. B.:
      // { path: 'beispiel', element: <BeispielPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

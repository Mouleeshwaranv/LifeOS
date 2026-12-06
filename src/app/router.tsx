import { createBrowserRouter, Navigate } from 'react-router-dom'

import { RequireAuth } from './guards/RequireAuth'
import { AppShell } from './layouts/AppShell'
import { modules } from './module-registry'
import { AuthCallbackPage } from './pages/AuthCallbackPage'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LoginPage } from './pages/LoginPage'
import { ModulePlaceholder } from './pages/ModulePlaceholder'
import { NotFoundPage } from './pages/NotFoundPage'
import { PlanningPage } from './pages/PlanningPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { SignupPage } from './pages/SignupPage'
import { TasksPage } from './pages/TasksPage'

const moduleRoutes = modules
  .filter(
    (module) => module.id !== 'dashboard' && module.id !== 'planning' && module.id !== 'tasks',
  )
  .map((module) => ({
    path: module.route.replace(/^\//, ''),
    element: <ModulePlaceholder module={module} />,
  }))

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/signup',
    element: <SignupPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/auth/callback',
    element: <AuthCallbackPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'planning', element: <PlanningPage /> },
          { path: 'tasks', element: <TasksPage /> },
          ...moduleRoutes,
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])

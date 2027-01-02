import { createHashRouter, Navigate, Outlet } from 'react-router-dom';
import { useApp } from './AppContext';
import { AppShell } from '../components/layout/AppShell';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { WorkoutsPage } from '../features/workouts/WorkoutsPage';
import { TasksPage } from '../features/tasks/TasksPage';
import { OtakuPage } from '../features/otaku/OtakuPage';
import { GoalsPage } from '../features/goals/GoalsPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { ConfirmEmailPage } from '../features/auth/ConfirmEmailPage';
import { SettingsPage } from '../features/profile/SettingsPage';

function ProtectedRoute() {
  const { data } = useApp();
  if (!data.auth.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

function GuestRoute() {
  const { data } = useApp();
  if (data.auth.isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export const router = createHashRouter([
  { path: '/confirm-email', element: <ConfirmEmailPage /> },
  {
    element: <GuestRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/workouts', element: <WorkoutsPage /> },
          { path: '/tasks', element: <TasksPage /> },
          { path: '/otaku', element: <OtakuPage /> },
          { path: '/goals', element: <GoalsPage /> },
          { path: '/profile', element: <ProfilePage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);

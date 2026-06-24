import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import AuthLayout from '@/components/layout/AuthLayout';
import ProtectedRoute from '@/router/ProtectedRoute';
import GuestRoute from '@/router/GuestRoute';
import DashboardPage from '@/pages/Dashboard';
import UploadPage from '@/pages/Upload';
import HistoryPage from '@/pages/History';
import ProfilePage from '@/pages/Profile';
import AnalysisDetailPage from '@/pages/AnalysisDetail';
import LlmLearningPage from '@/pages/LlmLearning';
import LoginPage from '@/pages/Login';
import RegisterPage from '@/pages/Register';

export const router = createBrowserRouter([
  {
    element: (
      <GuestRoute>
        <AuthLayout />
      </GuestRoute>
    ),
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/upload', element: <UploadPage /> },
      { path: '/history', element: <HistoryPage /> },
      { path: '/llm-learning', element: <LlmLearningPage /> },
      { path: '/analysis/:taskId', element: <AnalysisDetailPage /> },
      { path: '/profile', element: <ProfilePage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

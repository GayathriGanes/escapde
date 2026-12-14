import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminLayout } from './components/layout/AdminLayout'
import { ENABLE_QUOTATIONS } from './config/features'
import { AuthProvider } from './context/AuthContext'
import { AcceptInvitation } from './pages/AcceptInvitation'
import { ActivityLogs } from './pages/ActivityLogs'
import { AdminProfile } from './pages/AdminProfile'
import { Analytics } from './pages/Analytics'
import { Customers } from './pages/Customers'
import { Dashboard } from './pages/Dashboard'
import { Destinations } from './pages/Destinations'
import { Enquiries } from './pages/Enquiries'
import { FollowUps } from './pages/FollowUps'
import { Itineraries } from './pages/Itineraries'
import { Journals } from './pages/Journals'
import { Login } from './pages/Login'
import { MediaLibrary } from './pages/MediaLibrary'
import { Packages } from './pages/Packages'
import { Quotations } from './pages/Quotations'
import { Roles } from './pages/Roles'
import { Travelogram } from './pages/Travelogram'
import { Users } from './pages/Users'
import { WebsiteContent } from './pages/WebsiteContent'
import { WebsiteSettings } from './pages/WebsiteSettings'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public authentication & invitation onboarding routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/accept-invitation" element={<AcceptInvitation />} />

          {/* Authenticated Admin Portal Routes */}
          <Route element={<AdminLayout />}>
            <Route
              path="/"
              element={
                <ProtectedRoute module="dashboard" moduleLabel="Dashboard" redirectIfHomeDenied>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute module="dashboard" moduleLabel="Dashboard">
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/destinations"
              element={
                <ProtectedRoute module="destinations" moduleLabel="Destinations">
                  <Destinations />
                </ProtectedRoute>
              }
            />
            <Route
              path="/packages"
              element={
                <ProtectedRoute module="packages" moduleLabel="Travel Packages">
                  <Packages />
                </ProtectedRoute>
              }
            />
            <Route
              path="/itineraries"
              element={
                <ProtectedRoute module="packages" moduleLabel="Itineraries">
                  <Itineraries />
                </ProtectedRoute>
              }
            />
            <Route
              path="/media"
              element={
                <ProtectedRoute module="media" moduleLabel="Media Library">
                  <MediaLibrary />
                </ProtectedRoute>
              }
            />
            <Route
              path="/enquiries"
              element={
                <ProtectedRoute module="enquiries" moduleLabel="Enquiries">
                  <Enquiries />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customers"
              element={
                <ProtectedRoute module="customers" moduleLabel="Customers">
                  <Customers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/quotations"
              element={
                ENABLE_QUOTATIONS ? (
                  <ProtectedRoute module="quotations" moduleLabel="Quotations">
                    <Quotations />
                  </ProtectedRoute>
                ) : (
                  <Navigate to="/" replace />
                )
              }
            />
            <Route
              path="/follow-ups"
              element={
                <ProtectedRoute module="follow_ups" moduleLabel="Follow-ups">
                  <FollowUps />
                </ProtectedRoute>
              }
            />
            <Route
              path="/content"
              element={
                <ProtectedRoute module="website_content" moduleLabel="Website Content Management">
                  <WebsiteContent />
                </ProtectedRoute>
              }
            />
            <Route
              path="/journals"
              element={
                <ProtectedRoute module="journals" moduleLabel="Escapde Journals">
                  <Journals />
                </ProtectedRoute>
              }
            />
            <Route
              path="/travelogram"
              element={
                <ProtectedRoute module="travelogram" moduleLabel="Travelogram">
                  <Travelogram />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute module="dashboard" moduleLabel="Reports & Analytics">
                  <Analytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute module="website_settings" moduleLabel="Website Settings">
                  <WebsiteSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute module="users" moduleLabel="User Management">
                  <Users />
                </ProtectedRoute>
              }
            />
            <Route
              path="/roles"
              element={
                <ProtectedRoute module="roles" moduleLabel="Roles & Permissions">
                  <Roles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/activity-logs"
              element={
                <ProtectedRoute module="activity_logs" moduleLabel="Activity Logs">
                  <ActivityLogs />
                </ProtectedRoute>
              }
            />
            <Route path="/profile" element={<AdminProfile />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App

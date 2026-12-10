import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from './components/layout/AdminLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Destinations } from './pages/Destinations';
import { Packages } from './pages/Packages';
import { Itineraries } from './pages/Itineraries';
import { MediaLibrary } from './pages/MediaLibrary';
import { WebsiteContent } from './pages/WebsiteContent';
import { Enquiries } from './pages/Enquiries';
import { Customers } from './pages/Customers';
import { Quotations } from './pages/Quotations';
import { FollowUps } from './pages/FollowUps';
import { Analytics } from './pages/Analytics';
import { WebsiteSettings } from './pages/WebsiteSettings';
import { ActivityLogs } from './pages/ActivityLogs';
import { AdminProfile } from './pages/AdminProfile';
import { ENABLE_QUOTATIONS } from './config/features';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public login route */}
        <Route path="/login" element={<Login />} />

        {/* Authenticated Admin Portal Routes */}
        <Route element={<AdminLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/itineraries" element={<Itineraries />} />
          <Route path="/media" element={<MediaLibrary />} />
          <Route path="/enquiries" element={<Enquiries />} />
          <Route path="/customers" element={<Customers />} />
          <Route
            path="/quotations"
            element={ENABLE_QUOTATIONS ? <Quotations /> : <Navigate to="/" replace />}
          />
          <Route path="/follow-ups" element={<FollowUps />} />
          <Route path="/content" element={<WebsiteContent />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<WebsiteSettings />} />
          <Route path="/activity-logs" element={<ActivityLogs />} />
          <Route path="/profile" element={<AdminProfile />} />
        </Route>

        {/* Fallback to Dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

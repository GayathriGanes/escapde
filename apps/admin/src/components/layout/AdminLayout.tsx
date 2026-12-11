import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { AdminStatsProvider } from '../../context/AdminStatsContext';
import { authApi } from '../../lib/api';

export const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    authApi
      .me()
      .then(({ user }) => {
        if (!active) return;
        localStorage.setItem(
          'escapde_admin_auth',
          JSON.stringify({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            timestamp: new Date().toISOString(),
          }),
        );
        setAuthChecked(true);
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('escapde_admin_auth');
        navigate('/login', { replace: true });
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4] text-[#29271F]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#DDD6CB] border-t-[#915C27]" />
          <p className="text-xs font-medium text-[#746B60]">Verifying Super Admin session...</p>
        </div>
      </div>
    );
  }

  return (
    <AdminStatsProvider>
      <div className="flex h-screen overflow-hidden bg-[#FAF8F4] text-[#29271F]">
        {/* Sidebar (Deep Botanical Olive #292F17) */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Main Column */}
        <div className="flex flex-1 flex-col overflow-hidden bg-[#FAF8F4]">
          <Header onMenuClick={() => setSidebarOpen(true)} />

          {/* Scrollable Content View */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#FAF8F4]">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminStatsProvider>
  );
};

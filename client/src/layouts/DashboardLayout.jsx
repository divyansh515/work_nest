import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { useWorkspace } from '../hooks/useWorkspace';
import LoadingSpinner from '../components/LoadingSpinner';

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { loading, activeWorkspace } = useWorkspace();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {loading && !activeWorkspace ? (
            <div className="flex h-64 items-center justify-center">
              <LoadingSpinner size="lg" label="Loading workspace..." />
            </div>
          ) : (
            <div className="mx-auto max-w-7xl">
              <Outlet />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;

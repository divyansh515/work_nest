import { LogOut, Menu } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import Avatar from './Avatar';
import NotificationDropdown from './NotificationDropdown';

const Topbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { workspaces, activeWorkspace, selectWorkspace } = useWorkspace();
  const navigate = useNavigate();

  const handleWorkspaceChange = async (e) => {
    await selectWorkspace(e.target.value);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {workspaces.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium uppercase tracking-wider text-slate-400 sm:inline">
              Workspace:
            </span>
            <select
              value={activeWorkspace?._id || ''}
              onChange={handleWorkspaceChange}
              aria-label="Active workspace"
              className="max-w-[180px] sm:max-w-[240px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name} ({ws.role})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <NotificationDropdown />

        <Link
          to="/profile"
          className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition hover:bg-slate-50"
        >
          <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
          <div className="hidden text-left sm:block">
            <p className="text-sm font-semibold leading-none text-slate-800">{user?.name}</p>
            <p className="mt-1 text-xs leading-none text-slate-500">
              {user?.jobTitle || 'Member'}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          title="Logout"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Topbar;

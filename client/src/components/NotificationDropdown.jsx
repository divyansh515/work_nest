import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Clock, AlertTriangle, UserPlus } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/analyticsService';

const formatTimeAgo = (dateStr) => {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const ICON_BY_TYPE = {
  task_overdue: { Icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
  deadline_approaching: { Icon: Clock, color: 'text-amber-600 bg-amber-50' },
  workspace_invite: { Icon: UserPlus, color: 'text-indigo-600 bg-indigo-50' },
  task_assigned: { Icon: Bell, color: 'text-blue-600 bg-blue-50' },
};

const NotificationDropdown = () => {
  const { activeWorkspace } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    if (!activeWorkspace?._id) return;
    setLoading(true);
    try {
      const data = await fetchNotifications(activeWorkspace._id);
      setItems(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Silently ignore transient polling errors in dropdown
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleMarkOne = async (notification) => {
    if (notification.isRead || !activeWorkspace?._id) return;
    try {
      await markNotificationRead(activeWorkspace._id, notification._id);
      setItems((prev) =>
        prev.map((item) => (item._id === notification._id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore
    }
  };

  const handleMarkAll = async () => {
    if (!activeWorkspace?._id || unreadCount === 0) return;
    try {
      await markAllNotificationsRead(activeWorkspace._id);
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
        }}
        className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
              <p className="text-xs text-slate-500">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {loading && items.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">Loading notifications...</div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                You are all caught up. No notifications yet.
              </div>
            ) : (
              items.map((item) => {
                const meta = ICON_BY_TYPE[item.type] || ICON_BY_TYPE.task_assigned;
                const Icon = meta.Icon;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleMarkOne(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                      !item.isRead ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatTimeAgo(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{item.message}</p>
                    </div>
                    {!item.isRead && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;

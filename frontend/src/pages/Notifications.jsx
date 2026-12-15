import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Flame, Megaphone, Target, Trash2, UserPlus } from 'lucide-react';
import api, { apiError } from '../services/api';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Pagination, Skeleton, Tabs } from '../components/common/ui';
import { relativeTime } from '../utils/format';

const icons = {
  high_intent: Flame,
  lead_assigned: UserPlus,
  lead_status: Target,
  task_due: Bell,
  campaign_target: Megaphone,
  system: Bell,
};

const tones = {
  high_intent: 'bg-rose-50 text-rose-600',
  lead_assigned: 'bg-brand-50 text-brand-600',
  lead_status: 'bg-sky-50 text-sky-600',
  task_due: 'bg-amber-50 text-amber-600',
  campaign_target: 'bg-violet-50 text-violet-600',
  system: 'bg-slate-100 text-slate-500',
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/notifications', { params: { page, limit: 12, unread: tab === 'unread' ? 'true' : undefined } });
      setItems(data.items);
      setMeta(data.meta);
      setUnread(data.unread);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, tab]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (notification) => {
    if (notification.read) return;
    try {
      await api.put(`/notifications/${notification._id}/read`);
      setItems((prev) => prev.map((n) => (n._id === notification._id ? { ...n, read: true } : n)));
      setUnread((count) => Math.max(0, count - 1));
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const markAll = async () => {
    try {
      await api.put('/notifications/read-all');
      toast.success('All notifications marked as read');
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnread(0);
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setItems((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread alert${unread === 1 ? '' : 's'}` : 'You are all caught up.'}
        actions={
          <>
            <Button variant="secondary" onClick={markAll} disabled={unread === 0}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
            <Button variant="secondary" onClick={load}>Refresh</Button>
          </>
        }
      >
        <div className="mt-4">
          <Tabs
            value={tab}
            onChange={(value) => {
              setPage(1);
              setTab(value);
            }}
            tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread${unread ? ` (${unread})` : ''}` }]}
          />
        </div>
      </PageHeader>

      <Card>
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : loading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={<Bell className="h-5 w-5" />} title="No notifications" message="Intent alerts, lead assignments and reminders appear here." />
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((notification) => {
              const Icon = icons[notification.type] || Bell;
              return (
                <div
                  key={notification._id}
                  onClick={() => markRead(notification)}
                  className={`flex cursor-pointer items-start gap-3 px-4 py-4 transition hover:bg-slate-50/80 sm:px-5 ${
                    notification.read ? '' : 'bg-brand-50/30'
                  }`}
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tones[notification.type] || tones.system}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`text-sm ${notification.read ? 'font-medium text-slate-700' : 'font-semibold text-navy-900'}`}>{notification.title}</p>
                      {!notification.read && <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{notification.message}</p>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="text-[11px] text-slate-400">{relativeTime(notification.createdAt)}</span>
                      {notification.link && (
                        <Link to={notification.link} className="text-[11px] font-semibold text-brand-600 hover:underline" onClick={(e) => e.stopPropagation()}>
                          Open
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge tone={notification.read ? 'neutral' : 'brand'}>{notification.read ? 'Read' : 'New'}</Badge>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(notification._id);
                      }}
                      className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {meta && items.length > 0 && <Pagination meta={meta} onPage={setPage} />}
      </Card>
    </div>
  );
}

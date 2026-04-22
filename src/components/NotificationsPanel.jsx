import { formatDateTime } from '../lib/format.js';

export default function NotificationsPanel({ notifications = [], onMarkRead }) {
  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="label">In-app alerts</p>
          <h2 className="display-font mt-1 text-2xl text-slate-900">Notifications</h2>
        </div>
        <span className="badge bg-orange-100 text-orange-700">{unreadCount} unread</span>
      </div>

      <div className="mt-4 space-y-3">
        {notifications.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">
            Notifications will appear here when nearby volunteers receive NGO posts or when an
            NGO reviews an application.
          </div>
        ) : (
          notifications.map((notification) => (
            <article
              key={notification.id}
              className={`rounded-3xl border p-4 transition ${
                notification.read
                  ? 'border-slate-200 bg-white'
                  : 'border-emerald-100 bg-emerald-50/70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{notification.title}</p>
                  <p className="mt-1 text-sm text-slate-600">{notification.message}</p>
                </div>
                {!notification.read ? (
                  <button
                    className="rounded-full border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                    type="button"
                    onClick={() => onMarkRead(notification.id)}
                  >
                    Mark read
                  </button>
                ) : (
                  <span className="badge bg-slate-100 text-slate-500">Read</span>
                )}
              </div>
              <p className="mt-3 text-xs text-slate-400">{formatDateTime(notification.createdAt)}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}


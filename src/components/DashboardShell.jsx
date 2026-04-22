import { ROLE_LABELS } from '../lib/constants.js';

export default function DashboardShell({
  user,
  title,
  subtitle,
  actions,
  sidebar,
  notificationsCount,
  onLogout,
  children,
}) {
  const roleLabel = ROLE_LABELS[user.role] || user.role;

  return (
    <div className="min-h-screen bg-go-radial">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        <header className="panel mb-6 p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-go-primary text-lg font-black text-white shadow-lg shadow-emerald-200">
                GO
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-go-secondary">
                  GO.help
                </p>
                <h1 className="display-font text-2xl font-semibold text-slate-900 sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {notificationsCount > 0 && (
                <span className="badge bg-orange-100 text-orange-700">
                  {notificationsCount} alerts
                </span>
              )}
              <span className="badge bg-emerald-100 text-emerald-700">{roleLabel}</span>
              {user.locationLabel ? (
                <span className="badge bg-slate-100 text-slate-600">{user.locationLabel}</span>
              ) : null}
              {actions}
              <button className="button-secondary" onClick={onLogout} type="button">
                Log out
              </button>
            </div>
          </div>
        </header>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <main className="space-y-6">{children}</main>
          <aside className="space-y-6">{sidebar}</aside>
        </div>
      </div>
    </div>
  );
}


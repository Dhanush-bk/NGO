import { useEffect, useState } from 'react';
import DashboardShell from '../components/DashboardShell.jsx';
import LocationSyncCard from '../components/LocationSyncCard.jsx';
import NotificationsPanel from '../components/NotificationsPanel.jsx';
import RequestCard from '../components/RequestCard.jsx';
import RequestForm from '../components/RequestForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';
import { REQUEST_CATEGORIES } from '../lib/constants.js';

function withinSevenDays(createdAt) {
  return new Date(createdAt).getTime() >= Date.now() - 7 * 24 * 60 * 60 * 1000;
}

export default function VolunteerDashboard() {
  const { user, token, notifications, unreadCount, logout, updateLocation, markNotificationRead, refreshNotifications } =
    useAuth();
  const [requests, setRequests] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [reloadCounter, setReloadCounter] = useState(0);

  useEffect(() => {
    if (
      !token ||
      !Number.isFinite(user?.latitude) ||
      !Number.isFinite(user?.longitude)
    ) {
      setRequests([]);
      setLoadingFeed(false);
      return undefined;
    }

    let active = true;
    const loadFeed = async () => {
      try {
        const params = new URLSearchParams({
          latitude: String(user.latitude),
          longitude: String(user.longitude),
          radiusKm: '5',
        });
        if (categoryFilter) params.set('category', categoryFilter);
        if (skillFilter) params.set('skills', skillFilter);

        const data = await apiFetch(`/requests/nearby?${params.toString()}`, token);
        if (active) {
          setRequests(data.requests || []);
        }
      } catch {
        if (active) {
          setRequests([]);
        }
      } finally {
        if (active) {
          setLoadingFeed(false);
        }
      }
    };

    loadFeed();
    const interval = setInterval(loadFeed, 20000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token, user?.latitude, user?.longitude, categoryFilter, skillFilter, reloadCounter]);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;
    const loadPosts = async () => {
      try {
        const data = await apiFetch('/requests/owned', token);
        if (active) {
          setMyPosts(data.requests || []);
        }
      } catch {
        if (active) {
          setMyPosts([]);
        }
      } finally {
        if (active) {
          setLoadingPosts(false);
        }
      }
    };

    loadPosts();
    const interval = setInterval(loadPosts, 20000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token, reloadCounter]);

  const handleApply = async (requestId) => {
    await apiFetch(`/requests/${requestId}/apply`, token, {
      method: 'POST',
    });
    setReloadCounter((value) => value + 1);
    await refreshNotifications(token);
  };

  const handleCreateVolunteerPost = async (payload) => {
    await apiFetch('/requests', token, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setReloadCounter((value) => value + 1);
  };

  const nearbyRequestsCount = requests.length;
  const myRecentPosts = myPosts.filter((request) => request.kind === 'volunteer' && withinSevenDays(request.createdAt));
  const quotaUsed = myRecentPosts.length;
  const appliedRequests = requests.filter(
    (request) => request.myApplicationStatus === 'pending' || request.myApplicationStatus === 'accepted'
  ).length;

  return (
    <DashboardShell
      user={user}
      title="Volunteer dashboard"
      subtitle="Find nearby NGO requests, apply instantly, and keep your own help posts within the weekly cap."
      notificationsCount={unreadCount}
      onLogout={logout}
      sidebar={
        <div className="space-y-6">
          <LocationSyncCard
            user={user}
            onUpdateLocation={updateLocation}
            title="Volunteer location"
            description="Nearby NGO requests only appear when your current location has been saved."
          />
          <NotificationsPanel notifications={notifications} onMarkRead={markNotificationRead} />
        </div>
      }
    >
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['Nearby requests', nearbyRequestsCount],
          ['Applied', appliedRequests],
          ['Post quota', `${quotaUsed}/2`],
        ].map(([label, value]) => (
          <div key={label} className="panel p-5">
            <p className="label">{label}</p>
            <p className="display-font mt-2 text-4xl text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      <section className="panel p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label">Filter feed</p>
            <h2 className="display-font mt-1 text-2xl text-slate-900">Nearby NGO requests</h2>
          </div>
          <button
            className="button-secondary"
            type="button"
            onClick={() => {
              setCategoryFilter('');
              setSkillFilter('');
            }}
          >
            Clear filters
          </button>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div>
            <label className="label" htmlFor="category-filter">
              Category
            </label>
            <select
              id="category-filter"
              className="input mt-2"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="">All categories</option>
              {REQUEST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="skill-filter">
              Skills
            </label>
            <input
              id="skill-filter"
              className="input mt-2"
              placeholder="First aid, logistics, teaching..."
              value={skillFilter}
              onChange={(event) => setSkillFilter(event.target.value)}
            />
          </div>
        </div>

        {user.skills?.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {user.skills.map((skill) => (
              <button
                key={skill}
                type="button"
                className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
                onClick={() => setSkillFilter(skill)}
              >
                {skill}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <section className="panel p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label">Volunteer posting</p>
            <h2 className="display-font mt-1 text-2xl text-slate-900">Post a limited help request</h2>
          </div>
          <span className="badge bg-orange-100 text-orange-700">{quotaUsed}/2 used this week</span>
        </div>

        {quotaUsed >= 2 ? (
          <div className="mt-4 rounded-3xl bg-orange-50 p-4 text-sm text-orange-800">
            You have used your 2 post slots for the last 7 days. The backend will reject extra
            volunteer posts until one slot rolls over.
          </div>
        ) : null}

        <div className="mt-5">
          <RequestForm
            kind="volunteer"
            eyebrow="Community help"
            heading="Post a volunteer request or help offer"
            note="Volunteer posts are capped at 2 per rolling 7 days. Keep them local and concise."
            submitLabel="Publish volunteer post"
            defaultVolunteersNeeded={1}
            onSubmit={handleCreateVolunteerPost}
          />
        </div>
      </section>

      <section className="panel p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label">Request feed</p>
            <h2 className="display-font mt-1 text-2xl text-slate-900">Requests within 5 km</h2>
          </div>
          <p className="text-sm text-slate-500">
            {loadingFeed ? 'Loading nearby requests...' : `${nearbyRequestsCount} requests visible`}
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {!Number.isFinite(user.latitude) || !Number.isFinite(user.longitude) ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              Turn on location from the sidebar to see nearby NGO requests.
            </div>
          ) : requests.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              No matching NGO requests were found within 5 km. Try clearing filters or wait for a
              new post.
            </div>
          ) : (
            requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                role="volunteer"
                currentUserId={user.id}
                onApply={handleApply}
              />
            ))
          )}
        </div>
      </section>

      <section className="panel p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label">Your posts</p>
            <h2 className="display-font mt-1 text-2xl text-slate-900">Volunteer posts</h2>
          </div>
          <p className="text-sm text-slate-500">
            {loadingPosts ? 'Loading your posts...' : `${myPosts.filter((item) => item.kind === 'volunteer').length} total`}
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {myPosts.filter((item) => item.kind === 'volunteer').length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              Your volunteer posts will appear here after you publish them.
            </div>
          ) : (
            myPosts
              .filter((item) => item.kind === 'volunteer')
              .map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  role="volunteer"
                  currentUserId={user.id}
                />
              ))
          )}
        </div>
      </section>
    </DashboardShell>
  );
}

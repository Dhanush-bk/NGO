import { useEffect, useState } from 'react';
import DashboardShell from '../components/DashboardShell.jsx';
import LocationSyncCard from '../components/LocationSyncCard.jsx';
import NotificationsPanel from '../components/NotificationsPanel.jsx';
import RequestCard from '../components/RequestCard.jsx';
import RequestForm from '../components/RequestForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';

export default function NgoDashboard() {
  const { user, token, notifications, unreadCount, logout, updateLocation, markNotificationRead, refreshNotifications } =
    useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedRequestId, setExpandedRequestId] = useState('');
  const [reloadCounter, setReloadCounter] = useState(0);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;
    const loadRequests = async () => {
      try {
        const data = await apiFetch('/requests/owned', token);
        if (active) {
          setRequests(data.requests || []);
        }
      } catch {
        if (active) {
          setRequests([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadRequests();
    const interval = setInterval(loadRequests, 20000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token, reloadCounter]);

  const handleCreateRequest = async (payload) => {
    await apiFetch('/requests', token, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setReloadCounter((value) => value + 1);
    await refreshNotifications(token);
  };

  const handleDecision = async (requestId, applicantId, status) => {
    await apiFetch(`/requests/${requestId}/applicants/${applicantId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setReloadCounter((value) => value + 1);
  };

  const totalApplicants = requests.reduce((sum, request) => sum + request.applicants.length, 0);
  const acceptedApplicants = requests.reduce(
    (sum, request) =>
      sum + request.applicants.filter((applicant) => applicant.status === 'accepted').length,
    0
  );
  const activeRequests = requests.filter((request) => request.status === 'open').length;

  return (
    <DashboardShell
      user={user}
      title="NGO dashboard"
      subtitle="Create urgent requests, watch volunteers apply, and accept the help that fits the need."
      notificationsCount={unreadCount}
      onLogout={logout}
      sidebar={
        <div className="space-y-6">
          <LocationSyncCard
            user={user}
            onUpdateLocation={updateLocation}
            title="NGO profile location"
            description="Saving coordinates here improves your profile and helps with future geofenced posts."
          />
          <NotificationsPanel notifications={notifications} onMarkRead={markNotificationRead} />
        </div>
      }
    >
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['Open requests', activeRequests],
          ['Applicants', totalApplicants],
          ['Accepted', acceptedApplicants],
        ].map(([label, value]) => (
          <div key={label} className="panel p-5">
            <p className="label">{label}</p>
            <p className="display-font mt-2 text-4xl text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      <RequestForm
        kind="ngo"
        eyebrow="Need help now?"
        heading="Post an NGO request"
        note="Nearby volunteers within 5 km receive in-app notifications automatically after you publish."
        submitLabel="Publish NGO request"
        onSubmit={handleCreateRequest}
      />

      <section className="panel p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label">Your activity</p>
            <h2 className="display-font mt-1 text-2xl text-slate-900">Requests and applicants</h2>
          </div>
          <p className="text-sm text-slate-500">
            {loading ? 'Refreshing requests...' : `${requests.length} requests in your workspace`}
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {requests.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              No requests yet. Create one above to notify nearby volunteers.
            </div>
          ) : (
            requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                role="ngo"
                currentUserId={user.id}
                expanded={expandedRequestId === request.id}
                onToggleApplicants={() =>
                  setExpandedRequestId((current) => (current === request.id ? '' : request.id))
                }
                onDecision={handleDecision}
              />
            ))
          )}
        </div>
      </section>
    </DashboardShell>
  );
}


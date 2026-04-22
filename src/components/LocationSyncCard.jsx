import { useState } from 'react';
import { getBrowserCoordinates } from '../lib/location.js';

export default function LocationSyncCard({
  user,
  onUpdateLocation,
  title = 'Location sync',
  description = 'Keep your profile pinned to a live location so 5 km filtering works correctly.',
}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSync = async () => {
    setBusy(true);
    setMessage('');
    try {
      const coords = await getBrowserCoordinates();
      await onUpdateLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
        locationLabel: user.locationLabel || 'Current location',
      });
      setMessage('Location synced from browser GPS.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel p-5">
      <p className="label">{title}</p>
      <h2 className="display-font mt-1 text-2xl text-slate-900">Live location</h2>
      <p className="mt-2 text-sm text-slate-600">{description}</p>

      <div className="mt-4 rounded-3xl bg-slate-50 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge bg-emerald-100 text-emerald-700">
            {Number.isFinite(user.latitude) && Number.isFinite(user.longitude)
              ? 'GPS ready'
              : 'Location missing'}
          </span>
          {user.locationLabel ? (
            <span className="badge bg-slate-100 text-slate-600">{user.locationLabel}</span>
          ) : null}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          {Number.isFinite(user.latitude) && Number.isFinite(user.longitude)
            ? `${user.latitude.toFixed(4)}, ${user.longitude.toFixed(4)}`
            : 'No coordinates saved yet.'}
        </p>
      </div>

      <button
        className="button-primary mt-4 w-full"
        onClick={handleSync}
        type="button"
        disabled={busy}
      >
        {busy ? 'Reading GPS...' : 'Use browser location'}
      </button>

      {message ? <p className="mt-3 text-sm text-slate-500">{message}</p> : null}
    </section>
  );
}


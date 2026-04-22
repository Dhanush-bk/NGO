import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_LABELS, SKILL_OPTIONS } from '../lib/constants.js';
import { getBrowserCoordinates } from '../lib/location.js';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  locationLabel: '',
  skills: '',
  latitude: '',
  longitude: '',
};

function RoleTab({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
        active
          ? 'bg-go-secondary text-white shadow-lg shadow-emerald-200'
          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
      }`}
    >
      {children}
    </button>
  );
}

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const [mode, setMode] = useState('signup');
  const [role, setRole] = useState('ngo');
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleUseLocation = async () => {
    setMessage('');
    try {
      const coords = await getBrowserCoordinates();
      setForm((current) => ({
        ...current,
        latitude: coords.latitude,
        longitude: coords.longitude,
        locationLabel: current.locationLabel || 'Current location',
      }));
      setMessage('GPS captured for your profile.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');

    try {
      if (mode === 'signup' && form.password !== form.confirmPassword) {
        throw new Error('Passwords do not match.');
      }

      const payload = {
        role,
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        locationLabel: form.locationLabel,
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
        skills: role === 'volunteer' ? form.skills : [],
      };

      const user =
        mode === 'login'
          ? await login({
              role,
              email: form.email,
              password: form.password,
            })
          : await signup(payload);

      navigate(user.role === 'ngo' ? '/ngo' : '/volunteer', { replace: true });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-go-radial px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl items-center gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative overflow-hidden rounded-[36px] border border-white/70 bg-white/70 p-8 shadow-soft backdrop-blur xl:p-10">
          <div className="absolute right-6 top-6 h-32 w-32 rounded-full bg-go-primary/10 blur-3xl" />
          <div className="absolute bottom-6 left-6 h-40 w-40 rounded-full bg-go-accent/10 blur-3xl" />

          <div className="relative max-w-2xl">
            <p className="label">GO.help</p>
            <h1 className="display-font mt-4 text-4xl leading-tight text-slate-900 sm:text-5xl">
              Where NGOs and volunteers meet at the right place, at the right time.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
              Role-based dashboards, 5 km geofencing, skill filters, and in-app notifications make
              neighborhood action feel immediate instead of scattered.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                ['5 km', 'geo alerts'],
                ['2 / week', 'Volunteer post cap'],
                ['Live', 'notification feed'],
              ].map(([value, label]) => (
                <div key={label} className="rounded-[28px] bg-slate-900 px-5 py-4 text-white shadow-lg">
                  <p className="text-2xl font-black">{value}</p>
                  <p className="mt-1 text-sm text-slate-300">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <div className="rounded-[28px] bg-emerald-50 p-5">
                <p className="text-sm font-semibold text-emerald-800">For NGOs</p>
                <p className="mt-2 text-sm leading-6 text-emerald-900/80">
                  Post urgent needs, review applicants, and accept volunteers from your own
                  dashboard.
                </p>
              </div>
              <div className="rounded-[28px] bg-orange-50 p-5">
                <p className="text-sm font-semibold text-orange-800">For volunteers</p>
                <p className="mt-2 text-sm leading-6 text-orange-900/80">
                  Filter nearby requests by skills and category, then apply to the ones you can
                  reach quickly.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="rounded-[28px] bg-slate-900 p-5 text-white">
            <p className="label text-emerald-300">Access GO.help</p>
            <h2 className="display-font mt-2 text-3xl">Login or create your role-based account.</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              {ROLE_LABELS[role]} accounts stay separate, so NGOs post requests and volunteers
              manage applications without crossing streams.
            </p>
          </div>

          <div className="mt-5 flex gap-3">
            <RoleTab active={role === 'ngo'} onClick={() => setRole('ngo')}>
              NGO Login
            </RoleTab>
            <RoleTab active={role === 'volunteer'} onClick={() => setRole('volunteer')}>
              Volunteer Login
            </RoleTab>
          </div>

          <div className="mt-5 flex gap-3 rounded-3xl bg-slate-100 p-2">
            <button
              type="button"
              className={`flex-1 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
              onClick={() => setMode('signup')}
            >
              Sign up
            </button>
            <button
              type="button"
              className={`flex-1 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
              onClick={() => setMode('login')}
            >
              Log in
            </button>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {mode === 'signup' ? (
              <>
                <div>
                  <label className="label" htmlFor="name">
                    {role === 'ngo' ? 'NGO / organisation name' : 'Full name'}
                  </label>
                  <input
                    id="name"
                    className="input mt-2"
                    value={form.name}
                    onChange={handleChange('name')}
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="phone">
                      Phone
                    </label>
                    <input
                      id="phone"
                      className="input mt-2"
                      value={form.phone}
                      onChange={handleChange('phone')}
                      required
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="location">
                      Location
                    </label>
                    <input
                      id="location"
                      className="input mt-2"
                      value={form.locationLabel}
                      onChange={handleChange('locationLabel')}
                      placeholder="City, ward, or area"
                    />
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="input mt-2"
                    value={form.email}
                    onChange={handleChange('email')}
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="password">
                      Password
                    </label>
                    <input
                      id="password"
                      type="password"
                      className="input mt-2"
                      value={form.password}
                      onChange={handleChange('password')}
                      required
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="confirmPassword">
                      Confirm password
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      className="input mt-2"
                      value={form.confirmPassword}
                      onChange={handleChange('confirmPassword')}
                      required
                    />
                  </div>
                </div>

                {role === 'volunteer' ? (
                  <div>
                    <label className="label" htmlFor="skills">
                      Skills
                    </label>
                    <input
                      id="skills"
                      className="input mt-2"
                      value={form.skills}
                      onChange={handleChange('skills')}
                      placeholder={SKILL_OPTIONS.join(', ')}
                    />
                    <p className="mt-2 text-xs text-slate-500">
                      These help us match you with nearby NGO requests.
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-slate-50 p-4">
                  <button className="button-secondary" type="button" onClick={handleUseLocation}>
                    Capture GPS
                  </button>
                  <div className="text-sm text-slate-500">
                    {Number.isFinite(Number(form.latitude)) && Number.isFinite(Number(form.longitude))
                      ? `Location captured: ${Number(form.latitude).toFixed(4)}, ${Number(
                          form.longitude
                        ).toFixed(4)}`
                      : 'GPS is optional, but nearby matching works best when it is saved.'}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="label" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="input mt-2"
                    value={form.email}
                    onChange={handleChange('email')}
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="password">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    className="input mt-2"
                    value={form.password}
                    onChange={handleChange('password')}
                    required
                  />
                </div>
              </>
            )}

            <button className="button-primary w-full" type="submit" disabled={busy}>
              {busy
                ? 'Please wait...'
                : mode === 'signup'
                ? `Create ${ROLE_LABELS[role]} account`
                : `Log in as ${ROLE_LABELS[role]}`}
            </button>
          </form>

          {message ? (
            <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {message}
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}


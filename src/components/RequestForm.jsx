import { useEffect, useState } from 'react';
import { REQUEST_CATEGORIES } from '../lib/constants.js';
import { getBrowserCoordinates } from '../lib/location.js';
import { splitList } from '../lib/format.js';

const emptyForm = {
  title: '',
  description: '',
  category: REQUEST_CATEGORIES[0],
  requiredSkills: '',
  volunteersNeeded: 1,
  locationLabel: '',
  latitude: '',
  longitude: '',
};

export default function RequestForm({
  kind,
  submitLabel,
  eyebrow,
  heading,
  note,
  defaultVolunteersNeeded = 1,
  onSubmit,
}) {
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setForm((current) => ({
      ...current,
      volunteersNeeded: defaultVolunteersNeeded,
    }));
  }, [defaultVolunteersNeeded]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((current) => ({
      ...current,
      [field]: field === 'volunteersNeeded' ? Number(value) : value,
    }));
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
      setMessage('GPS coordinates captured for this post.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');

    try {
      await onSubmit({
        kind,
        title: form.title,
        description: form.description,
        category: form.category,
        requiredSkills: splitList(form.requiredSkills),
        volunteersNeeded: Number(form.volunteersNeeded || defaultVolunteersNeeded),
        locationLabel: form.locationLabel,
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
      });
      setForm({
        ...emptyForm,
        category: REQUEST_CATEGORIES[0],
        volunteersNeeded: defaultVolunteersNeeded,
      });
      setMessage('Posted successfully.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel p-5">
      <p className="label">{eyebrow}</p>
      <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="display-font text-2xl text-slate-900">{heading}</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">{note}</p>
        </div>
        <button className="button-secondary" type="button" onClick={handleUseLocation}>
          Use current location
        </button>
      </div>

      <form className="mt-5 grid gap-4 lg:grid-cols-2" onSubmit={handleSubmit}>
        <div className="lg:col-span-2">
          <label className="label" htmlFor={`${kind}-title`}>
            Title
          </label>
          <input
            id={`${kind}-title`}
            className="input mt-2"
            value={form.title}
            onChange={handleChange('title')}
            placeholder="Need 12 volunteers for food distribution"
            required
          />
        </div>

        <div className="lg:col-span-2">
          <label className="label" htmlFor={`${kind}-description`}>
            Description
          </label>
          <textarea
            id={`${kind}-description`}
            className="input mt-2 min-h-[120px] resize-y"
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Explain the work, timeline, and what volunteers should expect."
            required
          />
        </div>

        <div>
          <label className="label" htmlFor={`${kind}-category`}>
            Category
          </label>
          <select
            id={`${kind}-category`}
            className="input mt-2"
            value={form.category}
            onChange={handleChange('category')}
          >
            {REQUEST_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor={`${kind}-volunteers`}>
            Volunteers needed
          </label>
          <input
            id={`${kind}-volunteers`}
            type="number"
            min="1"
            className="input mt-2"
            value={form.volunteersNeeded}
            onChange={handleChange('volunteersNeeded')}
          />
        </div>

        <div className="lg:col-span-2">
          <label className="label" htmlFor={`${kind}-skills`}>
            Required skills
          </label>
          <input
            id={`${kind}-skills`}
            className="input mt-2"
            value={form.requiredSkills}
            onChange={handleChange('requiredSkills')}
            placeholder="Teaching, first aid, logistics"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="label" htmlFor={`${kind}-location`}>
            Location label
          </label>
          <input
            id={`${kind}-location`}
            className="input mt-2"
            value={form.locationLabel}
            onChange={handleChange('locationLabel')}
            placeholder="Ward 12, Hyderabad, or your venue name"
            required
          />
        </div>

        <div className="lg:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-500">
            {Number.isFinite(Number(form.latitude)) && Number.isFinite(Number(form.longitude))
              ? `Coordinates captured: ${Number(form.latitude).toFixed(4)}, ${Number(
                  form.longitude
                ).toFixed(4)}`
              : 'Coordinates not captured yet.'}
          </div>
          <button className="button-primary" type="submit" disabled={busy}>
            {busy ? 'Publishing...' : submitLabel}
          </button>
        </div>
      </form>

      {message ? (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">{message}</p>
      ) : null}
    </section>
  );
}


import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { createEvent, fetchEventById, updateEvent } from '../api/events';
import { getErrorMessage } from '../api/client';

const EMPTY_FORM = {
  event_code: '',
  name: '',
  venue: '',
  category: '',
  description: '',
  image_url: '',
  event_datetime: '',
  ticket_price: '',
  available_seats: '',
};

function toLocalInputValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    fetchEventById(id)
      .then((ev) => {
        setForm({
          event_code: ev.event_code,
          name: ev.name,
          venue: ev.venue,
          category: ev.category,
          description: ev.description || '',
          image_url: ev.image_url || '',
          event_datetime: toLocalInputValue(ev.event_datetime),
          ticket_price: String(ev.ticket_price),
          available_seats: String(ev.available_seats),
        });
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load event.')))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        event_code: form.event_code,
        name: form.name,
        venue: form.venue,
        category: form.category,
        description: form.description || null,
        image_url: form.image_url || null,
        event_datetime: new Date(form.event_datetime).toISOString(),
        ticket_price: Number(form.ticket_price),
        available_seats: parseInt(form.available_seats, 10),
      };

      if (isEdit) {
        await updateEvent(id, payload);
      } else {
        await createEvent(payload);
      }
      navigate('/admin');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save event.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          {isEdit ? 'Edit Event' : 'Create New Event'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isEdit ? 'Update event details and capacity' : 'Publish a new event for ticket booking'}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Event Code</label>
              <input
                type="text"
                required
                value={form.event_code}
                onChange={handleChange('event_code')}
                placeholder="EVT-2027-01"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Category</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={handleChange('category')}
                placeholder="Conference, Music, Workshop"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Event Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Cloud Native Summit"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Venue</label>
            <input
              type="text"
              required
              value={form.venue}
              onChange={handleChange('venue')}
              placeholder="Grand Convention Hall"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={form.event_datetime}
                onChange={handleChange('event_datetime')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Ticket Price ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.ticket_price}
                onChange={handleChange('ticket_price')}
                placeholder="49.99"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Available Seats</label>
              <input
                type="number"
                min="0"
                required
                value={form.available_seats}
                onChange={handleChange('available_seats')}
                placeholder="100"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Image URL <span className="text-slate-400">(optional)</span>
            </label>
            <input
              type="url"
              value={form.image_url}
              onChange={handleChange('image_url')}
              placeholder="https://images.unsplash.com/..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Description <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={handleChange('description')}
              placeholder="Brief overview of the event..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link
              to="/admin"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-indigo-400"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : isEdit ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { addEventSeats, deleteEvent, fetchEvents } from '../api/events';
import { getErrorMessage } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';

export default function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [seatInputs, setSeatInputs] = useState({});

  const loadEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEvents(true);
      setEvents(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setNotice('');
    try {
      await deleteEvent(deleteTarget.id);
      setNotice(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete event.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleAddSeats = async (eventId) => {
    const seats = parseInt(seatInputs[eventId] || '0', 10);
    if (!seats || seats <= 0) {
      setError('Enter a positive number of seats to add.');
      return;
    }
    setError('');
    setNotice('');
    try {
      const updated = await addEventSeats(eventId, seats);
      setNotice(`Added ${seats} seats to "${updated.name}".`);
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      await loadEvents();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to add seats.'));
    }
  };

  const totalSeats = events.reduce((acc, ev) => acc + ev.available_seats, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">Manage events, pricing, and seat capacity</p>
        </div>
        <Link
          to="/admin/events/new"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
        >
          <PlusCircle className="h-4 w-4" />
          New Event
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Events</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Upcoming Events
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">
            {events.filter((e) => new Date(e.event_datetime) > new Date()).length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Total Available Seats
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{totalSeats}</p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5">Add Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No events created yet.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{ev.name}</p>
                      <p className="text-xs text-slate-500">
                        {ev.event_code} · {ev.venue}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {new Date(ev.event_datetime).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      ${Number(ev.ticket_price).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {ev.available_seats}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          placeholder="+Seats"
                          value={seatInputs[ev.id] || ''}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                          }
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(ev.id)}
                          className="inline-flex items-center rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700"
                          title="Add seats"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/events/${ev.id}/edit`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit event"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete event"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Existing bookings for this event will also be removed.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

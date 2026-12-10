import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { getErrorMessage } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [targetBooking, setTargetBooking] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyBookings();
      setBookings(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load bookings.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleConfirmCancel = async () => {
    if (!targetBooking) return;
    setCancelling(true);
    setError('');
    setNotice('');
    try {
      await cancelBooking(targetBooking.id);
      setNotice(`Booking #${targetBooking.id} cancelled and seats restored.`);
      setTargetBooking(null);
      await loadBookings();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to cancel booking.'));
      setTargetBooking(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
        <p className="text-sm text-slate-500">View your ticket confirmations and manage cancellations</p>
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

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Ticket className="h-12 w-12 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-500">Explore upcoming events and reserve your seats.</p>
          <Link
            to="/"
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'cancelled';
            const eventStarted = new Date(booking.event.event_datetime) <= new Date();
            const canCancel = !isCancelled && !eventStarted;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">#{booking.id}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isCancelled
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      Booked {new Date(booking.booked_at).toLocaleString()}
                    </span>
                  </div>

                  <Link
                    to={`/events/${booking.event.id}`}
                    className="block text-lg font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {booking.event.name}
                  </Link>

                  <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-500" />
                      {new Date(booking.event.event_datetime).toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-500" />
                      {booking.event.venue}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">{booking.quantity} ticket(s)</p>
                    <p className="text-lg font-bold text-slate-900">
                      ${Number(booking.total_price).toFixed(2)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setTargetBooking(booking)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(targetBooking)}
        title="Cancel this booking?"
        message={
          targetBooking
            ? `Are you sure you want to cancel ${targetBooking.quantity} ticket(s) for "${targetBooking.event.name}"?`
            : ''
        }
        confirmLabel="Yes, Cancel"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setTargetBooking(null)}
      />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Tag, Ticket, Users } from 'lucide-react';
import { fetchEventById } from '../api/events';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);

  const loadEvent = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEventById(id);
      setEvent(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Event not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />;
  }

  if (error || !event) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="text-sm font-medium text-rose-700">{error || 'Event not found.'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline">
          Back to events
        </Link>
      </div>
    );
  }

  const isPast = new Date(event.event_datetime) <= new Date();
  const soldOut = event.available_seats <= 0;

  const handleBookClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setShowBookingModal(true);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {event.image_url ? (
          <img src={event.image_url} alt={event.name} className="h-64 w-full object-cover" />
        ) : (
          <div className="flex h-52 w-full items-center justify-center bg-gradient-to-r from-indigo-600 to-purple-600">
            <Ticket className="h-16 w-16 text-white/80" />
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {event.category}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-mono text-slate-700">
                  {event.event_code}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{event.name}</h1>
            </div>

            <div className="rounded-xl bg-slate-50 px-5 py-3 text-right">
              <span className="text-xs text-slate-500">Ticket Price</span>
              <p className="text-2xl font-bold text-indigo-600">
                ${Number(event.ticket_price).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3 text-sm">
            <div className="flex items-center gap-2.5 text-slate-700">
              <Calendar className="h-5 w-5 text-indigo-500 shrink-0" />
              <span>{new Date(event.event_datetime).toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <MapPin className="h-5 w-5 text-indigo-500 shrink-0" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Users className="h-5 w-5 text-indigo-500 shrink-0" />
              <span>{event.available_seats} seats remaining</span>
            </div>
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
              <Tag className="h-4 w-4" />
              About this event
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {event.description || 'No additional description provided for this event.'}
            </p>
          </div>

          <div className="border-t border-slate-100 pt-5 flex justify-end">
            <button
              type="button"
              disabled={isPast || soldOut}
              onClick={handleBookClick}
              className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition"
            >
              {isPast ? 'Event Ended' : soldOut ? 'Sold Out' : 'Book Tickets'}
            </button>
          </div>
        </div>
      </div>

      {showBookingModal && (
        <BookingModal
          event={event}
          onClose={() => setShowBookingModal(false)}
          onBooked={() => loadEvent()}
        />
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, Users } from 'lucide-react';

const FALLBACK_GRADIENTS = [
  'from-indigo-500 to-purple-600',
  'from-sky-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
];

export default function EventCard({ event, onQuickBook }) {
  const formattedDate = new Date(event.event_datetime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const gradient = FALLBACK_GRADIENTS[event.id % FALLBACK_GRADIENTS.length];
  const soldOut = event.available_seats <= 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradient} p-6`}>
            <Ticket className="h-12 w-12 text-white/80" />
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm">
          {event.category}
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-mono text-white">
          {event.event_code}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-slate-900 line-clamp-1">{event.name}</h3>
        <div className="mt-2.5 space-y-1.5 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className="truncate">{formattedDate}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className={soldOut ? 'font-medium text-rose-600' : ''}>
              {soldOut ? 'Sold out' : `${event.available_seats} seats available`}
            </span>
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="text-xs text-slate-500">Ticket Price</span>
            <p className="text-lg font-bold text-slate-900">${Number(event.ticket_price).toFixed(2)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/events/${event.id}`}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Details
            </Link>
            {onQuickBook && (
              <button
                type="button"
                disabled={soldOut}
                onClick={() => onQuickBook(event)}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition"
              >
                {soldOut ? 'Full' : 'Book'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

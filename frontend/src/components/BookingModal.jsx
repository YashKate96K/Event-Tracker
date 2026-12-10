import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { bookEventTickets } from '../api/events';
import { getErrorMessage } from '../api/client';

export default function BookingModal({ event, onClose, onBooked }) {
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  if (!event) return null;

  const parsedQty = Math.max(1, parseInt(quantity || '1', 10));
  const totalPrice = (Number(event.ticket_price) * parsedQty).toFixed(2);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const booking = await bookEventTickets(event.id, parsedQty);
      setConfirmation(booking);
      if (onBooked) onBooked(booking);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to complete booking.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {confirmation ? 'Booking Confirmed!' : 'Book Tickets'}
            </h2>
            <p className="text-sm text-slate-500">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmation ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-800">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              <div className="text-sm">
                <p className="font-semibold">Booking #{confirmation.id} confirmed</p>
                <p>
                  {confirmation.quantity} ticket(s) — Total ${Number(confirmation.total_price).toFixed(2)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div className="rounded-xl bg-slate-50 p-4 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Available seats</span>
                <span className="font-semibold text-slate-900">{event.available_seats}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Price per ticket</span>
                <span className="font-semibold text-slate-900">${Number(event.ticket_price).toFixed(2)}</span>
              </div>
            </div>

            <div>
              <label htmlFor="ticket-qty" className="block text-sm font-medium text-slate-700">
                Number of Tickets
              </label>
              <input
                id="ticket-qty"
                type="number"
                min={1}
                max={Math.max(1, event.available_seats)}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                required
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-sm font-medium text-slate-600">Total Amount</span>
              <span className="text-xl font-bold text-indigo-600">${totalPrice}</span>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || event.available_seats < 1}
                className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300"
              >
                {loading ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

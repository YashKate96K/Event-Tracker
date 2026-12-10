import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';

import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import MyBookingsPage from '../pages/MyBookingsPage';
import BookingModal from '../components/BookingModal';
import { AuthProvider } from '../context/AuthContext';
import * as eventsApi from '../api/events';
import * as bookingsApi from '../api/bookings';
import * as authApi from '../api/auth';

vi.mock('../api/events');
vi.mock('../api/bookings');
vi.mock('../api/auth');

describe('EventPulse Frontend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders upcoming events on HomePage', async () => {
    eventsApi.fetchEvents.mockResolvedValue([
      {
        id: 1,
        event_code: 'EVT-101',
        name: 'React Conf 2027',
        venue: 'Main Auditorium',
        category: 'Tech',
        event_datetime: '2027-05-10T10:00:00Z',
        ticket_price: '120.00',
        available_seats: 50,
      },
    ]);

    render(
      <MemoryRouter>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('React Conf 2027')).toBeInTheDocument();
    expect(screen.getByText('50 seats available')).toBeInTheDocument();
    expect(screen.getByText('$120.00')).toBeInTheDocument();
  });

  it('calculates total and confirms booking in BookingModal', async () => {
    const user = userEvent.setup();
    const onBooked = vi.fn();
    eventsApi.bookEventTickets.mockResolvedValue({
      id: 42,
      quantity: 3,
      total_price: '150.00',
      status: 'confirmed',
    });

    render(
      <BookingModal
        event={{
          id: 1,
          name: 'Jazz Night',
          ticket_price: '50.00',
          available_seats: 10,
        }}
        onClose={vi.fn()}
        onBooked={onBooked}
      />
    );

    const qtyInput = screen.getByLabelText(/Number of Tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    expect(await screen.findByText(/Booking #42 confirmed/i)).toBeInTheDocument();
    expect(onBooked).toHaveBeenCalledTimes(1);
  });

  it('submits login credentials on LoginPage', async () => {
    const user = userEvent.setup();
    authApi.loginUser.mockResolvedValue({
      access_token: 'fake-jwt',
      token_type: 'bearer',
      user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' },
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/Email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(authApi.loginUser).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'password123',
      });
    });
  });

  it('shows confirmation dialog before cancelling a booking on MyBookingsPage', async () => {
    const user = userEvent.setup();
    bookingsApi.fetchMyBookings.mockResolvedValue([
      {
        id: 7,
        quantity: 2,
        total_price: '80.00',
        status: 'confirmed',
        booked_at: '2026-12-01T10:00:00Z',
        event: {
          id: 3,
          name: 'Cloud Summit',
          venue: 'Expo Center',
          event_datetime: '2027-08-15T10:00:00Z',
        },
      },
    ]);
    bookingsApi.cancelBooking.mockResolvedValue({ id: 7, status: 'cancelled' });

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Cloud Summit')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Cancel Booking/i }));
    expect(screen.getByText(/Cancel this booking\?/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Yes, Cancel/i }));
    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(7);
    });
  });
});

# EventPulse — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **FastAPI**, **MySQL**, **SQLAlchemy**, **React (Vite)**, and **Tailwind CSS**, developed using **Test-Driven Development (TDD)**.

---

## Features

- **Authentication & RBAC**: User registration, login, bcrypt password hashing, JWT authentication, and role-based access control (`user` and `admin`).
- **Event Management**: Browse upcoming events, search and filter by name, venue, category, date range, and price range. Admins can create, update, delete events, and add additional seats.
- **Ticket Booking**: Book multiple tickets with quantity validation, automatic seat deduction, past-event prevention, price locking at booking time, and row-level locking (`SELECT ... FOR UPDATE`) to prevent overbooking under concurrent requests.
- **Booking Cancellation**: View personal bookings and cancel confirmed bookings before the event starts, restoring seats exactly once.
- **Responsive UI**: Modern SaaS-style interface with navbar/sidebar navigation, event cards, booking modal, confirmation dialogs, and Admin Dashboard.

---

## Technology Stack

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy ORM, Pydantic, python-jose (JWT), Passlib (bcrypt)
- **Database**: MySQL (InnoDB)
- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React
- **Testing**: Pytest + FastAPI TestClient (backend), Vitest + React Testing Library (frontend)

---

## Architecture

```text
React + Vite + Tailwind CSS  (Port 5173)
        │  Axios (REST + JWT Bearer Token)
        ▼
FastAPI Backend              (Port 8000)
  ├── routes/       HTTP endpoints & dependency guards
  ├── services/     Business logic & DB transactions
  ├── schemas/      Pydantic request/response validation
  ├── models/       SQLAlchemy ORM models (User, Event, Booking)
  └── core/         Config & JWT/bcrypt security
        │  pymysql
        ▼
MySQL Database               (Port 3306)
```

---

## Installation & Setup

### 1. Database Setup (MySQL)

Create the application and test databases:

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS event_booking;"
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS event_booking_test;"
```

### 2. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
Copy-Item .env.example .env
```

Update `backend/.env` with your MySQL credentials and a strong `JWT_SECRET_KEY`:

```env
DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/event_booking
TEST_DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/event_booking_test
JWT_SECRET_KEY=your-strong-secret-key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ORIGINS=http://localhost:5173
```

Start the backend server (tables are created automatically on startup):

```powershell
.\.venv\Scripts\uvicorn app.main:app --reload
```

- API Base URL: `http://127.0.0.1:8000`
- Swagger Docs: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

- Frontend URL: `http://localhost:5173`

### 4. Creating an Admin Account

Public registration always creates standard `user` accounts. To promote a registered user to `admin`:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-admin@example.com';
```

---

## API Documentation

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |

### Events
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List upcoming events (`?include_past=true` for all) |
| `GET` | `/api/events/search` | Public | Filter by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price` |
| `GET` | `/api/events/{id}` | Public | Get event details |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/{id}` | Admin | Update an event |
| `DELETE` | `/api/events/{id}` | Admin | Delete an event |
| `POST` | `/api/events/{id}/add-seats` | Admin | Add seats to an event |
| `POST` | `/api/events/{id}/book` | User | Book tickets atomically |

### Bookings
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/me` | User | List authenticated user's bookings |
| `POST` | `/api/bookings/{id}/cancel` | User | Cancel own booking before event starts |

---

## Running Tests

### Backend (Pytest)
```powershell
cd backend
.\.venv\Scripts\pytest -v
```
*(Set `TEST_DATABASE_URL` in your environment to run against MySQL `event_booking_test`; otherwise tests run against an isolated in-memory SQLite database.)*

### Frontend (Vitest + React Testing Library)
```powershell
cd frontend
npm test
```

---

## Screenshots

![Screenshot 1](screenshoots/Screenshot%202026-12-12%20111323.png)

![Screenshot 2](screenshoots/Screenshot%202026-12-12%20111526.png)

![Screenshot 3](screenshoots/Screenshot%202026-12-12%20111719.png)

---

## My AI Usage

- **How AI Was Used**: AI assistance (Antigravity) was used across architecture planning, scaffolding the FastAPI + React project structure, writing TDD test cases first (Red → Green → Refactor), implementing SQLAlchemy row-level locking (`with_for_update()`), building responsive Tailwind UI components, and drafting documentation.
- **Verification & Ownership**: Every backend and frontend feature was verified by executing `pytest` (21 tests) and `vitest` (4 tests) plus `vite build`. During testing, a frontend input-handling edge case in `BookingModal` was caught by the Vitest suite and fixed immediately.
- **Reflection**: Using AI alongside strict TDD kept the codebase clean, modular, and easy to reason about, while automated tests ensured all business rules (concurrency, authorization, and cancellation invariants) were genuinely enforced.
- **Conversation History**: Exported AI conversation histories should be saved in the `prompts/` directory per assessment guidelines.

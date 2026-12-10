from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password
from app.models.event import Event
from app.models.user import User
from tests.conftest import TestingSessionLocal


def _create_event(db: Session, *, days_offset: int = 5, seats: int = 10, price: str = "50.00") -> Event:
    event = Event(
        event_code=f"EVT-{datetime.now(timezone.utc).timestamp()}",
        name="Live Jazz Night",
        venue="Blue Note Hall",
        category="Music",
        event_datetime=datetime.now(timezone.utc) + timedelta(days=days_offset),
        ticket_price=Decimal(price),
        available_seats=seats,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def test_book_tickets_success(client: TestClient, db_session: Session, user_headers: dict[str, str]):
    event = _create_event(db_session, seats=10, price="75.00")

    res = client.post(
        f"/api/events/{event.id}/book",
        json={"quantity": 3},
        headers=user_headers,
    )
    assert res.status_code == 201
    data = res.json()
    assert data["event_id"] == event.id
    assert data["quantity"] == 3
    assert float(data["total_price"]) == 225.00
    assert data["status"] == "confirmed"
    assert "booked_at" in data

    db_session.refresh(event)
    assert event.available_seats == 7


def test_book_insufficient_seats_does_not_modify_seats(
    client: TestClient, db_session: Session, user_headers: dict[str, str]
):
    event = _create_event(db_session, seats=2)

    res = client.post(
        f"/api/events/{event.id}/book",
        json={"quantity": 5},
        headers=user_headers,
    )
    assert res.status_code == 400
    db_session.refresh(event)
    assert event.available_seats == 2


def test_book_invalid_quantity_rejected(
    client: TestClient, db_session: Session, user_headers: dict[str, str]
):
    event = _create_event(db_session, seats=10)

    for invalid_qty in [0, -3, "abc", 1.5]:
        res = client.post(
            f"/api/events/{event.id}/book",
            json={"quantity": invalid_qty},
            headers=user_headers,
        )
        assert res.status_code == 422

    db_session.refresh(event)
    assert event.available_seats == 10


def test_book_past_event_rejected(
    client: TestClient, db_session: Session, user_headers: dict[str, str]
):
    past_event = _create_event(db_session, days_offset=-2, seats=10)

    res = client.post(
        f"/api/events/{past_event.id}/book",
        json={"quantity": 2},
        headers=user_headers,
    )
    assert res.status_code == 400
    db_session.refresh(past_event)
    assert past_event.available_seats == 10


def test_get_my_bookings_and_cancel_restores_seats_once(
    client: TestClient, db_session: Session, user_headers: dict[str, str]
):
    event = _create_event(db_session, seats=10, price="40.00")

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"quantity": 4},
        headers=user_headers,
    ).json()

    my_res = client.get("/api/bookings/me", headers=user_headers)
    assert my_res.status_code == 200
    assert len(my_res.json()) == 1
    assert my_res.json()[0]["id"] == booking["id"]
    assert my_res.json()[0]["event"]["name"] == "Live Jazz Night"

    cancel_res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"
    assert cancel_res.json()["cancelled_at"] is not None

    db_session.refresh(event)
    assert event.available_seats == 10

    # Duplicate cancellation must fail and not add extra seats
    dup_res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert dup_res.status_code == 400
    db_session.refresh(event)
    assert event.available_seats == 10


def test_unauthorized_user_cannot_cancel_others_booking(
    client: TestClient, db_session: Session, user_headers: dict[str, str]
):
    event = _create_event(db_session, seats=10)
    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"quantity": 2},
        headers=user_headers,
    ).json()

    other_user = User(
        name="Other User",
        email="other@example.com",
        password_hash=hash_password("password123"),
        role="user",
    )
    db_session.add(other_user)
    db_session.commit()
    db_session.refresh(other_user)
    other_headers = {
        "Authorization": f"Bearer {create_access_token(subject=other_user.id, role=other_user.role)}"
    }

    res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=other_headers)
    assert res.status_code == 403
    db_session.refresh(event)
    assert event.available_seats == 8


def test_cannot_cancel_after_event_started(
    client: TestClient, db_session: Session, user_headers: dict[str, str]
):
    event = _create_event(db_session, days_offset=2, seats=10)
    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"quantity": 2},
        headers=user_headers,
    ).json()

    # Simulate time passing so the event is now in the past
    event.event_datetime = datetime.now(timezone.utc) - timedelta(hours=1)
    db_session.commit()

    res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert res.status_code == 400


def test_concurrent_booking_maintains_seat_consistency(
    client: TestClient, db_session: Session, regular_user: User
):
    from app.services.booking_service import create_booking

    event = _create_event(db_session, seats=5, price="30.00")
    event_id = event.id
    user_id = regular_user.id

    def attempt_book() -> bool:
        thread_db = TestingSessionLocal()
        try:
            create_booking(thread_db, user_id=user_id, event_id=event_id, quantity=2)
            return True
        except Exception:
            thread_db.rollback()
            return False
        finally:
            thread_db.close()

    with ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(lambda _: attempt_book(), range(5)))

    success_count = sum(1 for r in results if r)
    assert success_count <= 2
    assert success_count >= 1

    db_session.commit()
    db_session.expire_all()
    refreshed = db_session.query(Event).filter(Event.id == event_id).first()
    assert refreshed.available_seats == 5 - (success_count * 2)
    assert refreshed.available_seats >= 0

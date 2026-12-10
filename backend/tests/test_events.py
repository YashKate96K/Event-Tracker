from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient


def _future_iso(days: int = 5) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _past_iso(days: int = 2) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def _sample_event(code: str = "EVT-001", **overrides) -> dict:
    payload = {
        "event_code": code,
        "name": "Tech Summit 2027",
        "venue": "Bengaluru Convention Center",
        "category": "Conference",
        "description": "Annual engineering conference",
        "event_datetime": _future_iso(10),
        "ticket_price": "99.50",
        "available_seats": 100,
    }
    payload.update(overrides)
    return payload


def test_admin_can_create_event(client: TestClient, admin_headers: dict[str, str]):
    res = client.post("/api/events", json=_sample_event(), headers=admin_headers)
    assert res.status_code == 201
    data = res.json()
    assert data["event_code"] == "EVT-001"
    assert data["name"] == "Tech Summit 2027"
    assert data["available_seats"] == 100
    assert float(data["ticket_price"]) == 99.50


def test_regular_user_cannot_create_update_delete_or_add_seats(
    client: TestClient, user_headers: dict[str, str], admin_headers: dict[str, str]
):
    create_forbidden = client.post("/api/events", json=_sample_event(), headers=user_headers)
    assert create_forbidden.status_code == 403

    created = client.post("/api/events", json=_sample_event(), headers=admin_headers).json()
    event_id = created["id"]

    assert client.put(f"/api/events/{event_id}", json={"name": "Hacked"}, headers=user_headers).status_code == 403
    assert client.delete(f"/api/events/{event_id}", headers=user_headers).status_code == 403
    assert (
        client.post(f"/api/events/{event_id}/add-seats", json={"seats": 10}, headers=user_headers).status_code == 403
    )


def test_duplicate_event_code_rejected(client: TestClient, admin_headers: dict[str, str]):
    first = client.post("/api/events", json=_sample_event("DUP-100"), headers=admin_headers)
    assert first.status_code == 201

    second = client.post("/api/events", json=_sample_event("DUP-100", name="Another Event"), headers=admin_headers)
    assert second.status_code == 409


def test_list_upcoming_events_excludes_past_events(client: TestClient, admin_headers: dict[str, str]):
    client.post("/api/events", json=_sample_event("FUT-1", event_datetime=_future_iso(5)), headers=admin_headers)
    client.post("/api/events", json=_sample_event("PST-1", event_datetime=_past_iso(2)), headers=admin_headers)

    res = client.get("/api/events")
    assert res.status_code == 200
    codes = [e["event_code"] for e in res.json()]
    assert "FUT-1" in codes
    assert "PST-1" not in codes


def test_get_event_by_id(client: TestClient, admin_headers: dict[str, str]):
    created = client.post("/api/events", json=_sample_event("DET-1"), headers=admin_headers).json()
    res = client.get(f"/api/events/{created['id']}")
    assert res.status_code == 200
    assert res.json()["event_code"] == "DET-1"

    not_found = client.get("/api/events/999999")
    assert not_found.status_code == 404


def test_search_and_filter_events(client: TestClient, admin_headers: dict[str, str]):
    client.post(
        "/api/events",
        json=_sample_event(
            "SRCH-1",
            name="Rock Concert",
            venue="Mumbai Arena",
            category="Music",
            ticket_price="50.00",
            event_datetime=_future_iso(3),
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event(
            "SRCH-2",
            name="AI Workshop",
            venue="Pune Tech Park",
            category="Workshop",
            ticket_price="150.00",
            event_datetime=_future_iso(15),
        ),
        headers=admin_headers,
    )

    by_name = client.get("/api/events/search", params={"name": "rock"})
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["SRCH-1"]

    by_venue = client.get("/api/events/search", params={"venue": "Pune"})
    assert [e["event_code"] for e in by_venue.json()] == ["SRCH-2"]

    by_category = client.get("/api/events/search", params={"category": "Music"})
    assert [e["event_code"] for e in by_category.json()] == ["SRCH-1"]

    by_price = client.get("/api/events/search", params={"min_price": 100, "max_price": 200})
    assert [e["event_code"] for e in by_price.json()] == ["SRCH-2"]

    by_date = client.get(
        "/api/events/search",
        params={"start_date": _future_iso(1), "end_date": _future_iso(7)},
    )
    assert [e["event_code"] for e in by_date.json()] == ["SRCH-1"]


def test_admin_update_delete_and_add_seats(client: TestClient, admin_headers: dict[str, str]):
    created = client.post("/api/events", json=_sample_event("UPD-1", available_seats=20), headers=admin_headers).json()
    event_id = created["id"]

    updated = client.put(
        f"/api/events/{event_id}",
        json={"name": "Updated Summit", "ticket_price": "120.00"},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Updated Summit"
    assert float(updated.json()["ticket_price"]) == 120.00

    added = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 30},
        headers=admin_headers,
    )
    assert added.status_code == 200
    assert added.json()["available_seats"] == 50

    invalid_add = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 0},
        headers=admin_headers,
    )
    assert invalid_add.status_code == 422

    deleted = client.delete(f"/api/events/{event_id}", headers=admin_headers)
    assert deleted.status_code == 204
    assert client.get(f"/api/events/{event_id}").status_code == 404

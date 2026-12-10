from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.main import app
from app.models.user import User
from app.routes.dependencies import get_current_user, require_admin


def test_register_user_success(client: TestClient):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Alice Johnson",
            "email": "alice@example.com",
            "password": "strongpassword123",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Alice Johnson"
    assert data["email"] == "alice@example.com"
    assert data["role"] == "user"
    assert "id" in data
    assert "password_hash" not in data
    assert "password" not in data


def test_register_duplicate_email_fails(client: TestClient):
    payload = {
        "name": "Alice",
        "email": "alice@example.com",
        "password": "strongpassword123",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/api/auth/register", json=payload)
    assert second.status_code == 409


def test_register_ignores_admin_role_escalation(client: TestClient):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Sneaky User",
            "email": "sneaky@example.com",
            "password": "strongpassword123",
            "role": "admin",
        },
    )
    assert response.status_code == 201
    assert response.json()["role"] == "user"


def test_login_success_returns_jwt(client: TestClient):
    client.post(
        "/api/auth/register",
        json={
            "name": "Bob Smith",
            "email": "bob@example.com",
            "password": "mypassword123",
        },
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "bob@example.com", "password": "mypassword123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "bob@example.com"
    assert data["user"]["role"] == "user"


def test_login_invalid_credentials_returns_401(client: TestClient):
    client.post(
        "/api/auth/register",
        json={
            "name": "Bob Smith",
            "email": "bob@example.com",
            "password": "mypassword123",
        },
    )
    bad_pw = client.post(
        "/api/auth/login",
        json={"email": "bob@example.com", "password": "wrongpassword"},
    )
    assert bad_pw.status_code == 401

    unknown_user = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "mypassword123"},
    )
    assert unknown_user.status_code == 401


def test_protected_and_admin_dependencies(client: TestClient, db_session: Session):
    @app.get("/_test/protected")
    def protected_route(user: User = Depends(get_current_user)):
        return {"email": user.email, "role": user.role}

    @app.get("/_test/admin")
    def admin_route(admin: User = Depends(require_admin)):
        return {"admin": admin.email}

    try:
        # 1. Missing token -> 401
        assert client.get("/_test/protected").status_code == 401

        # 2. Invalid token -> 401
        assert (
            client.get(
                "/_test/protected",
                headers={"Authorization": "Bearer invalid.token.here"},
            ).status_code
            == 401
        )

        # 3. Regular user can access protected, but gets 403 on admin route
        client.post(
            "/api/auth/register",
            json={
                "name": "Normal User",
                "email": "user@example.com",
                "password": "password123",
            },
        )
        user_token = client.post(
            "/api/auth/login",
            json={"email": "user@example.com", "password": "password123"},
        ).json()["access_token"]

        ok_res = client.get(
            "/_test/protected", headers={"Authorization": f"Bearer {user_token}"}
        )
        assert ok_res.status_code == 200
        assert ok_res.json()["email"] == "user@example.com"

        forbidden_res = client.get(
            "/_test/admin", headers={"Authorization": f"Bearer {user_token}"}
        )
        assert forbidden_res.status_code == 403

        # 4. Admin user can access admin route
        admin_user = User(
            name="Admin User",
            email="admin@example.com",
            password_hash=hash_password("adminpass123"),
            role="admin",
        )
        db_session.add(admin_user)
        db_session.commit()

        admin_token = client.post(
            "/api/auth/login",
            json={"email": "admin@example.com", "password": "adminpass123"},
        ).json()["access_token"]

        admin_res = client.get(
            "/_test/admin", headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert admin_res.status_code == 200
        assert admin_res.json()["admin"] == "admin@example.com"
    finally:
        app.router.routes = [
            r for r in app.router.routes if getattr(r, "path", "") not in {"/_test/protected", "/_test/admin"}
        ]

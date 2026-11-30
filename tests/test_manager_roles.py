import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from datetime import date, time

from database import Base, get_db
from main import app
from models import User, UserRole, Location, Edge
from auth import get_current_user
from main import require_manager

# Setup test DB
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

def override_require_manager():
    return User(id=1, username="mgr1", role=UserRole.MANAGER)

@pytest.fixture(autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[require_manager] = override_require_manager
    app.dependency_overrides[get_current_user] = override_require_manager
    
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    # Create users
    u1 = User(id=1, username="mgr1", password_hash="hash", role=UserRole.MANAGER)
    u2 = User(id=2, username="stu1", password_hash="hash", role=UserRole.STUDENT)
    
    # Create locations
    loc1 = Location(id=1, name="Admin Block", location_type="BUILDING", x_coordinate=10, y_coordinate=10)
    loc2 = Location(id=2, name="Library", location_type="BUILDING", x_coordinate=20, y_coordinate=20)
    
    # Create edge
    edge1 = Edge(id=1, source_id=1, destination_id=2, distance=14.1, is_open=True)
    
    db.add_all([u1, u2, loc1, loc2, edge1])
    db.commit()
    
    yield
    
    db.close()
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()

client = TestClient(app)

def test_get_users():
    response = client.get("/api/manager/users")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert data[0]["username"] == "mgr1"

def test_update_user_role():
    # Update student to manager
    response = client.patch("/api/manager/users/2/role", json={"role": "MANAGER"})
    assert response.status_code == 200
    assert response.json()["new_role"] == "MANAGER"

def test_cannot_update_own_role():
    # Mgr1 trying to update mgr1
    response = client.patch("/api/manager/users/1/role", json={"role": "STUDENT"})
    assert response.status_code == 400
    assert "cannot change your own role" in response.json()["detail"]

def test_create_location():
    response = client.post("/api/manager/locations", json={
        "name": "New Lab",
        "location_type": "LAB",
        "x": 30,
        "y": 30
    })
    assert response.status_code == 200
    assert response.json()["id"] == 3

def test_update_location():
    response = client.patch("/api/manager/locations/1", json={
        "name": "Updated Admin",
        "location_type": "BUILDING",
        "x": 15,
        "y": 15
    })
    assert response.status_code == 200
    
    # Verify
    db = TestingSessionLocal()
    loc = db.query(Location).filter(Location.id == 1).first()
    assert loc.name == "Updated Admin"
    db.close()

def test_delete_location_with_edges():
    # Loc 1 has an edge connected
    response = client.delete("/api/manager/locations/1")
    assert response.status_code == 400
    assert "connected to" in response.json()["detail"]

def test_delete_location_safe():
    # Delete edge first
    client.delete("/api/manager/edges/1")
    
    # Then delete loc
    response = client.delete("/api/manager/locations/1")
    assert response.status_code == 200

def test_create_edge():
    response = client.post("/api/manager/edges", json={
        "source_id": 2,
        "destination_id": 1,
        "distance": 15.0
    })
    assert response.status_code == 200

def test_update_edge():
    response = client.patch("/api/manager/edges/1", json={
        "source_id": 1,
        "destination_id": 2,
        "distance": 10.0,
        "is_open": False
    })
    assert response.status_code == 200
    
    db = TestingSessionLocal()
    edge = db.query(Edge).filter(Edge.id == 1).first()
    assert edge.is_open == False
    assert edge.distance == 10.0
    db.close()

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from main import app
from database import Base, get_db
from models import User, UserRole, Location, Edge

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_api.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    from auth import get_password_hash
    # Create test user
    u = User(username="teststudent", password_hash=get_password_hash("password"), role=UserRole.STUDENT)
    db.add(u)
    
    # Create nodes
    l1 = Location(id=1, name="A", location_type="GATE", x_coordinate=0.0, y_coordinate=0.0)
    l2 = Location(id=2, name="B", location_type="BUILDING", x_coordinate=1.0, y_coordinate=1.0)
    l3 = Location(id=3, name="C", location_type="BUILDING", x_coordinate=2.0, y_coordinate=2.0)
    
    db.add_all([l1, l2, l3])
    
    # Create edges
    # A -> B (cost = 5.0)
    e1 = Edge(source_id=1, destination_id=2, distance=5.0, is_open=True)
    # B -> C (cost = 1.0)
    e2 = Edge(source_id=2, destination_id=3, distance=1.0, is_open=True)
    # A -> C (Closed)
    e3 = Edge(source_id=1, destination_id=3, distance=2.0, is_open=False)
    
    db.add_all([e1, e2, e3])
    db.commit()
    
    yield db
    app.dependency_overrides.clear()
    
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def auth_headers():
    # Login to get token
    response = client.post("/token", data={"username": "teststudent", "password": "password"})
    # Since we mocked the password hash, we actually need to create a token directly
    # Wait, the app uses verify_password. I'll just mock the token.
    from auth import create_access_token
    token = create_access_token(data={"sub": "teststudent"})
    return {"Authorization": f"Bearer {token}"}

def test_locations_api_unauthorized():
    res = client.get("/api/navigation/locations")
    assert res.status_code == 401

def test_locations_api(setup_db, auth_headers):
    res = client.get("/api/navigation/locations", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 3
    assert data[0]["name"] == "A"

def test_route_api_unauthorized():
    res = client.get("/api/navigation/route?source_id=1&destination_id=2")
    assert res.status_code == 401

def test_successful_route(setup_db, auth_headers):
    res = client.get("/api/navigation/route?source_id=1&destination_id=3", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["reachable"] == True
    # Path A -> B -> C (A->C is closed)
    assert data["path_ids"] == [1, 2, 3]
    assert data["total_cost"] == 9.0

def test_same_source_destination(setup_db, auth_headers):
    res = client.get("/api/navigation/route?source_id=1&destination_id=1", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_cost"] == 0.0
    assert data["path_ids"] == [1]

def test_invalid_source(setup_db, auth_headers):
    res = client.get("/api/navigation/route?source_id=99&destination_id=2", headers=auth_headers)
    assert res.status_code == 400

def test_invalid_destination(setup_db, auth_headers):
    res = client.get("/api/navigation/route?source_id=1&destination_id=99", headers=auth_headers)
    assert res.status_code == 400

def test_closed_road_route_handling(setup_db, auth_headers):
    # A->C is closed. If B->C is also closed, then no route exists.
    # Let's temporarily close B->C
    edge = setup_db.query(Edge).filter(Edge.id == 2).first()
    edge.is_open = False
    setup_db.commit()
    
    res = client.get("/api/navigation/route?source_id=1&destination_id=3", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["reachable"] == False
    assert data["total_cost"] is None
    
    # Restore
    edge.is_open = True
    setup_db.commit()

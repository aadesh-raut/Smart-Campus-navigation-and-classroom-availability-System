from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import pytest

import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from database import Base, get_db
from main import app, require_student
from models import Location, Edge

# Setup test database
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_graph.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

client = TestClient(app)

from models import User, UserRole

def mock_require_student():
    return User(id=1, username="teststudent", role=UserRole.STUDENT)


from auth import get_current_user

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[require_student] = mock_require_student
    app.dependency_overrides[get_current_user] = mock_require_student
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    # Seed data
    l1 = Location(name="Main Gate", location_type="GATE", x_coordinate=0.0, y_coordinate=0.0)
    l2 = Location(name="Block A", location_type="DEPARTMENT", x_coordinate=5.0, y_coordinate=0.0)
    l3 = Location(name="Library", location_type="LIBRARY", x_coordinate=5.0, y_coordinate=3.0)
    
    db.add_all([l1, l2, l3])
    db.commit()
    
    e1 = Edge(source_id=l1.id, destination_id=l2.id, distance=5.0, is_open=True)
    e2 = Edge(source_id=l2.id, destination_id=l3.id, distance=3.0, is_open=False) # Closed edge
    
    db.add_all([e1, e2])
    db.commit()
    
    yield
    app.dependency_overrides.clear()
    
    # Teardown
    Base.metadata.drop_all(bind=engine)
    db.close()

def test_locations_load(setup_db):
    response = client.get("/api/navigation/locations")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 3
    names = [loc["name"] for loc in data]
    assert "Main Gate" in names
    assert "Block A" in names

    # check coordinates are present
    assert data[0]["x"] is not None
    assert data[0]["y"] is not None

def test_edges_load(setup_db):
    response = client.get("/api/navigation/edges")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    distances = [edge["distance"] for edge in data]
    assert 5.0 in distances
    assert 3.0 in distances

def test_graph_builds(setup_db):
    response = client.get("/api/navigation/graph")
    assert response.status_code == 200
    data = response.json()
    
    assert "nodes" in data
    assert "adjacency_list" in data
    
    nodes = data["nodes"]
    assert len(nodes) == 3
    
    adj_list = data["adjacency_list"]
    # Check that l1.id is connected to l2.id (bi-directional)
    l1_id = next(n["id"] for n in nodes if n["name"] == "Main Gate")
    l2_id = next(n["id"] for n in nodes if n["name"] == "Block A")
    l3_id = next(n["id"] for n in nodes if n["name"] == "Library")
    
    assert str(l1_id) in adj_list
    assert str(l2_id) in adj_list
    
    # Bidirectional adjacency works
    l1_neighbors = [n["neighbor_id"] for n in adj_list[str(l1_id)]]
    l2_neighbors = [n["neighbor_id"] for n in adj_list[str(l2_id)]]
    
    assert l2_id in l1_neighbors
    assert l1_id in l2_neighbors
    
    # Edge weights are valid
    l1_to_l2 = next(n for n in adj_list[str(l1_id)] if n["neighbor_id"] == l2_id)
    assert l1_to_l2["distance"] == 5.0
    
    # Closed roads are excluded
    # e2 (l2 to l3) is closed
    l3_neighbors = [n["neighbor_id"] for n in adj_list.get(str(l3_id), [])]
    assert l2_id not in l3_neighbors
    assert l3_id not in l2_neighbors
    
    # Coordinate check
    assert nodes[0]["x"] is not None
    assert nodes[0]["y"] is not None

def test_disconnected_graph_handling(setup_db):
    db = TestingSessionLocal()
    # Add a completely disconnected node
    l4 = Location(name="Disconnected", location_type="GATE", x_coordinate=10.0, y_coordinate=10.0)
    db.add(l4)
    db.commit()
    
    response = client.get("/api/navigation/graph")
    data = response.json()
    
    l4_id = next(n["id"] for n in data["nodes"] if n["name"] == "Disconnected")
    
    assert str(l4_id) in data["adjacency_list"]
    assert len(data["adjacency_list"][str(l4_id)]) == 0
    
    # Clean up
    db.delete(l4)
    db.commit()
    db.close()

def test_invalid_relationships(setup_db):
    db = TestingSessionLocal()
    # Create an edge with a non-existent destination
    # The DB will allow it if foreign keys PRAGMA is not strictly enforced in test, 
    # but the service should handle it gracefully if an edge references a missing node
    e_invalid = Edge(source_id=1, destination_id=999, distance=10.0, is_open=True)
    db.add(e_invalid)
    db.commit()
    
    response = client.get("/api/navigation/graph")
    data = response.json()
    
    # Should not crash, and shouldn't add 999 to neighbors since it's not in nodes_map
    # or the code we wrote verifies `if source in adjacency_list and dest in adjacency_list:`
    adj = data["adjacency_list"]
    assert "999" not in adj
    
    l1_id = next(n["id"] for n in data["nodes"] if n["name"] == "Main Gate")
    # Verify 999 is not in l1_id's neighbors
    l1_neighbors = [n["neighbor_id"] for n in adj[str(l1_id)]]
    assert 999 not in l1_neighbors
    
    db.delete(e_invalid)
    db.commit()
    db.close()

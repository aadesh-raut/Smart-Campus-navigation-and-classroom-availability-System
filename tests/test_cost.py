import pytest
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from models import Edge, Location
from services.cost import calculate_edge_cost, explain_edge_cost, DEFAULT_WEIGHTS
from services.navigation import build_graph

# Setup mock data for tests
def create_mock_edge(distance=5.0, crowd=0.0, delay=0.0, acc=0.0, is_open=True):
    return Edge(
        id=1,
        source_id=1,
        destination_id=2,
        distance=distance,
        crowd_factor=crowd,
        delay_factor=delay,
        accessibility_penalty=acc,
        is_open=is_open
    )

def test_distance_only_cost():
    e = create_mock_edge(distance=10.0)
    cost = calculate_edge_cost(e)
    assert cost == 10.0 * DEFAULT_WEIGHTS["wd"]

def test_distance_plus_crowd():
    e = create_mock_edge(distance=10.0, crowd=2.0)
    cost = calculate_edge_cost(e)
    expected = (10.0 * DEFAULT_WEIGHTS["wd"]) + (2.0 * DEFAULT_WEIGHTS["wc"])
    assert cost == expected

def test_distance_plus_delay():
    e = create_mock_edge(distance=10.0, delay=1.5)
    cost = calculate_edge_cost(e)
    expected = (10.0 * DEFAULT_WEIGHTS["wd"]) + (1.5 * DEFAULT_WEIGHTS["wt"])
    assert cost == expected

def test_accessibility_penalty():
    e = create_mock_edge(distance=10.0, acc=3.0)
    cost = calculate_edge_cost(e)
    expected = (10.0 * DEFAULT_WEIGHTS["wd"]) + (3.0 * DEFAULT_WEIGHTS["wa"])
    assert cost == expected

def test_closed_road():
    e = create_mock_edge(distance=10.0, is_open=False)
    cost = calculate_edge_cost(e)
    assert cost == float('inf')

def test_zero_crowd():
    e = create_mock_edge(distance=10.0, crowd=0.0)
    cost = calculate_edge_cost(e)
    assert cost == 10.0 * DEFAULT_WEIGHTS["wd"]

def test_zero_delay():
    e = create_mock_edge(distance=10.0, delay=0.0)
    cost = calculate_edge_cost(e)
    assert cost == 10.0 * DEFAULT_WEIGHTS["wd"]

def test_invalid_negative_distance():
    e = create_mock_edge(distance=-5.0)
    with pytest.raises(ValueError, match="Distance cannot be negative"):
        calculate_edge_cost(e)

def test_invalid_negative_delay():
    e = create_mock_edge(distance=10.0, delay=-1.0)
    with pytest.raises(ValueError, match="Delay cannot be negative"):
        calculate_edge_cost(e)

def test_deterministic_result():
    e = create_mock_edge(distance=5.0, crowd=1.0, delay=2.0, acc=0.5)
    cost1 = calculate_edge_cost(e)
    cost2 = calculate_edge_cost(e)
    assert cost1 == cost2

def test_different_weights():
    e = create_mock_edge(distance=5.0, crowd=1.0)
    cost_default = calculate_edge_cost(e)
    
    custom_weights = {"wd": 2.0, "wc": 3.0, "wt": 1.0, "wa": 1.0}
    cost_custom = calculate_edge_cost(e, weights=custom_weights)
    
    assert cost_default != cost_custom
    assert cost_custom == (5.0 * 2.0) + (1.0 * 3.0)

def test_explain_edge_cost():
    e = create_mock_edge(distance=5.0, crowd=1.0, delay=2.0, acc=0.5)
    explanation = explain_edge_cost(e)
    
    assert "total_cost" in explanation
    assert "components" in explanation
    assert explanation["components"]["distance_cost"] == 5.0 * DEFAULT_WEIGHTS["wd"]

class MockDB:
    def __init__(self, locations, edges):
        self.locations = locations
        self.edges = edges
    
    def query(self, model):
        class QueryHelper:
            def __init__(self, data):
                self.data = data
            def all(self):
                return self.data
        if model == Location:
            return QueryHelper(self.locations)
        if model == Edge:
            return QueryHelper(self.edges)

def test_graph_cost_integration_open_edge():
    l1 = Location(id=1, name="A", location_type="GATE", x_coordinate=0.0, y_coordinate=0.0)
    l2 = Location(id=2, name="B", location_type="GATE", x_coordinate=1.0, y_coordinate=1.0)
    e = Edge(source_id=1, destination_id=2, distance=5.0, is_open=True, crowd_factor=0.0, accessibility_penalty=0.0, delay_factor=0.0)
    
    db = MockDB([l1, l2], [e])
    graph = build_graph(db)
    
    adj = graph["adjacency_list"]
    assert len(adj[1]) == 1
    
    # Cost should be calculated and injected
    neighbor = adj[1][0]
    assert "cost" in neighbor
    assert neighbor["cost"] == 5.0 * DEFAULT_WEIGHTS["wd"]

def test_graph_cost_integration_closed_edge():
    l1 = Location(id=1, name="A", location_type="GATE", x_coordinate=0.0, y_coordinate=0.0)
    l2 = Location(id=2, name="B", location_type="GATE", x_coordinate=1.0, y_coordinate=1.0)
    e = Edge(source_id=1, destination_id=2, distance=5.0, is_open=False, crowd_factor=0.0, accessibility_penalty=0.0, delay_factor=0.0)
    
    db = MockDB([l1, l2], [e])
    graph = build_graph(db)
    
    adj = graph["adjacency_list"]
    # Edge excluded because is_open=False
    assert len(adj[1]) == 0

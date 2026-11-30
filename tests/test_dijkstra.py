import pytest
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from algorithms.dijkstra import find_shortest_path

def test_simple_path():
    graph_data = {
        "nodes": [
            {"id": 1, "name": "A"},
            {"id": 2, "name": "B"}
        ],
        "adjacency_list": {
            1: [{"neighbor_id": 2, "cost": 5.0}],
            2: [{"neighbor_id": 1, "cost": 5.0}]
        }
    }
    result = find_shortest_path(graph_data, 1, 2)
    assert result["reachable"] == True
    assert result["total_cost"] == 5.0
    assert result["path_ids"] == [1, 2]

def test_multiple_paths_minimum_cost_selection():
    graph_data = {
        "nodes": [
            {"id": 1, "name": "Source"},
            {"id": 2, "name": "A"},
            {"id": 3, "name": "B"},
            {"id": 4, "name": "Destination"}
        ],
        "adjacency_list": {
            # Path through A: cost 5 + 5 = 10
            1: [{"neighbor_id": 2, "cost": 5.0}, {"neighbor_id": 3, "cost": 8.0}],
            2: [{"neighbor_id": 4, "cost": 5.0}],
            # Path through B: cost 8 + 1 = 9
            3: [{"neighbor_id": 4, "cost": 1.0}],
            4: []
        }
    }
    result = find_shortest_path(graph_data, 1, 4)
    assert result["reachable"] == True
    assert result["total_cost"] == 9.0
    assert result["path_ids"] == [1, 3, 4]

def test_closed_edge_exclusion():
    # If the graph has a closed edge, it's either omitted from adjacency_list 
    # or given an infinite cost. Dijkstra should handle infinite costs.
    graph_data = {
        "nodes": [
            {"id": 1, "name": "Source"},
            {"id": 2, "name": "A"},
            {"id": 3, "name": "Destination"}
        ],
        "adjacency_list": {
            1: [{"neighbor_id": 2, "cost": float('inf')}, {"neighbor_id": 3, "cost": 10.0}],
            2: [{"neighbor_id": 3, "cost": 1.0}],
            3: []
        }
    }
    result = find_shortest_path(graph_data, 1, 3)
    assert result["reachable"] == True
    assert result["total_cost"] == 10.0
    assert result["path_ids"] == [1, 3]

def test_disconnected_destination():
    graph_data = {
        "nodes": [
            {"id": 1, "name": "Source"},
            {"id": 2, "name": "Destination"}
        ],
        "adjacency_list": {
            1: [],
            2: []
        }
    }
    result = find_shortest_path(graph_data, 1, 2)
    assert result["reachable"] == False
    assert result["total_cost"] is None
    assert result["path"] == []

def test_source_equals_destination():
    graph_data = {
        "nodes": [
            {"id": 1, "name": "Source"}
        ],
        "adjacency_list": {
            1: []
        }
    }
    result = find_shortest_path(graph_data, 1, 1)
    assert result["reachable"] == True
    assert result["total_cost"] == 0.0
    assert result["path_ids"] == [1]

def test_invalid_source():
    graph_data = {
        "nodes": [{"id": 1, "name": "A"}],
        "adjacency_list": {}
    }
    with pytest.raises(ValueError, match="Source node 99 does not exist."):
        find_shortest_path(graph_data, 99, 1)

def test_invalid_destination():
    graph_data = {
        "nodes": [{"id": 1, "name": "A"}],
        "adjacency_list": {}
    }
    with pytest.raises(ValueError, match="Destination node 99 does not exist."):
        find_shortest_path(graph_data, 1, 99)

def test_non_negative_cost_validation():
    graph_data = {
        "nodes": [
            {"id": 1, "name": "A"},
            {"id": 2, "name": "B"}
        ],
        "adjacency_list": {
            1: [{"neighbor_id": 2, "cost": -1.0}]
        }
    }
    with pytest.raises(ValueError, match="Dijkstra requires non-negative edge costs."):
        find_shortest_path(graph_data, 1, 2)

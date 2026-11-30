import heapq

def find_shortest_path(graph_data: dict, source_id: int, destination_id: int):
    """
    Implements Dijkstra's Algorithm for finding the minimum-cost path.
    graph_data must contain "nodes" and "adjacency_list".
    The adjacency_list uses "cost" as the weight.
    """
    nodes = {node["id"]: node for node in graph_data.get("nodes", [])}
    adj_list = graph_data.get("adjacency_list", {})
    
    # 1. source does not exist
    if source_id not in nodes:
        raise ValueError(f"Source node {source_id} does not exist.")
    
    # 2. destination does not exist
    if destination_id not in nodes:
        raise ValueError(f"Destination node {destination_id} does not exist.")
    
    # 3. source == destination
    if source_id == destination_id:
        return {
            "source": nodes[source_id]["name"],
            "destination": nodes[destination_id]["name"],
            "path": [nodes[source_id]["name"]],
            "path_ids": [source_id],
            "total_cost": 0.0,
            "reachable": True
        }
    
    # distance[node] = cost
    distances = {node_id: float('inf') for node_id in nodes}
    distances[source_id] = 0.0
    
    # previous[node] = (prev_node_id, edge_cost, edge_distance)
    previous = {node_id: None for node_id in nodes}
    
    # Priority queue: (cost, node_id)
    pq = [(0.0, source_id)]
    visited = set()
    
    while pq:
        current_distance, current_node = heapq.heappop(pq)
        
        if current_node in visited:
            continue
            
        visited.add(current_node)
        
        # Stop early if we reached destination
        if current_node == destination_id:
            break
            
        # Inspect neighbors
        for neighbor_data in adj_list.get(current_node, []):
            neighbor_id = neighbor_data["neighbor_id"]
            edge_cost = neighbor_data["cost"]
            
            # 10. invalid negative edge cost validation
            if edge_cost < 0:
                raise ValueError("Dijkstra requires non-negative edge costs.")
            
            # Closed edges are excluded by the graph generator, 
            # but if infinity sneaked in, skip it
            if edge_cost == float('inf'):
                continue
                
            candidate_distance = current_distance + edge_cost
            
            if candidate_distance < distances[neighbor_id]:
                distances[neighbor_id] = candidate_distance
                previous[neighbor_id] = {
                    "node": current_node,
                    "cost": edge_cost,
                    "distance": neighbor_data.get("distance", 0.0),
                    "crowd_factor": neighbor_data.get("crowd_factor", 0.0),
                    "delay_factor": neighbor_data.get("delay_factor", 0.0),
                    "accessibility_penalty": neighbor_data.get("accessibility_penalty", 0.0)
                }
                heapq.heappush(pq, (candidate_distance, neighbor_id))
    
    # Reconstruct path
    if distances[destination_id] == float('inf'):
        # 4. no route exists / 6. disconnected graph
        return {
            "source": nodes[source_id]["name"],
            "destination": nodes[destination_id]["name"],
            "path": [],
            "path_ids": [],
            "total_cost": None,
            "reachable": False
        }
        
    path_nodes = []
    path_ids = []
    current = destination_id
    
    route_details = []
    
    while current is not None:
        path_nodes.insert(0, nodes[current]["name"])
        path_ids.insert(0, current)
        
        prev_data = previous[current]
        if prev_data:
            route_details.insert(0, {
                "from": nodes[prev_data["node"]]["name"],
                "to": nodes[current]["name"],
                "cost": prev_data["cost"],
                "distance": prev_data["distance"],
                "factors": {
                    "crowd": prev_data["crowd_factor"],
                    "delay": prev_data["delay_factor"],
                    "accessibility": prev_data["accessibility_penalty"]
                }
            })
            current = prev_data["node"]
        else:
            current = None
            
    return {
        "source": nodes[source_id]["name"],
        "destination": nodes[destination_id]["name"],
        "path": path_nodes,
        "path_ids": path_ids,
        "route_details": route_details,
        "total_cost": distances[destination_id],
        "reachable": True
    }

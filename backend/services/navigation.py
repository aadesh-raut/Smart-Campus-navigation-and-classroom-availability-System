from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from models import Location, Edge

def get_locations(db: Session):
    return db.query(Location).all()

def get_edges(db: Session):
    return db.query(Edge).all()

def build_graph(db: Session, weight_mode: str = "dynamic"):
    """
    Builds the campus graph foundation.
    V = Locations
    E = Edges (Paths)
    weight_mode: "dynamic" (includes crowd/delay/accessibility) or "distance" (pure physical distance)
    """
    locations = get_locations(db)
    edges = get_edges(db)

    nodes_map = {}
    for loc in locations:
        nodes_map[loc.id] = {
            "id": loc.id,
            "name": loc.name,
            "type": loc.location_type,
            "x": loc.x_coordinate,
            "y": loc.y_coordinate
        }

    adjacency_list = {loc.id: [] for loc in locations}

    for edge in edges:
        if not edge.is_open:
            continue
        
        source = edge.source_id
        dest = edge.destination_id
        
        if source in adjacency_list and dest in adjacency_list:
            if weight_mode == "distance":
                edge_cost = edge.distance
            else:
                from services.cost import calculate_edge_cost
                edge_cost = calculate_edge_cost(edge)
            
            edge_data = {
                "cost": edge_cost,
                "distance": edge.distance,
                "crowd_factor": edge.crowd_factor,
                "accessibility_penalty": edge.accessibility_penalty,
                "delay_factor": edge.delay_factor
            }
            
            # Bidirectional
            adjacency_list[source].append({
                "neighbor_id": dest,
                **edge_data
            })
            adjacency_list[dest].append({
                "neighbor_id": source,
                **edge_data
            })

    return {
        "nodes": list(nodes_map.values()),
        "adjacency_list": adjacency_list
    }

def decode_room_info(room_str: Optional[str]):
    if not room_str:
        return None
    cleaned = str(room_str).strip().upper().replace("ROOM", "").replace("NO", "").replace(".", "").strip()
    if len(cleaned) == 4 and cleaned.isdigit():
        b_num = int(cleaned[0])
        floor = int(cleaned[1])
        class_num = cleaned[2:]
        b_names = {
            1: "Building 1 — DESG Building",
            2: "Building 2 — CSE (AIDS)",
            3: "Building 3 — CSE (AI)",
            4: "Building 4 — CSE (AI&ML)"
        }
        return {
            "room": cleaned,
            "building_number": b_num,
            "building_name": b_names.get(b_num, f"Building {b_num}"),
            "floor": floor,
            "floor_label": f"Floor {floor}",
            "class_number": class_num,
            "class_label": f"Class {class_num}"
        }
    return None

def generate_turn_by_turn(path_nodes, source_room_info=None, dest_room_info=None):
    steps = []
    
    # 1. Starting departure step
    if source_room_info:
        steps.append(
            f"Start at Room {source_room_info['room']} ({source_room_info['floor_label']}, {source_room_info['class_label']}) inside {source_room_info['building_name']}."
        )
        if not dest_room_info or dest_room_info['building_number'] != source_room_info['building_number']:
            steps.append(f"Exit the room and take the stairs/elevator down to Ground Floor.")
            steps.append(f"Exit {source_room_info['building_name']} via the main lobby towards the campus walkway.")
    else:
        steps.append(f"Start from {path_nodes[0] if path_nodes else 'Starting Point'}.")

    # Same building intra-building navigation case
    if source_room_info and dest_room_info and source_room_info['building_number'] == dest_room_info['building_number']:
        if source_room_info['room'] == dest_room_info['room']:
            return [f"You are already at Room {dest_room_info['room']} ({dest_room_info['floor_label']}, {dest_room_info['class_label']})."]
        if source_room_info['floor'] == dest_room_info['floor']:
            steps.append(f"Walk along the {source_room_info['floor_label']} corridor directly to Room {dest_room_info['room']} ({dest_room_info['class_label']}).")
        else:
            steps.append(f"Proceed to the central staircase/elevator and navigate from {source_room_info['floor_label']} to {dest_room_info['floor_label']}.")
            steps.append(f"Walk down the corridor to arrive at Room {dest_room_info['room']} ({dest_room_info['class_label']}).")
        return steps

    # 2. Outdoor Campus Walkway Steps
    for i in range(1, len(path_nodes) - 1):
        name = path_nodes[i]
        if "Crossroads" in name or "Fork" in name or "Junction" in name:
            steps.append(f"Follow the walkway through {name}.")
        elif "Lawn" in name or "Garden" in name:
            steps.append(f"Follow the walkway alongside {name}.")
        elif "Plaza" in name or "Courtyard" in name or "Forecourt" in name or "Avenue" in name:
            steps.append(f"Proceed across {name}.")
        elif "Building" in name or "CSE" in name or "DESG" in name:
            steps.append(f"Pass by {name} along the pedestrian path.")
        else:
            steps.append(f"Continue along the pedestrian path toward {name}.")

    # 3. Destination Arrival Step
    dest_name = path_nodes[-1] if path_nodes else "Destination"
    if dest_room_info:
        steps.append(f"Arrive at {dest_room_info['building_name']} and enter through the ground floor entrance.")
        steps.append(f"Take the stairs or elevator up to {dest_room_info['floor_label']}.")
        steps.append(f"Proceed along the corridor to Room {dest_room_info['room']} ({dest_room_info['class_label']}).")
    else:
        steps.append(f"Arrive and enter {dest_name}.")

    return steps

def get_best_route(db: Session, source_id: int, destination_id: int, source_room: Optional[str] = None, destination_room: Optional[str] = None):
    """
    1. Obtain usable weighted graph for dynamic optimal route
    2. Obtain distance graph for baseline normal route
    3. Call Dijkstra
    4. Calculate walking distance, realistic walking time, predictive congestion, and room-aware turn-by-turn directions
    """
    from algorithms.dijkstra import find_shortest_path

    source_room_info = decode_room_info(source_room)
    dest_room_info = decode_room_info(destination_room)

    # Dynamic route (avoids high crowds/closed edges)
    dynamic_graph = build_graph(db, weight_mode="dynamic")
    rec_result = find_shortest_path(dynamic_graph, source_id, destination_id)

    if not rec_result.get("reachable"):
        return rec_result

    # Pure distance route
    dist_graph = build_graph(db, weight_mode="distance")
    norm_result = find_shortest_path(dist_graph, source_id, destination_id)

    # Compute distances
    rec_details = rec_result.get("route_details", [])
    total_distance_m = round(sum(d.get("distance", 0.0) for d in rec_details))
    if total_distance_m == 0 and len(rec_result.get("path", [])) > 1:
        total_distance_m = len(rec_result.get("path", [])) * 60

    # Walking speed ~80 meters per minute (1.33 m/s)
    base_walking_time = max(1, round(total_distance_m / 80))

    # Evaluate crowd impact for predicted busy route
    avg_crowd = 1.0
    if rec_details:
        crowd_factors = [d.get("factors", {}).get("crowd", 1.0) for d in rec_details]
        avg_crowd = sum(crowd_factors) / len(crowd_factors)
    
    is_crowded = avg_crowd > 1.2
    busy_walking_time = round(base_walking_time * 1.5 + 1) if is_crowded else base_walking_time + 2

    directions = generate_turn_by_turn(rec_result.get("path", []), source_room_info, dest_room_info)

    # Predictive route comparison
    predictive_routes = {
        "recommended": {
            "title": "RECOMMENDED ROUTE",
            "subtitle": "Optimized path with smooth pedestrian flow",
            "walking_time_mins": base_walking_time,
            "distance_m": total_distance_m,
            "congestion": "Low to Moderate",
            "path": rec_result.get("path", []),
            "path_ids": rec_result.get("path_ids", [])
        },
        "normal": {
            "title": "NORMAL ROUTE",
            "subtitle": "Shortest baseline physical distance",
            "walking_time_mins": base_walking_time,
            "distance_m": round(sum(d.get("distance", 0.0) for d in norm_result.get("route_details", []))),
            "congestion": "Standard",
            "path": norm_result.get("path", []),
            "path_ids": norm_result.get("path_ids", [])
        },
        "predicted_busy": {
            "title": "PREDICTED BUSY ROUTE",
            "subtitle": "Estimated during peak campus hours (10 AM - 12 PM)",
            "walking_time_mins": busy_walking_time,
            "distance_m": total_distance_m,
            "congestion": "High Foot Traffic",
            "delay_mins": busy_walking_time - base_walking_time,
            "path": norm_result.get("path", []),
            "path_ids": norm_result.get("path_ids", [])
        }
    }

    # Predictive insights for dashboard
    crowd_prediction = {
        "peak_hours": "10:00 AM – 12:00 PM & 01:00 PM – 02:00 PM",
        "busy_areas": ["Central Lawn Promenade", "Sharad Arena North Walkway", "Building 3 Courtyard"],
        "busy_buildings": [
            {"building": "CSE (AI) — Building 3", "occupancy": "86%", "status": "Busy"},
            {"building": "DESH — Building 1", "occupancy": "72%", "status": "Moderate"},
            {"building": "CSE-AIML — Building 4", "occupancy": "65%", "status": "Available"}
        ],
        "parking_summary": "Parking Area A: 142/200 spaces available (71% free)"
    }

    # Add enriched fields directly to the result dict for backward compatibility
    rec_result["distance_m"] = total_distance_m
    rec_result["walking_time_mins"] = base_walking_time
    rec_result["directions"] = directions
    rec_result["predictive_routes"] = predictive_routes
    rec_result["crowd_prediction"] = crowd_prediction
    rec_result["target_room"] = destination_room
    rec_result["target_floor"] = dest_room_info["floor"] if dest_room_info else None
    rec_result["target_class"] = dest_room_info["class_label"] if dest_room_info else None
    rec_result["target_building"] = dest_room_info["building_name"] if dest_room_info else None
    rec_result["source_room"] = source_room
    rec_result["source_floor"] = source_room_info["floor"] if source_room_info else None
    rec_result["source_class"] = source_room_info["class_label"] if source_room_info else None
    rec_result["source_building"] = source_room_info["building_name"] if source_room_info else None

    return rec_result

def search_campus(db: Session, query: str):
    if not query or not query.strip():
        return {"locations": [], "rooms": [], "faculties": []}
    
    q = query.strip().lower()
    
    # 1. Search Locations (exclude internal road junctions)
    locations = get_locations(db)
    matched_locs = []
    for loc in locations:
        if loc.location_type == "OTHER":
            continue
        if (
            q in loc.name.lower() or 
            (loc.location_type and q in loc.location_type.lower()) or 
            (loc.description and q in loc.description.lower()) or
            (q == "desg" and "desg" in loc.name.lower()) or
            (q == "desh" and "desg" in loc.name.lower()) or
            (q == "aiml" and "aiml" in loc.name.lower()) or
            (q == "arena" and "arena" in loc.name.lower()) or
            (q == "parking" and loc.location_type == "PARKING") or
            (q == "garden" and loc.location_type == "GARDEN") or
            (q == "ground" and loc.location_type == "PLAYGROUND")
        ):
            matched_locs.append({
                "id": loc.id,
                "name": loc.name,
                "type": loc.location_type,
                "building_number": loc.building_number,
                "x": loc.x_coordinate,
                "y": loc.y_coordinate,
                "capacity": loc.capacity,
                "status": loc.status or "AVAILABLE",
                "available_spaces": loc.available_spaces,
                "total_spaces": loc.total_spaces,
                "description": loc.description
            })
            
    # 2. Search Classrooms
    from models import Classroom
    classrooms = db.query(Classroom).all()
    matched_rooms = []
    for r in classrooms:
        if q in r.name.lower():
            bldg_name = (
                "Building 1 — DESG Building" if r.building_number == 1
                else "Building 2 — CSE (AIDS)" if r.building_number == 2
                else "Building 3 — CSE (AI)" if r.building_number == 3
                else "Building 4 — CSE (AI&ML)"
            )
            matched_rooms.append({
                "room": r.name,
                "building_number": r.building_number,
                "building": bldg_name,
                "floor": r.floor,
                "class_number": r.name[-2:] if len(r.name) >= 2 else r.name,
                "capacity": r.capacity,
                "location_id": r.location_id
            })

    # 3. Search Faculty
    from services.faculty import search_faculty
    faculty_results = search_faculty(db, q)
    
    return {
        "locations": matched_locs[:8],
        "rooms": matched_rooms[:8],
        "faculties": faculty_results[:8]
    }



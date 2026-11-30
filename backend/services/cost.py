from models import Edge

# Configurable weights for the cost function
DEFAULT_WEIGHTS = {
    "wd": 1.0,  # Weight for distance
    "wc": 1.5,  # Weight for crowd factor
    "wt": 2.0,  # Weight for delay
    "wa": 1.0   # Weight for accessibility penalty
}

def validate_edge_data(distance: float, delay: float):
    if distance < 0:
        raise ValueError("Distance cannot be negative")
    if delay < 0:
        raise ValueError("Delay cannot be negative")

def calculate_edge_cost(edge: Edge, weights: dict = None) -> float:
    """
    Calculate the routing cost for a given edge.
    C(e) = wd * D(e) + wc * Crowd(e) + wt * Delay(e) + wa * AccessibilityPenalty(e)
    """
    if not edge.is_open:
        return float('inf')
        
    weights = weights or DEFAULT_WEIGHTS
    
    validate_edge_data(edge.distance, edge.delay_factor)
    
    cost = (
        weights["wd"] * edge.distance +
        weights["wc"] * edge.crowd_factor +
        weights["wt"] * edge.delay_factor +
        weights["wa"] * edge.accessibility_penalty
    )
    
    return cost

def explain_edge_cost(edge: Edge, weights: dict = None) -> dict:
    """
    Returns a breakdown of why an edge has a certain cost.
    """
    if not edge.is_open:
        return {
            "total_cost": float('inf'),
            "reason": "Road is closed"
        }
        
    weights = weights or DEFAULT_WEIGHTS
    validate_edge_data(edge.distance, edge.delay_factor)
    
    dist_cost = weights["wd"] * edge.distance
    crowd_cost = weights["wc"] * edge.crowd_factor
    delay_cost = weights["wt"] * edge.delay_factor
    acc_cost = weights["wa"] * edge.accessibility_penalty
    
    total_cost = dist_cost + crowd_cost + delay_cost + acc_cost
    
    return {
        "total_cost": total_cost,
        "components": {
            "distance_cost": dist_cost,
            "crowd_cost": crowd_cost,
            "delay_cost": delay_cost,
            "accessibility_cost": acc_cost
        },
        "raw_values": {
            "distance": edge.distance,
            "crowd": edge.crowd_factor,
            "delay": edge.delay_factor,
            "accessibility": edge.accessibility_penalty
        },
        "weights_used": weights
    }

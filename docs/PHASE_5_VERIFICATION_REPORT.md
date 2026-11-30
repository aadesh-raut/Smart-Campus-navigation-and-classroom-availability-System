# Phase 5 Verification Report

## Objective
Implement the Weight & Cost Engine that reduces the multivariate factors of an edge (distance, crowd, delay, accessibility) into a singular scalar routing cost usable by Dijkstra's shortest-path algorithm.

## Execution Summary

### 1. Cost Model & Service Implementation
- **File:** `backend/services/cost.py`
- **Cost Function:** `C(e) = wd * D(e) + wc * Crowd(e) + wt * Delay(e) + wa * AccessibilityPenalty(e)`
- **Configurable Weights:** Handled via a `DEFAULT_WEIGHTS` dictionary (`wd`, `wc`, `wt`, `wa`) that scales each deterministic factor. Can be easily parameterized per-request in the future if a user prefers shorter distances vs avoiding crowds.
- **Service Responsibility:** Validates distances and delays to ensure they are strictly non-negative. Returns `float('inf')` for closed roads, though they are inherently omitted by the graph builder logic anyway.

### 2. Integration with Graph Builder
- **File:** `backend/services/navigation.py`
- Added an import to `calculate_edge_cost` within the existing `build_graph()` method. 
- Avoided N+1 query traps. The graph builder queries all edges efficiently, loops through them locally, computes their exact scalar cost on the fly via `calculate_edge_cost`, and appends the final `cost` to the neighbor object inside the `adjacency_list`.

### 3. API Changes
- **File:** `backend/main.py`
- **New Endpoint:** `GET /api/navigation/edges/{edge_id}/cost`
- Allows any client to query the *explanation* behind a specific edge's routing cost, receiving a structured JSON detailing the total cost, component breakdowns (distance cost, crowd cost, etc.), raw values, and applied scalar weights.

### 4. Tests and Actual Results
- **Automated Pytest Suite (`tests/test_cost.py`):** 14/14 Tests Passed.
  - [PASS] `test_distance_only_cost`: Verified distance factors in isolation.
  - [PASS] `test_distance_plus_crowd`: Verified multidimensional sums.
  - [PASS] `test_distance_plus_delay`: Verified time-based combinations.
  - [PASS] `test_accessibility_penalty`: Verified static structural penalties.
  - [PASS] `test_closed_road`: Verified closed edges naturally map to infinity within the local cost engine.
  - [PASS] `test_zero_crowd` / `test_zero_delay`: Verified missing/zero factors degrade gracefully.
  - [PASS] `test_invalid_negative_distance`: Tested input validation (raises `ValueError`).
  - [PASS] `test_invalid_negative_delay`: Tested input validation (raises `ValueError`).
  - [PASS] `test_deterministic_result`: Demonstrated formula consistency.
  - [PASS] `test_different_weights`: Verified the mathematical formula correctly reacts to scaled parameter shifts.
  - [PASS] `test_explain_edge_cost`: Verified the detailed explanation dictionary structure.
  - [PASS] `test_graph_cost_integration_open_edge`: Proved that the graph builder successfully extracts and appends the `cost` scalar.
  - [PASS] `test_graph_cost_integration_closed_edge`: Proved that the graph builder strictly ignores closed paths.

### 5. Demo Data Modifications
- **File:** `backend/seed.py`
- Maintained the Phase 4 base graph layout but deterministically updated the edges to have non-zero crowd, delay, and accessibility variables so testing the formula yields distinct paths (e.g. `crowd_factor=2.0`, `delay_factor=1.0`).

### 6. Errors Found & Fixed
- No significant errors were encountered during Phase 5. The strict inspection of models prior to implementation proved that the pre-existing variables were sufficient, and tests passed flawlessly on the first iteration.

### 7. Remaining Limitations
- While the weight scaling exists, the user API to toggle personalized weights (e.g., a "Prefer Accessible Routes" switch) isn't implemented on the frontend.
- Dijkstra's pathfinding algorithm is not yet traversing this weighted adjacency list.

**Phase 5 (Weight & Cost Engine) is successfully implemented, integrated, and fully verified.**

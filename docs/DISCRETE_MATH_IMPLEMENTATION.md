# Discrete Mathematics Implementation

The Smart Campus Navigation System is heavily rooted in Discrete Mathematics, primarily graph theory, Boolean logic, and set theory. This document maps the theoretical mathematical constructs directly to the actual code implementation.

## 1. The Campus Graph `G = (V, E)`

The core of our navigation system is a weighted, undirected graph (represented programmatically as a bidirectional directed graph).

### 1.1 Vertices (V) -> `Location` Model
In graph theory, `V` is a set of vertices (or nodes). In our database, `V` is stored in the `locations` table, represented by the `Location` SQLAlchemy model.
- **Math:** `v ∈ V`
- **Code:** `models.Location(id, name, location_type, x_coordinate, y_coordinate)`
- **Implementation:** We load the vertices via the `/api/navigation/locations` endpoint, mapping each `Location` record to a graph node for visualization and routing.

### 1.2 Edges (E) -> `Edge` Model
In graph theory, `E` is a set of edges connecting the vertices. In our database, `E` is stored in the `edges` table, represented by the `Edge` SQLAlchemy model.
- **Math:** `e = (u, v) ∈ E` where `u, v ∈ V`
- **Code:** `models.Edge(source_id, destination_id, distance, is_open, crowd_factor, accessibility_penalty, delay_factor)`
- **Bidirectional Relation:** While the database stores a directed relationship `(source_id -> destination_id)`, campus paths are naturally bidirectional. The Graph Foundation service (`backend/services/navigation.py`) interprets every edge as bidirectional to create the in-memory Adjacency List:
  - `A -> B` and `B -> A` are derived from a single `Edge` record.

## 2. Functions and Cost Weighting `w : E -> R+`

Every edge in our graph has a weight, defined by a cost function that evaluates the navigability of that path.

- **Math Function:** `C(e) = wd * D(e) + wc * Crowd(e) + wt * Delay(e) + wa * AccessibilityPenalty(e)`
- **Variables:**
  - `D(e)`: Distance
  - `Crowd(e)`: Crowd factor
  - `Delay(e)`: Time delay factor
  - `AccessibilityPenalty(e)`: Penalty for paths lacking accessibility
  - `wd, wc, wt, wa`: Configurable scalar weights reflecting user priorities.
- **Code:** `calculate_edge_cost(edge, weights)` in `backend/services/cost.py`.
- **Implementation:** The `build_graph()` function fetches all edges and passes them to the Cost Service. The Cost Service applies the linear combination above to reduce multiple edge parameters into a single scalar weight (routing cost) suitable for Dijkstra's algorithm.

## 3. Shortest Path Algorithm (Dijkstra)

Dijkstra's Algorithm is the core mathematical pathfinding algorithm utilized in this system to find the minimum-cost path across the weighted graph.

- **Algorithm Mechanics:** Operates on the weighted adjacency list $G = (V,E)$ where all edge weights $w(e)$ are strictly non-negative.
- **Priority Queue:** Uses a min-heap to repeatedly extract the unvisited node with the lowest accumulated cost.
- **Edge Relaxation:** $dist[v] = \min(dist[v], dist[u] + w(u, v))$.
- **Implementation:** Defined in `backend/algorithms/dijkstra.py`. The algorithm extracts nodes, ignores paths initialized as closed, and reconstructs the total minimum-cost path dynamically based on the integrated `Cost Engine`.

## 4. Boolean Logic for Path Availability

Real-world campus navigation requires dynamic path closures. This is handled using Boolean logic on the edges.

- **Math / Boolean Variable:** `Road(e) ∈ {0, 1}` (where 1 is Open, 0 is Closed)
- **Code:** `edge.is_open` (Boolean field in SQLite)
- **Set Filtering:** The subgraph used for routing is defined as `E' = { e ∈ E | Road(e) = 1 }`
- **Implementation:** In `backend/services/navigation.py`, the code applies this logic:
  ```python
  if not edge.is_open:
      continue
  ```
  This ensures closed roads are strictly excluded from the adjacency list exposed to the shortest-path algorithm.

## Summary

The Phase 4 Campus Graph Foundation successfully takes the abstract Discrete Mathematical concepts of Sets, Graphs, Functions, and Boolean Logic, and maps them strictly into SQLAlchemy Database Models and Python Service logic.

## 6. End-to-End Navigation Pipeline

The entire navigation engine is fully database and API driven, ensuring that the frontend never requires hard-coded locations. 

The complete navigation pipeline flows mathematically as follows:

1. **Database** (Stores `Location` nodes and `Edge` connections)
2. **Graph Construction $G = (V, E)$** (Loads bidirectional adjacency list)
3. **Weight Application** (Translates distance, crowd, and delay into a scalar cost)
4. **Cost Function Logic** (Assigns $w(e)$ or strictly filters closed roads)
5. **Dijkstra Algorithm** (Finds minimum-cost path dynamically)
6. **Navigation API** (Exposes secure REST endpoints `/api/navigation/...`)
7. **React Frontend** (Provides an interactive interface for users)
8. **Map Visualization** (Translates geometric properties to a visual canvas)

### Map Visualization (Phase 8)

The visualization layer explicitly links the geometric data stored within the graph to a scalable vector graphic (SVG). The pipeline works as follows:

1. **Dijkstra Path:** Algorithm returns a sequence of node IDs.
2. **Node IDs:** Frontend maps these IDs back to the actual Location nodes.
3. **Coordinates:** `x_coordinate` and `y_coordinate` stored as geometric $(x,y)$ values.
4. **Map Visualization:** The values are scaled dynamically into an SVG `viewBox`. Open edges form the base graph layout. The ordered Dijkstra coordinates are traced with a distinct polyline, highlighting the calculated minimum-cost path dynamically on the screen.

### Faculty Location and Availability (Phase 9)

Phase 9 introduces dynamic entity mappings overlaid onto the static campus graph $G=(V, E)$.

1. **Faculty Location Function:** 
   We define a function mapping the set of all faculty members $F$ at a given time $T$ to the set of vertices $V$ (Locations).
   $$\text{Location}: F \times T \to V$$
   *Implementation:* The `FacultyStatus` model contains a foreign key to `locations.id`.

2. **Faculty Status Function:**
   We define a discrete state function mapping faculty members $F$ at a given time $T$ to a finite set of statuses.
   $$\text{Status}: F \times T \to \{\text{Free}, \text{Busy}, \text{InClass}\}$$
   *Implementation:* The `FacultyStatusEnum` restricts database records strictly to `FREE`, `BUSY`, and `IN_CLASS`.

3. **Faculty-Department Relation:**
   Let $D$ be the set of departments. There exists a relation $R_{FD} \subseteq F \times D$.
   *Implementation:* The `Faculty` model contains `department_id` establishing this relation.

4. **Faculty-Classroom Relation (Future):**
   Where supported, a relation $R_{FR} \subseteq F \times C$ maps faculty to specific classroom domains.

### Classroom Availability (Phase 10)

Phase 10 evaluates spatial capacity over the temporal domain. We define the availability function evaluating the state of the Classroom set $C$ relative to a discrete Time-slot set $T$.

1. **Availability Function:**
   $$\text{Availability}: C \times T \to \{\text{Free}, \text{Occupied}\}$$
   
   *Implementation Pipeline:*
   - **Database:** `TimetableSlot` stores relations between $C$ (Classrooms) and intervals within $T$ (defined by `day_of_week`, `start_time`, `end_time`).
   - **Availability Service:** The API (`GET /api/classrooms/availability`) accepts an exact discrete query point $t \in T$. The service mathematically evaluates intervals: if $t \in [\text{start\_time}, \text{end\_time})$ for any slot associated with $c \in C$, then $\text{Availability}(c, t) = \text{Occupied}$. Otherwise, it maps to $\text{Free}$.
   - **Frontend:** React translates this discrete mapping into a list view, directly visualizing the output matrix of the function for the requested temporal bounds.

### Auditorium Management (Phase 11)

Phase 11 structures the deterministic scheduling bounds of the main campus auditorium.

1. **Scheduling Function:**
   Let $A$ represent the single Auditorium entity.
   Let $T$ represent the continuous operational temporal domain partitioned into valid booking intervals, where bounded $T_{op} = [08:00, 18:00]$.
   $$\text{Status}: A \times T \to \{\text{Free}, \text{Booked}, \text{Unavailable}, \text{Holiday}\}$$
   
   *Implementation Pipeline:*
   - **Database:** `AuditoriumSlot` records explicit boundary constraints $[t_{start}, t_{end}) \subset T_{op}$ mapped to a discrete status.
   - **Validation Logic:** The system algebraically verifies booking validity by enforcing strict interval non-overlap. Given an existing interval $[e_{start}, e_{end})$ and a proposed interval $[p_{start}, p_{end})$, the system asserts:
     $p_{start} \ge e_{end} \lor p_{end} \le e_{start}$
     If this assertion evaluates to False, the intervals intersect and the booking is mathematically rejected.

## Phase 12: Unified Smart Campus Integration

Phase 12 unifies these distinct mathematical modules into a single coherent system. The integrated application flow is functionally composed as follows:

**1. Authentication $\to$ Role $\to$ Module**
Authentication acts as the primary access matrix $M_{auth}(u, p) \to \text{Role}$. The Role dynamically bounds the accessible domain (Student, Faculty, Manager).

**2. Database $\to$ Mathematical / Business Logic $\to$ Result**
All modules share the same unified database state $S$. 
- **Navigation:** Extracts the Graph $G(V, E)$ from $S$, applies the Cost Function $C(e)$, computes Dijkstra, and yields a path matrix.
- **Faculty:** Evaluates Faculty Location Function $L(f)$ from $S$. Students query $S$ to retrieve $L(f)$, and can feed the resulting spatial node $v_{target}$ directly into the Navigation module.
- **Classroom:** Evaluates Availability Function $A(c, t)$ using Timetable subsets in $S$. Evaluated free rooms return spatial nodes $v_{room}$ which seamlessly pipe into Navigation.

This compositional architecture guarantees mathematical purity. A change in the deterministic seed graph cascades natively across all routing, faculty tracking, and classroom navigation sub-systems simultaneously.

*Note: The current node and edge data serves as deterministic development seed data. This architecture ensures that when the real, verified VIT Bibwewadi data is imported in a future phase, the entire mathematical engine will immediately support it without any frontend code changes.*

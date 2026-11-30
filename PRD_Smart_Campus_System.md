# PRD — Smart Campus Navigation & Classroom Availability System

## 1. Overview
A web application for a Discrete Mathematics course project that unifies two capabilities under one system: campus route navigation and room/auditorium availability tracking. The system exists to demonstrate applied DM concepts (graph theory, weighted graphs, Dijkstra, sets, relations, functions, matrices, Boolean logic) through working software, not just documentation.

## 2. Problem Statement
- Students have no way to find the best route across campus that accounts for real conditions (crowding, closures, accessibility) — only static distance.
- Faculty availability and classroom status are not visible to students in real time.
- Auditorium booking is informal/manual, with no shared visibility into what's booked, free, or unavailable.

## 3. Objectives
1. Compute and display the lowest-cost route between two campus points using Dijkstra's algorithm on a weighted graph.
2. Let faculty update their location/status so it's visible to students.
3. Show classroom availability tied to timetable data.
4. Let an Auditorium Manager maintain and publish a booking schedule.
5. Make each DM concept traceable to a specific piece of system logic (not decorative).

## 4. Users
| Role | Core needs |
|---|---|
| Student | Find best route; check classroom/auditorium availability |
| Faculty | Log in; update current location/status |
| Auditorium Manager | Log in; maintain booking schedule (8 AM–6 PM window) |

## 5. Functional Requirements

### 5.1 Navigation
- Represent campus as graph `G = (V, E)`; V = locations, E = paths.
- Each edge carries: distance, road status (open/closed), and optionally crowd/accessibility factors.
- Cost function combines these into a single edge cost (exact formula depends on implementation — must be honestly documented, not overstated).
- Dijkstra runs over the graph, excluding closed edges, to return the minimum-cost path.
- Output: recommended route, distance, and any relevant conditions along the way.

### 5.2 Faculty & Classroom Availability
- Faculty login → update current location and status (`FREE / BUSY / IN CLASS`).
- Status stored in DB, tied to timetable/time context: `(Room, Time) → Availability`.
- Students can view current classroom status.

### 5.3 Auditorium Availability
- Manager login → CRUD on booking slots within 8 AM–6 PM.
- States: `FREE / BOOKED / UNAVAILABLE (holiday)`.
- Students/faculty: **view-only** — no request/approval workflow.

### 5.4 Data
- Central DB covering: users, faculty, locations, graph edges + conditions, classrooms, timetables, auditorium schedule.

## 6. Discrete Mathematics Mapping (must be real, not cosmetic)
| Concept | Where it's used |
|---|---|
| Graph theory | Campus as `G=(V,E)` |
| Weighted graph | Edge costs |
| Dijkstra | Route computation |
| Sets | Grouping campus locations/resources |
| Relations | `R ⊆ Faculty × Room` |
| Functions | `(Room, Time) → Availability` |
| Matrices | Adjacency/cost matrix representation |
| Boolean logic | Road open(1)/closed(0) |

## 7. Non-Functional Requirements
- Correctness of shortest-path output takes priority over UI polish.
- No feature should be claimed as "done" without being tested end-to-end.
- No fabricated AI/ML claims — if the decision layer is a rule-based weighted function, document it as such.

## 8. Out of Scope (v1)
- Real-time GPS/crowd sensing
- Auditorium request/approval workflow for students
- Mobile app
- Live indoor navigation

## 9. Success Criteria
- Student can get a valid route between any two connected, non-closed locations.
- Route changes correctly when a road is marked closed.
- Faculty status update reflects on the student-facing view without manual refresh issues.
- Auditorium schedule updates by the manager are immediately visible to viewers.
- Every DM concept above has a corresponding, demonstrable piece of logic in the code — not just a slide.

## 10. Open Questions
- Exact weighting scheme for crowd/accessibility penalties — needs a concrete, documented formula before implementation, not left ambiguous.
- Whether an ML/AI decision layer is actually being built, or whether the "AI Decision Function" is just the weighted cost function + Dijkstra (recommend the latter unless there's a real dataset/model).

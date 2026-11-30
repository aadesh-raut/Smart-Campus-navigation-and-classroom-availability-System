# Design Doc — Smart Campus Navigation & Classroom Availability System

Companion to PRD_Smart_Campus_System.md. Covers architecture, data model, workflows, math model, and UI direction.

## 1. System Architecture (layered)

```
LAYER 1 — USERS
Student | Faculty | Auditorium Manager
        ↓
LAYER 2 — WEB APPLICATION (UI)
Student Interface | Faculty Interface | Manager Interface
        ↓
LAYER 3 — APPLICATION MODULES
Navigation Module | Classroom Availability Module | Auditorium Module | Faculty Status Module
        ↓
LAYER 4 — MATH / DECISION ENGINE
Graph G=(V,E) → Edge Weights → Boolean Road State → Cost Function → Dijkstra
Timetable Logic → (Room,Time)→Availability
Booking Logic → (Slot,Date)→Status
        ↓
LAYER 5 — DATA LAYER
Locations, Edges, Faculty, Rooms, Timetable, Bookings
        ↓
DATABASE
```

Rationale: this is deliberately not a generic Frontend→Backend→Database diagram — Layer 4 exists specifically to make the DM logic a distinct, inspectable layer rather than something buried inside API handlers.

## 2. Data Model (core entities)

| Entity | Key fields | Notes |
|---|---|---|
| `User` | id, role (student/faculty/manager), name, credentials | Role drives which interface is shown |
| `Location` | id, name, type (dept/lab/canteen/etc.) | Graph node |
| `Edge` | id, from_id, to_id, distance, is_open (bool), crowd_factor, accessibility_flag | Graph edge; `is_open` implements Boolean road-state |
| `Faculty` | id, user_id, name, dept | |
| `FacultyStatus` | faculty_id, status (FREE/BUSY/IN_CLASS), location_id, updated_at | Drives faculty-location view |
| `Room` | id, name, capacity | |
| `TimetableSlot` | room_id, day, start_time, end_time, faculty_id/course | Source for classroom status |
| `AuditoriumSlot` | date, start_time, end_time, status (FREE/BOOKED/UNAVAILABLE), note | Manager-controlled |

## 3. Core Workflows

### 3.1 Navigation
```
Student picks Start + Destination
        ↓
Load graph (locations + edges)
        ↓
Filter out edges where is_open = false
        ↓
Compute Cost(e) for each remaining edge
        ↓
Run Dijkstra from Start
        ↓
Return path + total cost + conditions
```

### 3.2 Faculty Status
```
Faculty logs in → selects status (FREE/BUSY/IN_CLASS) + location
        ↓
Write to FacultyStatus table
        ↓
Student view reads latest FacultyStatus on request
```

### 3.3 Classroom Availability
```
Read TimetableSlot for (room, current_time)
        ↓
If slot exists → IN_CLASS/BUSY
If no slot → FREE
        ↓
Display to student
```

### 3.4 Auditorium
```
Manager creates/edits AuditoriumSlot (date, time, status)
        ↓
Stored in DB
        ↓
Student/Faculty view (read-only) queries slots for selected date
```

## 4. Mathematical Model (must map 1:1 to code, not just slides)

- **Graph**: `G = (V, E)`, V = Location table, E = Edge table.
- **Weighted graph**: each edge weight = `Cost(e)`.
- **Cost function** (starting point — refine once real data is available):
  `Cost(e) = Distance(e) + w1·CrowdFactor(e) + w2·AccessibilityPenalty(e)`, with closed edges excluded entirely rather than penalized (a closed edge is not "expensive," it's unusable — this is the Boolean logic piece, not part of the weighted sum).
- **Dijkstra**: standard priority-queue implementation over the filtered graph.
- **Relations**: `R ⊆ Faculty × Room` — a faculty member's association with a room, backed by `TimetableSlot`/`FacultyStatus`.
- **Sets**: e.g. `B = {Library, Canteen, Lab, Hostel, Auditorium}` — used conceptually to group location types; not a runtime structure, just useful for the writeup.
- **Functions**: `(Room, Time) → Availability`, `(Slot, Date) → Status` — both implemented as direct table lookups, which is the honest way to present a "function" here (no need to overstate this as ML).
- **Matrix**: adjacency/cost matrix is a derivable view of the Edge table for presentation purposes (`Matrix[i][j]` = cost or ∞) — doesn't need to be a separate stored structure.
- **Boolean logic**: `is_open` on Edge; `status` enums are effectively multi-valued extensions of the same idea.

## 5. UI/UX Direction

### Reference points (for visual/interaction inspiration, not for copying content or branding)
- Campus wayfinding app case studies — search/select-destination flow, route display: https://www.behance.net/search/projects/campus%20navigation
- Mobile navigation patterns (search bar placement, route cards, bottom sheets): https://www.justinmind.com/blog/mobile-navigation/
- Campus indoor-mapping product overview (useful for feature framing, not implementation): https://www.mappedin.com/resources/blog/implementing-a-successful-campus-navigation-app/
- Room/booking dashboard patterns (calendar/slot grid, status badges, admin CRUD panel) — general dashboard inspiration: https://dribbble.com/search/booking-dashboard-ui
- Room booking UX case study (student-facing booking flow, prioritization of pain points): https://medium.com/@gtheofie/ui-ux-case-study-designing-a-room-booking-application-e133efacc90e

Use these only as layout/interaction reference. Do not copy any brand names, logos, or proprietary visuals — build original screens.

### Visual style
- Modern, clean, "smart campus / tech" aesthetic: deep navy/blue base, light content areas, cyan accent, rounded cards.
- Status uses color + label (not color alone): FREE (green), BUSY/BOOKED (amber/red), IN_CLASS/UNAVAILABLE (grey), CLOSED (red).
- Route result shown as a card: path steps, total distance, any closed/crowded segment flagged inline — modeled on the route-card pattern common in navigation apps.
- Availability views (classroom + auditorium) shown as a slot grid/list with clear status badges — modeled on booking-dashboard patterns above.
- Manager interface: simple CRUD table/calendar for auditorium slots, not overbuilt.

### Screens (minimum set)
1. Landing / role select
2. Student: navigation (select start/destination → route result)
3. Student: classroom availability view
4. Student: auditorium schedule view
5. Faculty: login → status update
6. Manager: login → auditorium slot CRUD

## 6. Edge Cases to Handle
- No path exists between two locations (all connecting edges closed) → show clear "no route available" message, not a crash.
- Faculty forgets to update status → default to "unknown" rather than stale FREE/BUSY.
- Overlapping auditorium slots entered by manager → validate and reject overlap on save.
- Timetable slot boundaries (e.g., exact end_time) → define inclusive/exclusive convention up front (recommend: start inclusive, end exclusive).

## 7. Open Items Carried from PRD
- Final weighting constants (w1, w2) for the cost function — needs real or assumed sample data before implementation.
- Confirm no ML model is actually being trained; if one is later added, this doc needs a new section for features/training data before it's presented as such.

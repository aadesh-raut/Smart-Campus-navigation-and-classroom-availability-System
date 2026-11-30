# Tech Stack — Smart Campus Navigation & Classroom Availability System

Companion to PRD_Smart_Campus_System.md and DESIGN_DOC_Smart_Campus_System.md. Defines the concrete technology choices mapped to the architecture layers already defined.

## 1. Guiding Principles
- Pick a stack the team can actually finish and defend in a viva — not the most impressive-sounding one.
- Every layer in the Design Doc's architecture (UI → App Modules → Math Engine → Data Layer → DB) should map to a real package/library, not a vague name.
- Prefer boring, well-documented tools over exotic ones for a course-deadline project.
- If the team already has a working stack from earlier development, inspect and preserve it — don't force a rewrite onto this list. Treat this as the target stack for new/incomplete parts.

## 2. Frontend
| Choice | Why |
|---|---|
| **React (Vite)** | Fast dev loop, component model fits Student/Faculty/Manager interfaces cleanly. Aryan already has JS/HTML/CSS background — lower ramp-up than Next.js if the team is small. |
| **Tailwind CSS** | Fast to hit the "modern smart-campus" visual direction from the Design Doc without hand-rolling CSS. |
| **React Router** | Role-based routing (student/faculty/manager views). |
| **Recharts / a lightweight chart lib** (optional) | Only if a results/analytics slide needs live charts; not core. |
| Map/graph rendering | Custom SVG or a lightweight graph-drawing lib (e.g. **react-flow** or hand-drawn SVG nodes/edges) to visualize the campus graph and highlight the computed route. Avoid pulling in a full GIS/mapping SDK — overkill for a fixed campus graph. |

**Advanced option (if time allows):** Next.js instead of plain React, for built-in API routes so frontend and backend share one deploy — useful if the team wants to minimize moving parts before the deadline.

## 3. Backend
| Choice | Why |
|---|---|
| **Python + FastAPI** | Matches Aryan's strongest language; FastAPI gives async support, auto-generated OpenAPI docs (useful to demo), and Pydantic models map cleanly to the entities in the Design Doc's data model. |
| **Alternative: Node.js + Express** | Only if the team prefers one language across front and back end. Slightly less natural fit for the graph/algorithm code than Python. |

Recommendation: **FastAPI**, since the Dijkstra/graph/cost-function logic (Layer 4) is naturally Python-friendly and easy to unit test in isolation from the API.

## 4. Database
| Choice | Why |
|---|---|
| **PostgreSQL** | Relational fit is exact here — Locations/Edges/Faculty/Rooms/Timetable/Bookings are all relational entities with real foreign keys (see Design Doc §2). Also lets you demo actual SQL joins/queries as part of "advanced" if asked. |
| **SQLAlchemy (ORM)** | Standard pairing with FastAPI; keeps schema in Python and versioned. |
| **Alembic** | Migrations, so schema changes during development don't require manual DB surgery. |

Avoid a NoSQL choice here — the data is inherently relational (rooms, timetables, edges), so a document DB would fight the model rather than help it.

## 5. Algorithms / Math Engine (Layer 4 — the DM core)
| Component | Implementation |
|---|---|
| Graph `G=(V,E)` | Python dict/adjacency-list built from `Location`/`Edge` tables at request time (or cached). |
| Dijkstra | Implement manually with `heapq` (priority queue) — writing it yourself, not importing `networkx`, is stronger for a DM course since the algorithm itself is the deliverable, not just the result. `networkx` can be used only for validation/testing, not as the shipped implementation. |
| Cost function | Plain Python function, unit-testable independent of the API — `cost(edge) -> float`, raising/excluding on `is_open == False`. |
| Boolean road state | Simple `bool` field, no special library needed. |
| Availability functions `(Room,Time)→Status` | Direct SQL query + small Python function, not a "model." |
| Matrix/adjacency view | Generated on demand with **NumPy** for the presentation/report only (not a runtime dependency of the app). |

**Advanced-but-honest option:** if the team wants a genuine "AI Decision Function" beyond the weighted cost function, a small **rule-based scoring layer** (weighted sum with configurable coefficients, exposed as a settings/config file) is the right level of ambition — not a trained model, unless there's real historical crowd data to train on. Document it as rule-based; don't call it ML unless it actually is.

## 6. Authentication
| Choice | Why |
|---|---|
| **JWT-based auth** (via FastAPI's OAuth2PasswordBearer + `python-jose`) | Simple role-based access (student/faculty/manager) without pulling in a full auth-as-a-service product. |
| Password hashing: **passlib (bcrypt)** | Standard, no reason to roll your own. |

Keep it this simple — a course project doesn't need a third-party auth provider; it adds a dependency you can't fully explain in a viva.

## 7. Testing
| Layer | Tool |
|---|---|
| Algorithm (Dijkstra, cost function) | **pytest** unit tests — this is the most important test suite, since it's the DM deliverable. Test: normal route, closed-edge exclusion, no-path case, single-node case. |
| API endpoints | **pytest + httpx** (FastAPI's test client) |
| Frontend | Manual QA is acceptable for a course project; add **Vitest** only if time allows |

## 8. Diagrams / Presentation Assets
| Need | Tool |
|---|---|
| Architecture / flow diagrams | Hand-built in **draw.io** or **Excalidraw**, exported as SVG/PNG — editable, matches the Design Doc's "no AI raster images for math content" rule. |
| Adjacency/cost matrix visuals | Generated from real data with **matplotlib** or a plain table, not decorative AI art. |
| Screenshots for the PPT | Actual app screenshots, captured after the app runs — not mockups. |

## 9. Deployment (optional, for demo purposes)
| Component | Choice |
|---|---|
| Backend + DB | **Render** or **Railway** (free tier is enough for a demo) |
| Frontend | **Vercel** or **Netlify** |
| DB hosting | **Neon** (managed Postgres) or same as backend host |

Deployment is optional for grading but strengthens the "working website" requirement (RESULTS/IMPLEMENTATION section of the PPT) — a live link beats only localhost screenshots.

## 10. Summary Table

| Layer (from Design Doc) | Tech |
|---|---|
| UI | React (Vite) + Tailwind + React Router |
| Application Modules | FastAPI routers, one per module (navigation, classroom, auditorium, faculty) |
| Math/Decision Engine | Plain Python (heapq-based Dijkstra, cost function), unit-tested with pytest |
| Data Layer / DB | PostgreSQL + SQLAlchemy + Alembic |
| Auth | JWT (python-jose) + passlib |
| Diagrams | draw.io / Excalidraw (editable, not AI raster) |
| Deployment (optional) | Vercel (frontend) + Render/Railway (backend) + Neon (DB) |

## 11. What Makes This "Advanced" Without Overreaching
- Hand-implemented Dijkstra (not a library call) — shows actual algorithmic understanding.
- Real relational schema with foreign keys and migrations, not a flat JSON file.
- Config-driven, weighted cost function — extensible without being a fake ML claim.
- Unit-tested algorithm layer — most course projects skip this; it's a genuine differentiator.
- Optional live deployment — turns "screenshots" into a real demo link.

## 12. Explicitly Avoided (and why)
- **networkx as the shipped Dijkstra implementation** — defeats the point of demonstrating the algorithm yourself.
- **NoSQL database** — fights the relational nature of the data.
- **Third-party auth platform** (Auth0/Clerk/Better Auth) — unnecessary dependency for 3 roles and a course deadline; also hard to explain what it's doing under the hood in a viva.
- **Claiming a trained ML model** — not implementing one; would need to be explicitly built and documented if this changes.

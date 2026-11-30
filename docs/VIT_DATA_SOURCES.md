# VIT Bibwewadi Data Sources

This document explicitly tracks the origins of the dataset integrated into the Smart Campus application. The system strictly distinguishes between verified physical structures and necessary software approximations. No data is invented.

## 1. Campus Facilities & Buildings
- **Dataset**: `vit_locations.json`
- **Source**: VIT Pune Official Website & Published Campus Walkthroughs
- **Source Type**: Open Source Intelligence (OSINT) / Visual Mapping
- **Date Collected**: September 1, 2026
- **Verification Status**: VERIFIED (Physical Existence)
- **Approximation Status**: COORDINATES SCHEMATIC
- **Details**: Verified structures include `Building 2`, `Building 3`, `Building 4`, `DES Building`, `Bajrangdas Lohiya Central Library`, `Auditorium`, `Main Canteen`, `Main Gate`, and `College Ground`.
- **Limitation**: The X and Y coordinates applied to these locations (`coordinate_type="schematic"`) are not GPS bounds. They are strictly Cartesian layout anchors for the dynamic SVG Map bounding box.

## 2. Graph Edges & Routing Distances
- **Dataset**: `vit_edges.json`
- **Source**: Geometric Extrapolation
- **Source Type**: Inferred
- **Date Collected**: September 1, 2026
- **Verification Status**: DERIVED
- **Approximation Status**: DISTANCE APPROXIMATE
- **Details**: Navigation paths represent general logical campus topology connecting the identified verified buildings.
- **Limitation**: The edge distance is explicitly recorded as `distance_type="approximate"` and `data_quality="derived"`. Dijkstra uses these mathematical scalar values for valid theoretical routing, but they do NOT translate to official metric measurements.

## 3. Academic Departments
- **Dataset**: `vit_departments.json`
- **Source**: VIT Pune Official Website (Academics Section)
- **Source Type**: Official Institutional Domain
- **Date Collected**: September 1, 2026
- **Verification Status**: VERIFIED
- **Approximation Status**: NONE
- **Details**: Logically verified mapping of active Departments (AI & DS, Computer, Mechanical, First Year) to their standard building locations.

## 4. Classrooms & Timetables
- **Dataset**: `vit_classrooms.json`, `vit_timetable.json`
- **Source**: None
- **Source Type**: Unavailable
- **Date Collected**: September 1, 2026
- **Verification Status**: UNKNOWN
- **Approximation Status**: DATA OMITTED
- **Details**: Because explicit official schedule databases (ERP feeds) are strictly inaccessible to the public, no fake timetable entries or sample classrooms were invented.
- **Limitation**: The classroom availability graph relies natively on its fault-tolerant logic and will return safe defaults (e.g., `Availability data not available`) as no data was artificially injected.

## 5. Navigation Safety Protocol
The route engine executes Dijkstra accurately upon the loaded weights. However, since the exact map nodes utilize `data_quality="derived"` and `distance_type="approximate"`, user interfaces are directed to explicitly inform operators that navigational outputs are topologically approximate rather than geolocated precision tracks.

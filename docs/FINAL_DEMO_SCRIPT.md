# Final Live Demonstration Script
**Smart Campus Navigation & Availability Management System**

*Note: Ensure both frontend and backend are running, and database is seeded with deterministic demo data before starting.*

## 1. Student Navigation (Pathfinding & Closures)
1. Navigate to the web application homepage.
2. Login as **Student** (Username: `student1` | Password: `password123`).
3. Click the **Navigation** module from the Student Dashboard.
4. Select `Main Gate` as Source and `Library` as Destination.
5. Click **Calculate Route** and observe the graphical path drawn on the map, alongside the breakdown of total cost (accounting for distance, crowd, and delay).
6. Point out that if the direct path (e.g. `Block A -> Library`) is closed in the database due to construction, Dijkstra's algorithm correctly routes around it (or reports unreachable).

## 2. Faculty Search & Real-Time Navigation
1. Return to the **Smart Campus** Dashboard.
2. Click **Faculty Search**.
3. Search for "Smith".
4. Expand Dr. Smith's profile to view their current mapped location and availability status.
5. Click the **NAVIGATE** button directly from their profile card.
6. Note how the Navigation Module opens with Dr. Smith's location natively pre-filled as the destination. Calculate the route.

## 3. Classroom Availability
1. Return to the **Smart Campus** Dashboard.
2. Click **Classrooms**.
3. Select an active operating date (e.g., today's date if it's a weekday, or a fixed Thursday).
4. Select `10:00` from the time dropdown.
5. Hit **Check Availability**.
6. The system will mathematically query the timetable subsets and sort classrooms into **FREE** (Green) or **OCCUPIED** (Red).
7. Note how the mathematical constraints strictly prohibit adjacent slots (e.g., 08:00-10:00 vs 10:00-12:00) from flagging as conflicts.

## 4. Auditorium Schedule
1. Return to the **Smart Campus** Dashboard.
2. Click **Auditorium Schedule**.
3. Select a date (e.g., Friday).
4. View the unified timeline of booked events. Observe that there are no buttons for students to maliciously edit or delete data.

## 5. Faculty Status Update (Real-Time State Injection)
1. **Logout** of the Student account using the top-right menu.
2. Login as **Faculty** (Username: `faculty1` | Password: `password123`).
3. Observe the Faculty Dashboard constraints (No manager tools).
4. Under **Location Update**, change your location to `Library` and status to `BUSY`. 
5. Click **Save Update** (A success banner appears).
6. **Logout** and log back in as `student1`.
7. Navigate to **Faculty Search**, search for Dr. Smith, and witness the status visually updated to `BUSY` at the `Library` in real-time.

## 6. Auditorium Manager Update (Booking & Boolean Closures)
1. **Logout** of the Student account.
2. Login as **Auditorium Manager** (Username: `manager1` | Password: `password123`).
3. Click **Auditorium Management**.
4. Create a new booking for Tomorrow from `12:00` to `14:00` titled "Live Demo Presentation".
5. Save the booking.
6. Try to create a second booking overlapping the exact same time (e.g. `13:00 - 15:00`). Observe the discrete math overlapping rejection error.
7. Click **Mark Holiday/Unavailable** for a future date (e.g., Sunday).
8. **Logout**.

## 7. Final Integrated View
1. Login as `student1` one last time.
2. Navigate to **Auditorium Schedule**.
3. Select Tomorrow's date to view the newly created "Live Demo Presentation" card.
4. Select the future Sunday date to verify the entire day is blocked off mathematically as `UNAVAILABLE`.

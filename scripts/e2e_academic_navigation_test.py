import requests
import json
import sys

BASE_URL = "http://127.0.0.1:8000"

def log_step(step_name, passed=True, details=""):
    symbol = "PASS" if passed else "FAIL"
    print(f"[{symbol}] {step_name}")
    if details:
        print(f"    {details}")

def run_e2e_test():
    print("=" * 70)
    print("MASTER END-TO-END VERIFICATION: ACADEMIC TIMETABLE & NAVIGATION")
    print("=" * 70)

    # 1. Faculty Login
    fac_login = requests.post(f"{BASE_URL}/token", data={"username": "faculty1", "password": "password123"})
    assert fac_login.status_code == 200, f"Faculty login failed: {fac_login.text}"
    fac_token = fac_login.json()["access_token"]
    fac_headers = {"Authorization": f"Bearer {fac_token}"}
    log_step("1. Faculty Login (faculty1 / password123)", True, f"Token received, role: {fac_login.json()['role']}")

    # 2. Faculty Profile
    fac_me = requests.get(f"{BASE_URL}/api/faculty/me", headers=fac_headers)
    assert fac_me.status_code == 200, f"Get faculty/me failed: {fac_me.text}"
    profile = fac_me.json()
    log_step("2. Faculty Profile Loaded", True, f"Name: {profile['name']} | Dept: {profile['department']}")

    # 3. Select Calendar Date & Academic Buildings
    test_date = "2026-09-15" # Fresh date for testing clean creation flow
    bldgs_res = requests.get(f"{BASE_URL}/api/available-buildings", headers=fac_headers)
    assert bldgs_res.status_code == 200, f"Available buildings failed: {bldgs_res.text}"
    buildings = bldgs_res.json()
    bldg3 = next((b for b in buildings if b["building_number"] == 3), None)
    assert bldg3 is not None, "Building 3 - CSE (AI) not found"
    log_step("3. Select Building: CSE (AI)", True, f"Building 3: {bldg3['name']} (Loc ID: {bldg3['location_id']})")

    # 4. Check available classrooms before booking
    # Date: 2026-09-02, Start: 10:00, Type: LESSON (System calculates 11:00)
    avail_res = requests.get(
        f"{BASE_URL}/api/available-classrooms?target_date={test_date}&start_time=10:00:00&building_number=3&teaching_type=LESSON",
        headers=fac_headers
    )
    assert avail_res.status_code == 200, f"Classrooms query failed: {avail_res.text}"
    avail_data = avail_res.json()
    assert avail_data["end_time"] == "11:00", f"Expected end time 11:00, got {avail_data['end_time']}"
    room_3201 = next((r for r in avail_data["available_rooms"] if r["name"] == "3201"), None)
    assert room_3201 is not None, "Room 3201 should be available initially on this date"
    log_step("4. Intelligent Room Availability", True, 
             f"Start: 10:00 -> End: {avail_data['end_time']} | Available: {[r['name'] for r in avail_data['available_rooms']]} | Recommended: {avail_data['recommended_room']['name']}")

    # 5. Create Timetable Session (Dr. Amit Kulkarni, Room 3201, Data Structures)
    create_res = requests.post(
        f"{BASE_URL}/api/timetable",
        headers=fac_headers,
        json={
            "date": test_date,
            "start_time": "10:00:00",
            "teaching_type": "LESSON",
            "building_number": 3,
            "classroom_id": room_3201["id"],
            "course_name": "Data Structures"
        }
    )
    assert create_res.status_code == 200, f"Timetable creation failed: {create_res.text}"
    created_slot = create_res.json()
    log_step("5. Save Timetable Session", True,
             f"Created ID {created_slot['id']}: {created_slot['course_name']} in Room {created_slot['classroom_name']} ({created_slot['start_time']}–{created_slot['end_time']})")

    # 6. Student Login
    stu_login = requests.post(f"{BASE_URL}/token", data={"username": "student1", "password": "password123"})
    assert stu_login.status_code == 200, f"Student login failed: {stu_login.text}"
    stu_token = stu_login.json()["access_token"]
    stu_headers = {"Authorization": f"Bearer {stu_token}"}
    log_step("6. Student Login (student1 / password123)", True, f"Token received, role: {stu_login.json()['role']}")

    # 7. Student: Find Faculty (Dr. Amit Kulkarni)
    search_res = requests.get(f"{BASE_URL}/api/student/faculty-search?query=Amit", headers=stu_headers)
    assert search_res.status_code == 200, f"Faculty search failed: {search_res.text}"
    search_results = search_res.json()
    kulkarni = next((f for f in search_results if "Amit" in f["name"]), None)
    assert kulkarni is not None, "Dr. Amit Kulkarni not found in search"
    log_step("7. Student Finds Faculty: Dr. Amit Kulkarni", True,
             f"Name: {kulkarni['name']} | Dept: {kulkarni['department']} | Expected Loc: {kulkarni['expected_location']}")

    # 8. View Full Schedule for Dr. Amit Kulkarni
    sched_res = requests.get(f"{BASE_URL}/api/faculty/{kulkarni['id']}/schedule?target_date={test_date}", headers=stu_headers)
    assert sched_res.status_code == 200, f"Faculty schedule failed: {sched_res.text}"
    schedule_slots = sched_res.json()
    ds_slot = next((s for s in schedule_slots if s["course_name"] == "Data Structures"), None)
    assert ds_slot is not None, "Data Structures session not found in schedule"
    assert ds_slot["room"] == "3201", f"Expected Room 3201, got {ds_slot['room']}"
    assert ds_slot["start_time"] == "10:00", f"Expected 10:00, got {ds_slot['start_time']}"
    log_step("8. View Scheduled Session Details", True,
             f"Subject: {ds_slot['course_name']} | Time: {ds_slot['start_time']}–{ds_slot['end_time']} | Building: {ds_slot['building_name']} | Room: {ds_slot['room']}")

    # 9. Navigate to Faculty Classroom (Building 3 / Room 3201)
    # Start: Main Gate (ID 1) -> Destination: Building 3 (bldg3['location_id'])
    nav_res = requests.get(
        f"{BASE_URL}/api/navigation/route?source_id=1&destination_id={bldg3['location_id']}",
        headers=stu_headers
    )
    assert nav_res.status_code == 200, f"Route calculation failed: {nav_res.text}"
    route_data = nav_res.json()
    assert route_data["reachable"] is True, "Destination should be reachable"
    log_step("9. Dijkstra Navigation to Classroom 3201", True,
             f"Reachable: {route_data['reachable']} | Path: {' -> '.join(route_data['path'])} | Total Cost: {route_data['total_cost']:.2f}")

    # 10. Room Conflict Test
    # Another faculty attempts to book Room 3201 on same date/time
    fac2_login = requests.post(f"{BASE_URL}/token", data={"username": "faculty_2", "password": "password123"})
    fac2_token = fac2_login.json()["access_token"]
    fac2_headers = {"Authorization": f"Bearer {fac2_token}"}

    room_conflict_res = requests.post(
        f"{BASE_URL}/api/timetable",
        headers=fac2_headers,
        json={
            "date": test_date,
            "start_time": "10:00:00",
            "teaching_type": "LESSON",
            "building_number": 3,
            "classroom_id": room_3201["id"],
            "course_name": "Database Management Systems"
        }
    )
    assert room_conflict_res.status_code == 400, f"Expected 400 conflict, got {room_conflict_res.status_code}"
    conflict_err = room_conflict_res.json()["detail"]
    assert "Room 3201 is occupied" in conflict_err or "already booked" in conflict_err
    log_step("10. Room Conflict Rejection Verified", True,
             f"Rejected with HTTP 400: '{conflict_err}'")

    # Verify available alternatives
    alt_res = requests.get(
        f"{BASE_URL}/api/available-classrooms?target_date={test_date}&start_time=10:00:00&building_number=3&teaching_type=LESSON",
        headers=fac2_headers
    )
    alt_data = alt_res.json()
    alt_room_names = [r["name"] for r in alt_data["available_rooms"]]
    assert "3201" not in alt_room_names, "Room 3201 must not be in available rooms"
    assert "3102" in alt_room_names and "3202" in alt_room_names and "3203" in alt_room_names, "Alternatives should be present"
    log_step("11. Available Alternatives Displayed", True,
             f"Room 3201 is OCCUPIED. Available alternatives: {', '.join(alt_room_names)}")

    # 12. Faculty Conflict Test
    # Dr. Amit Kulkarni attempts to book overlapping session (10:30 to 11:30) in Room 3102
    room_3102 = next(r for r in alt_data["available_rooms"] if r["name"] == "3102")
    fac_conflict_res = requests.post(
        f"{BASE_URL}/api/timetable",
        headers=fac_headers,
        json={
            "date": test_date,
            "start_time": "10:30:00",
            "teaching_type": "LESSON",
            "building_number": 3,
            "classroom_id": room_3102["id"],
            "course_name": "Machine Learning"
        }
    )
    assert fac_conflict_res.status_code == 400, f"Expected 400 faculty conflict, got {fac_conflict_res.status_code}"
    fac_err = fac_conflict_res.json()["detail"]
    assert "You already have a class scheduled" in fac_err
    log_step("12. Faculty Conflict Rejection Verified", True,
             f"Rejected with HTTP 400: '{fac_err}'")

    print("=" * 70)
    print("ALL 12 END-TO-END SCENARIO STEPS PASSED PERFECTLY!")
    print("=" * 70)

if __name__ == "__main__":
    run_e2e_test()

import pytest
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from models import User, Department, Branch, Division, Faculty, FacultyAssignment, Notification, NotificationTarget

client = TestClient(app)

def get_auth_token(username, password="password123"):
    response = client.post("/token", data={"username": username, "password": password})
    assert response.status_code == 200, f"Login failed for {username}: {response.text}"
    return response.json()["access_token"]

def test_academic_notifications_flow():
    # 1. Log in users
    mgr_token = get_auth_token("manager1")
    fac1_token = get_auth_token("faculty1")
    s1_token = get_auth_token("student1")
    s2_token = get_auth_token("student2")
    s3_token = get_auth_token("student3")

    mgr_headers = {"Authorization": f"Bearer {mgr_token}"}
    fac1_headers = {"Authorization": f"Bearer {fac1_token}"}
    s1_headers = {"Authorization": f"Bearer {s1_token}"}
    s2_headers = {"Authorization": f"Bearer {s2_token}"}
    s3_headers = {"Authorization": f"Bearer {s3_token}"}

    # 2. Manager fetches academic structure
    res = client.get("/api/academic/structure", headers=mgr_headers)
    assert res.status_code == 200
    structure = res.json()
    assert len(structure) >= 4
    cse = next(d for d in structure if d["code"] == "CSE")
    assert len(cse["branches"]) >= 2
    aiml_branch = next(b for b in cse["branches"] if b["code"] == "AI&ML")
    assert len(aiml_branch["divisions"]) >= 3
    div_a_id = next(d["id"] for d in aiml_branch["divisions"] if d["name"] == "A")
    div_b_id = next(d["id"] for d in aiml_branch["divisions"] if d["name"] == "B")
    div_c_id = next(d["id"] for d in aiml_branch["divisions"] if d["name"] == "C")

    # 3. Check Faculty 1 authorized assignments
    res = client.get("/api/faculty/my-assignments", headers=fac1_headers)
    assert res.status_code == 200
    my_assignments = res.json()
    assert len(my_assignments["departments"]) >= 1
    assert len(my_assignments["branches"]) >= 1
    fac1_div_ids = [d["id"] for d in my_assignments["divisions"]]
    assert div_a_id in fac1_div_ids
    assert div_b_id in fac1_div_ids
    assert div_c_id not in fac1_div_ids # Faculty 1 is NOT assigned to Div C

    # 4. Faculty 1 tries to publish to unauthorized Division C -> MUST FAIL
    bad_payload = {
        "title": "Unauthorized Test Notice",
        "description": "This should be blocked by backend authorization.",
        "division_ids": f"{div_c_id}"
    }
    res = client.post("/api/notifications", data=bad_payload, headers=fac1_headers)
    assert res.status_code == 400
    assert "Unauthorized" in res.json()["detail"]

    # 5. Faculty 1 publishes to authorized Division A
    valid_payload = {
        "title": "Division A Announcement Only",
        "description": "Important notice specifically for Div A students.",
        "division_ids": f"{div_a_id}",
        "priority": "HIGH"
    }
    res = client.post("/api/notifications", data=valid_payload, headers=fac1_headers)
    assert res.status_code == 201, f"Expected 201, got {res.status_code}: {res.text}"
    created_notif = res.json()
    created_notif_id = created_notif["id"]

    # 6. Student 1 (Div A) checks notifications -> MUST include the Div A notice
    res_s1 = client.get("/api/notifications", headers=s1_headers)
    assert res_s1.status_code == 200
    s1_notifs = res_s1.json()
    s1_titles = [n["title"] for n in s1_notifs]
    assert "Division A Announcement Only" in s1_titles
    assert "Annual Sports & Cultural Festival 2026 - Registrations Open" in s1_titles # Campus wide

    # 7. Student 2 (Div B) checks notifications -> MUST NOT include the Div A notice
    res_s2 = client.get("/api/notifications", headers=s2_headers)
    assert res_s2.status_code == 200
    s2_notifs = res_s2.json()
    s2_titles = [n["title"] for n in s2_notifs]
    assert "Division A Announcement Only" not in s2_titles
    assert "Annual Sports & Cultural Festival 2026 - Registrations Open" in s2_titles # Campus wide

    # 8. Student 3 (IT) checks notifications -> MUST NOT include CSE-specific notices
    res_s3 = client.get("/api/notifications", headers=s3_headers)
    assert res_s3.status_code == 200
    s3_notifs = res_s3.json()
    s3_titles = [n["title"] for n in s3_notifs]
    assert "Division A Announcement Only" not in s3_titles
    assert "CSE Department Special Research Seminar & Guest Lecture" not in s3_titles
    assert "Annual Sports & Cultural Festival 2026 - Registrations Open" in s3_titles # Campus wide

    # 9. Student 1 marks notification as read
    res_read = client.post(f"/api/notifications/{created_notif_id}/read", headers=s1_headers)
    assert res_read.status_code == 200
    # Check read status reflected
    res_s1_after = client.get("/api/notifications", headers=s1_headers)
    notif_in_s1 = next(n for n in res_s1_after.json() if n["id"] == created_notif_id)
    assert notif_in_s1["is_read"] is True

    # 10. Manager deletes test notification
    res_del = client.delete(f"/api/notifications/{created_notif_id}", headers=mgr_headers)
    assert res_del.status_code == 200

    print("All academic structure & notification permission tests passed successfully!")

if __name__ == "__main__":
    test_academic_notifications_flow()

import io
import pytest
from fastapi.testclient import TestClient
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'backend')))

from main import app

client = TestClient(app)

def test_events_flow_manager_and_student():
    # 1. Login as manager
    mgr_res = client.post("/token", data={"username": "manager1", "password": "password123"})
    assert mgr_res.status_code == 200
    mgr_token = mgr_res.json()["access_token"]
    mgr_headers = {"Authorization": f"Bearer {mgr_token}"}

    # 2. Login as student
    stu_res = client.post("/token", data={"username": "student1", "password": "password123"})
    assert stu_res.status_code == 200
    stu_token = stu_res.json()["access_token"]
    stu_headers = {"Authorization": f"Bearer {stu_token}"}

    # Student cannot create event
    unauth_create = client.post(
        "/api/manager/events",
        data={
            "title": "Unauthorized Student Event",
            "event_date": "2026-12-15",
            "start_time": "10:00",
            "end_time": "12:00"
        },
        headers=stu_headers
    )
    assert unauth_create.status_code == 403

    # Manager creates event with document/poster upload
    file_bytes = b"%PDF-1.4 Mock Event Poster Document Content"
    create_res = client.post(
        "/api/manager/events",
        data={
            "title": "National AI & Robotics Expo 2026",
            "description": "Showcasing student projects and industry innovations.",
            "event_date": "2026-12-20",
            "start_time": "09:30",
            "end_time": "17:30",
            "venue": "Sharad Arena"
        },
        files={"file": ("poster_expo.pdf", io.BytesIO(file_bytes), "application/pdf")},
        headers=mgr_headers
    )
    assert create_res.status_code == 201
    created_event = create_res.json()
    assert created_event["title"] == "National AI & Robotics Expo 2026"
    assert created_event["document_name"] == "poster_expo.pdf"
    assert created_event["poster_url"] is not None
    event_id = created_event["id"]

    # Student can view the event in the events list
    list_res = client.get("/api/events", headers=stu_headers)
    assert list_res.status_code == 200
    events = list_res.json()
    matched = [e for e in events if e["id"] == event_id]
    assert len(matched) == 1
    assert matched[0]["venue"] == "Sharad Arena"
    assert matched[0]["document_name"] == "poster_expo.pdf"

    # Static file is accessible
    download_res = client.get(matched[0]["poster_url"])
    assert download_res.status_code == 200
    assert download_res.content == file_bytes

    # Manager can delete event
    del_res = client.delete(f"/api/manager/events/{event_id}", headers=mgr_headers)
    assert del_res.status_code == 200

    # Ensure deleted
    list_res2 = client.get("/api/events", headers=stu_headers)
    assert not any(e["id"] == event_id for e in list_res2.json())

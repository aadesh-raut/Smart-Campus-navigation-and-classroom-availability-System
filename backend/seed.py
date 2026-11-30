import random
from datetime import time, date, datetime, timedelta
from sqlalchemy.orm import Session
from database import engine, SessionLocal, Base
import models
from models import (
    User, UserRole, Department, Branch, Division, FacultyAssignment,
    Location, Faculty, FacultyStatus, FacultyStatusEnum,
    Edge, Classroom, TimetableSlot, DayOfWeek, TeachingType, AuditoriumSlot, AuditoriumStatusEnum,
    CampusEvent, Notification, NotificationTarget, NotificationReadStatus
)
from auth import get_password_hash

def seed_db():
    print("Dropping existing tables...")
    Base.metadata.drop_all(bind=engine)
    print("Creating tables with updated schema...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        demo_password = get_password_hash("password123")

        # 1. Departments, Branches & Divisions (4 Departments, 6 Divisions A-F per branch)
        dept_desh = Department(name="DESH", code="DESH")
        dept_aiml = Department(name="AIML", code="AIML")
        dept_aids = Department(name="AIDS", code="AIDS")
        dept_cse_ai = Department(name="CSE-AI", code="CSE-AI")
        db.add_all([dept_desh, dept_aiml, dept_aids, dept_cse_ai])
        db.commit()

        # Branches
        branch_desh_cse = Branch(name="CSE", code="CSE", department_id=dept_desh.id)
        branch_desh_it = Branch(name="IT", code="IT", department_id=dept_desh.id)
        branch_aiml = Branch(name="CSE(AIML)", code="CSE(AIML)", department_id=dept_aiml.id)
        branch_aids = Branch(name="CSE(AIDS)", code="CSE(AIDS)", department_id=dept_aids.id)
        branch_cse_ai = Branch(name="CSE(AI)", code="CSE(AI)", department_id=dept_cse_ai.id)
        db.add_all([branch_desh_cse, branch_desh_it, branch_aiml, branch_aids, branch_cse_ai])
        db.commit()

        # 6 Divisions (A-F) for each branch
        div_letters = ["A", "B", "C", "D", "E", "F"]
        all_branches = [branch_desh_cse, branch_desh_it, branch_aiml, branch_aids, branch_cse_ai]
        branch_divs = {}
        all_divs = []
        for br in all_branches:
            branch_divs[br.id] = {}
            for letter in div_letters:
                d = Division(name=letter, branch_id=br.id)
                branch_divs[br.id][letter] = d
                all_divs.append(d)
        db.add_all(all_divs)
        db.commit()

        # 2. Locations (Campus Digital Twin Graph Nodes)
        # Normalized coordinates: x: 0–1000, y: 0–700 (based on VIT Pune reference map)
        # Building 1 -> DESH, Building 2 -> CSE (AIDS), Building 3 -> CSE (AI), Building 4 -> CSE-AIML
        # Preserving original IDs 1 to 7 for strict foreign-key integrity with classrooms & faculty schedules!
        loc_gate = Location(
            name="Main Gate", location_type="GATE", x_coordinate=100.0, y_coordinate=430.0,
            capacity=100, description="Main Campus Entrance & Security Checkpoint", status="AVAILABLE"
        )
        loc_b1 = Location(
            name="Building 1 — DESG Building", location_type="BUILDING", building_number=1, x_coordinate=380.0, y_coordinate=140.0,
            capacity=400, description="DESG (Department of Engineering Sciences & Humanities) Academic Building", status="AVAILABLE"
        )
        loc_b2 = Location(
            name="Building 2 — CSE (AIDS)", location_type="BUILDING", building_number=2, x_coordinate=740.0, y_coordinate=330.0,
            capacity=350, description="Computer Science — AI & Data Science Wing", status="AVAILABLE"
        )
        loc_b3 = Location(
            name="Building 3 — CSE (AI)", location_type="BUILDING", building_number=3, x_coordinate=540.0, y_coordinate=460.0,
            capacity=600, description="Central Academic Complex & Computer Science (AI)", status="AVAILABLE"
        )
        loc_b4 = Location(
            name="Building 4 — CSE (AI&ML)", location_type="BUILDING", building_number=4, x_coordinate=230.0, y_coordinate=490.0,
            capacity=350, description="CSE AI & Machine Learning Center", status="AVAILABLE"
        )
        loc_aud = Location(
            name="Sharad Arena", location_type="AUDITORIUM", x_coordinate=620.0, y_coordinate=170.0,
            capacity=500, description="Sharad Arena Main Campus Auditorium & Cultural Hall", status="AVAILABLE"
        )
        loc_seminar = Location(
            name="New Seminar Hall", location_type="SEMINAR_HALL", building_number=3, x_coordinate=790.0, y_coordinate=480.0,
            capacity=150, description="Executive Conference & Department Seminar Hall", status="AVAILABLE"
        )

        # Campus Landmarks & Facilities
        loc_garden = Location(
            name="VIT Garden / Campus Lawn", location_type="GARDEN", x_coordinate=520.0, y_coordinate=270.0,
            capacity=200, description="Central Landscaped Green Space with Seating & Trees", status="AVAILABLE"
        )
        loc_playground = Location(
            name="VIT Playground", location_type="PLAYGROUND", x_coordinate=380.0, y_coordinate=440.0,
            capacity=300, description="Open Sports Complex, Football Turf & Athletics Ground", status="AVAILABLE"
        )
        loc_park_a = Location(
            name="Parking Area A", location_type="PARKING", x_coordinate=140.0, y_coordinate=240.0,
            capacity=200, available_spaces=142, total_spaces=200, description="West Main Visitors & Faculty Vehicle Parking", status="AVAILABLE"
        )
        loc_park_b = Location(
            name="Parking Area B", location_type="PARKING", x_coordinate=830.0, y_coordinate=150.0,
            capacity=120, available_spaces=85, total_spaces=120, description="North Two-Wheeler & Student Parking Zone", status="AVAILABLE"
        )
        loc_park_c = Location(
            name="Parking Area C", location_type="PARKING", x_coordinate=860.0, y_coordinate=360.0,
            capacity=80, available_spaces=48, total_spaces=80, description="East Gate Staff Parking & EV Charging Bays", status="AVAILABLE"
        )
        loc_lib = Location(
            name="VIT Library", location_type="LIBRARY", x_coordinate=610.0, y_coordinate=540.0,
            capacity=350, description="Central Knowledge Resource Center & Digital Reference Library", status="AVAILABLE"
        )
        loc_canteen = Location(
            name="VIT College Canteen", location_type="CAFETERIA", x_coordinate=480.0, y_coordinate=630.0,
            capacity=180, description="Campus Food Court, Cafeteria & Student Lounge", status="AVAILABLE"
        )

        # Campus Walkway Network Junctions (realistic path routing)
        j_gate = Location(name="West Gate Crossroads", location_type="OTHER", x_coordinate=160.0, y_coordinate=430.0)
        j_park_a = Location(name="Parking A Walkway", location_type="OTHER", x_coordinate=140.0, y_coordinate=310.0)
        j_b4_plaza = Location(name="Building 4 Plaza", location_type="OTHER", x_coordinate=230.0, y_coordinate=430.0)
        j_playground = Location(name="Playground Walkway", location_type="OTHER", x_coordinate=380.0, y_coordinate=360.0)
        j_nw = Location(name="Northwest Avenue", location_type="OTHER", x_coordinate=300.0, y_coordinate=240.0)
        j_desh = Location(name="DESH South Walkway", location_type="OTHER", x_coordinate=380.0, y_coordinate=210.0)
        j_lawn_w = Location(name="Central Lawn West", location_type="OTHER", x_coordinate=450.0, y_coordinate=270.0)
        j_lawn_n = Location(name="Central Lawn North", location_type="OTHER", x_coordinate=520.0, y_coordinate=210.0)
        j_aud = Location(name="Sharad Arena Forecourt", location_type="OTHER", x_coordinate=620.0, y_coordinate=230.0)
        j_ne = Location(name="North Parking Access", location_type="OTHER", x_coordinate=750.0, y_coordinate=190.0)
        j_lawn_e = Location(name="Central Lawn East", location_type="OTHER", x_coordinate=590.0, y_coordinate=270.0)
        j_lawn_s = Location(name="Central Promenade Junction", location_type="OTHER", x_coordinate=520.0, y_coordinate=360.0)
        j_b2 = Location(name="Building 2 Entry Plaza", location_type="OTHER", x_coordinate=680.0, y_coordinate=330.0)
        j_b3 = Location(name="Building 3 North Plaza", location_type="OTHER", x_coordinate=540.0, y_coordinate=400.0)
        j_corridor = Location(name="Library Walkway Junction", location_type="OTHER", x_coordinate=610.0, y_coordinate=460.0)
        j_east = Location(name="East Wing Courtyard", location_type="OTHER", x_coordinate=730.0, y_coordinate=410.0)
        j_seminar = Location(name="Seminar Hall Entry", location_type="OTHER", x_coordinate=730.0, y_coordinate=480.0)
        j_south = Location(name="Canteen Plaza Access", location_type="OTHER", x_coordinate=480.0, y_coordinate=560.0)

        all_locations = [
            loc_gate, loc_b1, loc_b2, loc_b3, loc_b4, loc_aud, loc_seminar,
            loc_garden, loc_playground, loc_park_a, loc_park_b, loc_park_c, loc_lib, loc_canteen,
            j_gate, j_park_a, j_b4_plaza, j_playground, j_nw, j_desh, j_lawn_w, j_lawn_n,
            j_aud, j_ne, j_lawn_e, j_lawn_s, j_b2, j_b3, j_corridor, j_east, j_seminar, j_south
        ]
        db.add_all(all_locations)
        db.commit()

        # 3. Graph Edges (Dijkstra Navigation Graph - Distances in meters)
        edges = [
            # Gate & West Avenue
            Edge(source_id=loc_gate.id, destination_id=j_gate.id, distance=60.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_gate.id, destination_id=j_park_a.id, distance=120.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_park_a.id, destination_id=loc_park_a.id, distance=70.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_gate.id, destination_id=j_b4_plaza.id, distance=70.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            
            # Building 4 & Playground
            Edge(source_id=j_b4_plaza.id, destination_id=loc_b4.id, distance=60.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_b4_plaza.id, destination_id=j_playground.id, distance=150.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_playground.id, destination_id=loc_playground.id, distance=80.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_playground.id, destination_id=j_b3.id, distance=160.0, crowd_factor=1.1, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),

            # North Walkways to Building 1 (DESH)
            Edge(source_id=j_park_a.id, destination_id=j_nw.id, distance=160.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_b4_plaza.id, destination_id=j_nw.id, distance=200.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_nw.id, destination_id=j_desh.id, distance=90.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_desh.id, destination_id=loc_b1.id, distance=70.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            
            # DESH to Sharad Arena & North Lawn
            Edge(source_id=j_desh.id, destination_id=j_lawn_n.id, distance=140.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_desh.id, destination_id=j_lawn_w.id, distance=90.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_lawn_n.id, destination_id=j_aud.id, distance=100.0, crowd_factor=1.3, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_aud.id, destination_id=loc_aud.id, distance=60.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_aud.id, destination_id=j_ne.id, distance=130.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_ne.id, destination_id=loc_park_b.id, distance=90.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            
            # Central Lawn Loop & Seating
            Edge(source_id=j_lawn_n.id, destination_id=j_lawn_w.id, distance=90.0, crowd_factor=1.1, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_lawn_w.id, destination_id=loc_garden.id, distance=70.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_lawn_w.id, destination_id=j_lawn_s.id, distance=110.0, crowd_factor=1.1, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_lawn_n.id, destination_id=j_lawn_e.id, distance=90.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_aud.id, destination_id=j_lawn_e.id, distance=50.0, crowd_factor=1.1, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_lawn_e.id, destination_id=loc_garden.id, distance=70.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_lawn_e.id, destination_id=j_lawn_s.id, distance=110.0, crowd_factor=1.5, delay_factor=0.1, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_lawn_s.id, destination_id=loc_garden.id, distance=90.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            
            # Building 3 & Central Complex
            Edge(source_id=j_lawn_s.id, destination_id=j_b3.id, distance=50.0, crowd_factor=1.4, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_b3.id, destination_id=loc_b3.id, distance=60.0, crowd_factor=1.5, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_b3.id, destination_id=j_corridor.id, distance=90.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_corridor.id, destination_id=loc_lib.id, distance=80.0, crowd_factor=1.1, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            
            # East Wing (Building 2, Seminar Hall, Parking C)
            Edge(source_id=j_lawn_e.id, destination_id=j_b2.id, distance=110.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_b2.id, destination_id=loc_b2.id, distance=60.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_corridor.id, destination_id=j_east.id, distance=130.0, crowd_factor=1.1, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_b2.id, destination_id=j_east.id, distance=90.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_east.id, destination_id=loc_park_c.id, distance=140.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_east.id, destination_id=j_seminar.id, distance=70.0, crowd_factor=1.0, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_seminar.id, destination_id=loc_seminar.id, distance=60.0, crowd_factor=1.1, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            
            # South Wing (Canteen)
            Edge(source_id=j_b3.id, destination_id=j_south.id, distance=170.0, crowd_factor=1.3, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_corridor.id, destination_id=j_south.id, distance=160.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True),
            Edge(source_id=j_south.id, destination_id=loc_canteen.id, distance=70.0, crowd_factor=1.2, delay_factor=0.0, accessibility_penalty=0.0, is_open=True)
        ]
        db.add_all(edges)
        db.commit()

        # 4. Standard Demo Accounts
        u_student1 = User(
            username="student1",
            email="student1@smartcampus.edu",
            password_hash=demo_password,
            role=UserRole.STUDENT,
            department_id=dept_aiml.id,
            branch_id=branch_aiml.id,
            division_id=branch_divs[branch_aiml.id]["A"].id,
            year="SY"
        )
        u_student2 = User(
            username="student2",
            email="student2@smartcampus.edu",
            password_hash=demo_password,
            role=UserRole.STUDENT,
            department_id=dept_aiml.id,
            branch_id=branch_aiml.id,
            division_id=branch_divs[branch_aiml.id]["B"].id,
            year="SY"
        )
        u_student3 = User(
            username="student3",
            email="student3@smartcampus.edu",
            password_hash=demo_password,
            role=UserRole.STUDENT,
            department_id=dept_desh.id,
            branch_id=branch_desh_it.id,
            division_id=branch_divs[branch_desh_it.id]["A"].id,
            year="FY"
        )
        u_manager = User(
            username="manager1",
            email="manager1@smartcampus.edu",
            password_hash=demo_password,
            role=UserRole.MANAGER
        )
        db.add_all([u_student1, u_student2, u_student3, u_manager])
        db.commit()

        # 5. Classrooms (Building + Floor + Room number: B F CC convention)
        # e.g., 3204 -> Building 3, Floor 2, Class 04
        classrooms = []
        # Building 1 - DESG Building (Floor 1 & Floor 2, Classes 01 to 04)
        for f in [1, 2]:
            for c_idx in range(1, 5):
                r_name = f"1{f}{c_idx:02d}"
                classrooms.append(Classroom(name=r_name, building_number=1, floor=f, capacity=60, location_id=loc_b1.id, data_source="DEMO"))

        # Building 2 - CSE (AIDS) (Floor 1 & Floor 2, Classes 01 to 04)
        for f in [1, 2]:
            for c_idx in range(1, 5):
                r_name = f"2{f}{c_idx:02d}"
                classrooms.append(Classroom(name=r_name, building_number=2, floor=f, capacity=60, location_id=loc_b2.id, data_source="DEMO"))

        # Building 3 - CSE (AI) (Floor 1 & Floor 2, Classes 01 to 04)
        for f in [1, 2]:
            for c_idx in range(1, 5):
                r_name = f"3{f}{c_idx:02d}"
                classrooms.append(Classroom(name=r_name, building_number=3, floor=f, capacity=60, location_id=loc_b3.id, data_source="DEMO"))

        # Building 4 - CSE (AI&ML) (Floor 1 & Floor 2, Classes 01 to 04)
        for f in [1, 2]:
            for c_idx in range(1, 5):
                r_name = f"4{f}{c_idx:02d}"
                classrooms.append(Classroom(name=r_name, building_number=4, floor=f, capacity=60, location_id=loc_b4.id, data_source="DEMO"))

        db.add_all(classrooms)
        db.commit()
        room_map = {r.name: r for r in classrooms}

        # 6. EXACTLY 4 Faculty Members (Zero overlap in subjects, timings, or classrooms)
        # Each faculty has an email, username (faculty1-4), and password (password123)
        # 6. EXACTLY 4 Faculty Members with diverse schedules
        # Different subjects and different timings across days, with natural breaks anywhere between lectures
        faculty_config = [
            {
                "name": "Dr. Amit Kulkarni",
                "email": "amit.kulkarni@smartcampus.edu",
                "username": "faculty1",
                "dept_id": dept_cse_ai.id,
                "bldg_loc": loc_b3,
                "weekly_schedule": {
                    0: [ # Monday: Inter-building (B3 -> B1 -> [Break] -> B2 -> B4)
                        {"time": (time(9, 0), time(10, 0)), "course": "Data Structures & Algorithms", "room": "3101"},
                        {"time": (time(10, 0), time(11, 0)), "course": "Object Oriented Programming in Java", "room": "1101"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "Advanced Database Architecture", "room": "2101"},
                        {"time": (time(13, 0), time(14, 0)), "course": "Systems Programming & Linux", "room": "4101"},
                    ],
                    1: [ # Tuesday: Inter-building (B2 -> [Break] -> B3 -> B1 -> B4)
                        {"time": (time(10, 0), time(11, 0)), "course": "Design and Analysis of Algorithms", "room": "2201"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "Theory of Computation & Automata", "room": "3201"},
                        {"time": (time(13, 0), time(14, 0)), "course": "Computer Networks & Protocols", "room": "1201"},
                        {"time": (time(14, 0), time(15, 0)), "course": "Distributed Cloud Systems", "room": "4201"},
                    ],
                    2: [ # Wednesday: Inter-building (B4 -> B3 -> B1 -> [Break] -> B2)
                        {"time": (time(9, 0), time(10, 0)), "course": "High Performance Computing", "room": "4102"},
                        {"time": (time(10, 0), time(11, 0)), "course": "Compiler Construction", "room": "3102"},
                        {"time": (time(11, 0), time(12, 0)), "course": "Operating Systems Kernel Design", "room": "1102"},
                        # Break 12:00 - 13:00
                        {"time": (time(13, 0), time(14, 0)), "course": "Computer Architecture & Pipelining", "room": "2102"},
                    ],
                    3: [ # Thursday: Inter-building (B1 -> B3 -> [Break] -> B4 -> [Break] -> B2)
                        {"time": (time(10, 0), time(11, 0)), "course": "Graph Theory & Combinatorics", "room": "1202"},
                        {"time": (time(11, 0), time(12, 0)), "course": "Parallel Programming Paradigms", "room": "3202"},
                        # Break 12:00 - 13:00
                        {"time": (time(13, 0), time(14, 0)), "course": "Advanced Algorithmics", "room": "4202"},
                        # Break 14:00 - 15:00
                        {"time": (time(15, 0), time(16, 0)), "course": "Cloud Microservices Lab", "room": "2202"},
                    ],
                    4: [ # Friday: Inter-building (B2 -> [Break] -> B3 -> B4 -> [Break] -> B1)
                        {"time": (time(9, 0), time(10, 0)), "course": "Software Engineering & Agile Design", "room": "2103"},
                        # Break 10:00 - 11:00
                        {"time": (time(11, 0), time(12, 0)), "course": "Network Security & Cryptography", "room": "3103"},
                        {"time": (time(12, 0), time(13, 0)), "course": "Information Retrieval Systems", "room": "4103"},
                        # Break 13:00 - 14:00
                        {"time": (time(14, 0), time(15, 0)), "course": "Capstone Project Colloquium", "room": "1103"},
                    ],
                }
            },
            {
                "name": "Prof. Neha Deshmukh",
                "email": "neha.deshmukh@smartcampus.edu",
                "username": "faculty2",
                "dept_id": dept_aiml.id,
                "bldg_loc": loc_b2,
                "weekly_schedule": {
                    0: [ # Monday: Inter-building (B2 -> [Break] -> B3 -> B1 -> B4)
                        {"time": (time(10, 0), time(11, 0)), "course": "Database Management Systems", "room": "2102"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "Data Warehousing & Mining", "room": "3102"},
                        {"time": (time(13, 0), time(14, 0)), "course": "Full Stack Web Engineering", "room": "1102"},
                        {"time": (time(14, 0), time(15, 0)), "course": "Cloud Native Architecture", "room": "4102"},
                    ],
                    1: [ # Tuesday: Inter-building (B3 -> B4 -> [Break] -> B1 -> B2)
                        {"time": (time(9, 0), time(10, 0)), "course": "Big Data Analytics & Hadoop", "room": "3202"},
                        {"time": (time(10, 0), time(11, 0)), "course": "NoSQL & Distributed Storage", "room": "4202"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "Mobile Computing & REST APIs", "room": "1202"},
                        {"time": (time(13, 0), time(14, 0)), "course": "Cyber Law & Information Security", "room": "2202"},
                    ],
                    2: [ # Wednesday: Inter-building (B4 -> B2 -> [Break] -> B1 -> B3)
                        {"time": (time(11, 0), time(12, 0)), "course": "Applied Data Science with Python", "room": "4203"},
                        {"time": (time(12, 0), time(13, 0)), "course": "Business Intelligence & Dashboards", "room": "2203"},
                        # Break 13:00 - 14:00
                        {"time": (time(14, 0), time(15, 0)), "course": "Software Testing & Quality Assurance", "room": "1203"},
                        {"time": (time(15, 0), time(16, 0)), "course": "Enterprise Information Systems", "room": "3203"},
                    ],
                    3: [ # Thursday: Inter-building (B1 -> B2 -> B4 -> [Break] -> B3)
                        {"time": (time(9, 0), time(10, 0)), "course": "Internet of Things (IoT) Fundamentals", "room": "1101"},
                        {"time": (time(10, 0), time(11, 0)), "course": "Blockchain & Smart Contracts", "room": "2101"},
                        {"time": (time(11, 0), time(12, 0)), "course": "UI/UX & Human Computer Interaction", "room": "4101"},
                        # Break 12:00 - 13:00
                        {"time": (time(13, 0), time(14, 0)), "course": "DevOps & CI/CD Pipelines", "room": "3101"},
                    ],
                    4: [ # Friday: Inter-building (B3 -> B1 -> [Break] -> B4 -> [Break] -> B2)
                        {"time": (time(10, 0), time(11, 0)), "course": "Cyber Forensics & Ethical Hacking", "room": "3204"},
                        {"time": (time(11, 0), time(12, 0)), "course": "Cloud Security Best Practices", "room": "1204"},
                        # Break 12:00 - 13:00
                        {"time": (time(13, 0), time(14, 0)), "course": "IT Project Management & Scrum", "room": "4204"},
                        # Break 14:00 - 15:00
                        {"time": (time(15, 0), time(16, 0)), "course": "Data Engineering Studio", "room": "2204"},
                    ],
                }
            },
            {
                "name": "Dr. Rahul Patil",
                "email": "rahul.patil@smartcampus.edu",
                "username": "faculty3",
                "dept_id": dept_aids.id,
                "bldg_loc": loc_b4,
                "weekly_schedule": {
                    0: [ # Monday: Inter-building (B4 -> [Break] -> B2 -> B1 -> [Break] -> B3)
                        {"time": (time(9, 0), time(10, 0)), "course": "Artificial Intelligence Principles", "room": "4103"},
                        # Break 10:00 - 11:00
                        {"time": (time(11, 0), time(12, 0)), "course": "Supervised Machine Learning", "room": "2103"},
                        {"time": (time(12, 0), time(13, 0)), "course": "Mathematics for Machine Learning", "room": "1103"},
                        # Break 13:00 - 14:00
                        {"time": (time(14, 0), time(15, 0)), "course": "Deep Learning & Neural Networks", "room": "3103"},
                    ],
                    1: [ # Tuesday: Inter-building (B1 -> B4 -> [Break] -> B3 -> B2)
                        {"time": (time(11, 0), time(12, 0)), "course": "Computer Vision & Image Processing", "room": "1101"},
                        {"time": (time(12, 0), time(13, 0)), "course": "Natural Language Processing (NLP)", "room": "4101"},
                        # Break 13:00 - 14:00
                        {"time": (time(14, 0), time(15, 0)), "course": "Reinforcement Learning & Agents", "room": "3101"},
                        {"time": (time(15, 0), time(16, 0)), "course": "AI Ethics & Responsible GenAI", "room": "2101"},
                    ],
                    2: [ # Wednesday: Inter-building (B2 -> B4 -> [Break] -> B1 -> B3)
                        {"time": (time(9, 0), time(10, 0)), "course": "Probabilistic Graphical Models", "room": "2204"},
                        {"time": (time(10, 0), time(11, 0)), "course": "Large Language Models & Transformers", "room": "4204"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "Speech Recognition & Audio AI", "room": "1204"},
                        {"time": (time(13, 0), time(14, 0)), "course": "MLOps & Production AI Pipelines", "room": "3204"},
                    ],
                    3: [ # Thursday: Inter-building (B4 -> [Break] -> B3 -> B2 -> B1)
                        {"time": (time(10, 0), time(11, 0)), "course": "Generative AI & Diffusion Models", "room": "4104"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "AI in Healthcare & Bioinformatics", "room": "3104"},
                        {"time": (time(13, 0), time(14, 0)), "course": "Robotics & Autonomous Navigation", "room": "2104"},
                        {"time": (time(14, 0), time(15, 0)), "course": "Cognitive Computing Architectures", "room": "1104"},
                    ],
                    4: [ # Friday: Inter-building (B1 -> B2 -> B4 -> [Break] -> B3)
                        {"time": (time(9, 0), time(10, 0)), "course": "Time Series Forecasting with AI", "room": "1201"},
                        {"time": (time(10, 0), time(11, 0)), "course": "Recommender Systems & Personalization", "room": "2201"},
                        {"time": (time(11, 0), time(12, 0)), "course": "Neuromorphic Computing", "room": "4201"},
                        # Break 12:00 - 13:00
                        {"time": (time(13, 0), time(14, 0)), "course": "Applied Deep Learning Lab", "room": "3201"},
                    ],
                }
            },
            {
                "name": "Prof. Sneha Joshi",
                "email": "sneha.joshi@smartcampus.edu",
                "username": "faculty4",
                "dept_id": dept_desh.id,
                "bldg_loc": loc_b1,
                "weekly_schedule": {
                    0: [ # Monday: Inter-building (B1 -> B4 -> [Break] -> B2 -> B3)
                        {"time": (time(11, 0), time(12, 0)), "course": "Engineering Mathematics I", "room": "1104"},
                        {"time": (time(12, 0), time(13, 0)), "course": "Applied Physics for Engineers", "room": "4104"},
                        # Break 13:00 - 14:00
                        {"time": (time(14, 0), time(15, 0)), "course": "Engineering Chemistry & Materials", "room": "2104"},
                        {"time": (time(15, 0), time(16, 0)), "course": "Professional Communication Skills", "room": "3104"},
                    ],
                    1: [ # Tuesday: Inter-building (B4 -> B1 -> [Break] -> B2 -> B3)
                        {"time": (time(9, 0), time(10, 0)), "course": "Linear Algebra & Matrix Calculus", "room": "4203"},
                        {"time": (time(10, 0), time(11, 0)), "course": "Numerical Methods & Optimization", "room": "1203"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "Basic Electrical & Electronics", "room": "2204"},
                        {"time": (time(13, 0), time(14, 0)), "course": "Engineering Graphics & CAD", "room": "3202"},
                    ],
                    2: [ # Wednesday: Inter-building (B2 -> [Break] -> B3 -> B4 -> B1)
                        {"time": (time(10, 0), time(11, 0)), "course": "Probability & Statistics for Engineers", "room": "2103"},
                        # Break 11:00 - 12:00
                        {"time": (time(12, 0), time(13, 0)), "course": "Differential Equations & Transforms", "room": "3103"},
                        {"time": (time(13, 0), time(14, 0)), "course": "Environmental Science & Sustainability", "room": "4103"},
                        {"time": (time(14, 0), time(15, 0)), "course": "Critical Thinking & Logic Design", "room": "1103"},
                    ],
                    3: [ # Thursday: Inter-building (B3 -> [Break] -> B1 -> B2 -> [Break] -> B4)
                        {"time": (time(9, 0), time(10, 0)), "course": "Vector Calculus & Field Theory", "room": "3201"},
                        # Break 10:00 - 11:00
                        {"time": (time(11, 0), time(12, 0)), "course": "Discrete Mathematical Structures", "room": "1201"},
                        {"time": (time(12, 0), time(13, 0)), "course": "Quantum Mechanics Fundamentals", "room": "2201"},
                        # Break 13:00 - 14:00
                        {"time": (time(14, 0), time(15, 0)), "course": "Engineering Ethics & Society", "room": "4201"},
                    ],
                    4: [ # Friday: Inter-building (B1 -> B2 -> [Break] -> B3 -> B4)
                        {"time": (time(10, 0), time(11, 0)), "course": "Complex Variables & Special Functions", "room": "1102"},
                        {"time": (time(11, 0), time(12, 0)), "course": "Computational Linear Algebra", "room": "2102"},
                        # Break 12:00 - 13:00
                        {"time": (time(13, 0), time(14, 0)), "course": "Basic Programming in C", "room": "3102"},
                        {"time": (time(14, 0), time(15, 0)), "course": "Technical Writing & Documentation", "room": "4102"},
                    ],
                }
            }
        ]

        faculty_objs = []
        for fac_data in faculty_config:
            # Create user account for faculty
            u = User(
                username=fac_data["username"],
                email=fac_data["email"],
                password_hash=demo_password,
                role=UserRole.FACULTY
            )
            db.add(u)
            db.commit()

            # Create Faculty record
            fac = Faculty(
                user_id=u.id,
                name=fac_data["name"],
                email=fac_data["email"],
                department_id=fac_data["dept_id"],
                data_source="DEMO"
            )
            db.add(fac)
            db.commit()
            faculty_objs.append((fac, fac_data))

            # Default status record
            status_rec = FacultyStatus(
                faculty_id=fac.id,
                status=FacultyStatusEnum.FREE,
                location_id=fac_data["bldg_loc"].id
            )
            db.add(status_rec)

        db.commit()

        # Faculty Assignments (Manager-controlled)
        assignments = [
            FacultyAssignment(faculty_id=faculty_objs[0][0].id, department_id=dept_aiml.id, branch_id=branch_aiml.id, division_id=branch_divs[branch_aiml.id]["A"].id, year="SY"),
            FacultyAssignment(faculty_id=faculty_objs[0][0].id, department_id=dept_aiml.id, branch_id=branch_aiml.id, division_id=branch_divs[branch_aiml.id]["B"].id, year="SY"),
            FacultyAssignment(faculty_id=faculty_objs[0][0].id, department_id=dept_cse_ai.id, branch_id=branch_cse_ai.id, division_id=branch_divs[branch_cse_ai.id]["A"].id, year="SY"),
            FacultyAssignment(faculty_id=faculty_objs[1][0].id, department_id=dept_aiml.id, branch_id=branch_aiml.id, division_id=branch_divs[branch_aiml.id]["A"].id, year="TY"),
            FacultyAssignment(faculty_id=faculty_objs[2][0].id, department_id=dept_aids.id, branch_id=branch_aids.id, division_id=branch_divs[branch_aids.id]["A"].id, year="SY"),
            FacultyAssignment(faculty_id=faculty_objs[3][0].id, department_id=dept_desh.id, branch_id=branch_desh_cse.id, division_id=branch_divs[branch_desh_cse.id]["A"].id, year="FY"),
            FacultyAssignment(faculty_id=faculty_objs[3][0].id, department_id=dept_desh.id, branch_id=branch_desh_it.id, division_id=branch_divs[branch_desh_it.id]["A"].id, year="FY"),
        ]
        db.add_all(assignments)
        db.commit()

        # 7. Timetable Slots
        # 5 Working Days: Monday to Friday (Days 0 to 4)
        # 4 Lectures per day per teacher with day-specific subjects and timings
        today = datetime.now().date()
        monday = today - timedelta(days=today.weekday())
        
        # We seed dates for current week Monday through Friday
        working_dates = [monday + timedelta(days=i) for i in range(5)]
        
        slots = []
        for d in working_dates:
            day_idx = d.weekday() # 0 = Mon, 4 = Fri
            day_enum = DayOfWeek(day_idx)
            for fac, fac_data in faculty_objs:
                day_schedule = fac_data["weekly_schedule"].get(day_idx, [])
                for slot_info in day_schedule:
                    start_t, end_t = slot_info["time"]
                    room_obj = room_map[slot_info["room"]]
                    slots.append(TimetableSlot(
                        classroom_id=room_obj.id,
                        faculty_id=fac.id,
                        date=d,
                        day_of_week=day_enum,
                        start_time=start_t,
                        end_time=end_t,
                        teaching_type=TeachingType.LESSON,
                        course_name=slot_info["course"],
                        data_source="DEMO"
                    ))

        db.add_all(slots)
        db.commit()

        # 8. Auditorium Booking (Sharad Arena)
        # Deterministic bookings on various dates
        auditorium_slots = []
        
        # Today's events
        auditorium_slots.append(AuditoriumSlot(
            date=today, start_time=time(9, 0), end_time=time(12, 0),
            status=AuditoriumStatusEnum.BOOKED, event_name="Annual Tech Colloquium", data_source="DEMO", note="Keynote and Industry Panel"
        ))
        auditorium_slots.append(AuditoriumSlot(
            date=today, start_time=time(14, 0), end_time=time(17, 0),
            status=AuditoriumStatusEnum.BOOKED, event_name="ACM Student Chapter Inauguration", data_source="DEMO", note="Student registrations"
        ))

        # Additional dates
        future_date1 = today + timedelta(days=2)
        auditorium_slots.append(AuditoriumSlot(
            date=future_date1, start_time=time(10, 0), end_time=time(13, 0),
            status=AuditoriumStatusEnum.BOOKED, event_name="Research Scholar Symposium", data_source="DEMO", note="Paper presentations"
        ))

        holiday_date = today + timedelta(days=4)
        auditorium_slots.append(AuditoriumSlot(
            date=holiday_date, start_time=time(8, 0), end_time=time(18, 0),
            status=AuditoriumStatusEnum.HOLIDAY, event_name="National Holiday — Campus Closed", data_source="DEMO", note="Facility maintenance"
        ))

        db.add_all(auditorium_slots)
        db.commit()

        # Seed Campus Events
        manager_user = db.query(User).filter(User.role == UserRole.MANAGER).first()
        mgr_id = manager_user.id if manager_user else None

        demo_events = [
            CampusEvent(
                title="Smart Campus Innovation Hackathon 2026",
                description="48-hour prototype hackathon focusing on IoT, campus automation, and AI navigation. Open to all students & faculty mentors.",
                event_date=today + timedelta(days=2),
                start_time=time(9, 30),
                end_time=time(18, 0),
                venue="Sharad Arena (Auditorium)",
                created_by_id=mgr_id
            ),
            CampusEvent(
                title="Deep Learning in Robotics: Guest Keynote",
                description="Distinguished lecture on foundation models and real-time robotic vision systems, followed by an interactive Q&A session.",
                event_date=today + timedelta(days=4),
                start_time=time(14, 0),
                end_time=time(16, 30),
                venue="New Seminar Hall (Building 3)",
                created_by_id=mgr_id
            ),
            CampusEvent(
                title="Annual Cultural Gala — Resonance",
                description="University cultural evening featuring live acoustic sets, theatrical performances, and art club exhibits across the central amphitheatre.",
                event_date=today + timedelta(days=7),
                start_time=time(17, 0),
                end_time=time(21, 30),
                venue="Central Amphitheatre & Gardens",
                created_by_id=mgr_id
            ),
        ]
        db.add_all(demo_events)
        db.commit()

        # Seed Notifications
        fac1_user = db.query(User).filter(User.username == "faculty1").first()
        fac1_faculty = faculty_objs[0][0]

        # Notification 1: Faculty 1 to AIML -> CSE(AIML) -> SY -> Division A
        n1 = Notification(
            title="Mid-Term Project Submission Guidelines - CSE(AIML) SY Div A",
            description="Please submit your project proposals by Friday 5:00 PM. Review the rubrics and documentation guidelines thoroughly before submission.",
            author_id=fac1_user.id,
            author_role=UserRole.FACULTY,
            priority="HIGH",
            expires_at=datetime.now() + timedelta(days=14)
        )
        db.add(n1)
        db.commit()
        db.add(NotificationTarget(
            notification_id=n1.id,
            target_type="DIVISION",
            department_id=dept_aiml.id,
            branch_id=branch_aiml.id,
            division_id=branch_divs[branch_aiml.id]["A"].id,
            year="SY"
        ))

        # Notification 2: Faculty 1 to AIML -> CSE(AIML) -> SY -> Divisions A & B
        n2 = Notification(
            title="Hands-on Machine Learning Workshop Registration",
            description="Department is organizing an intensive PyTorch & Transformer Architecture workshop this Saturday. Limited seats available for Div A & B students.",
            author_id=fac1_user.id,
            author_role=UserRole.FACULTY,
            priority="NORMAL",
            expires_at=datetime.now() + timedelta(days=7)
        )
        db.add(n2)
        db.commit()
        db.add_all([
            NotificationTarget(
                notification_id=n2.id,
                target_type="DIVISION",
                department_id=dept_aiml.id,
                branch_id=branch_aiml.id,
                division_id=branch_divs[branch_aiml.id]["A"].id,
                year="SY"
            ),
            NotificationTarget(
                notification_id=n2.id,
                target_type="DIVISION",
                department_id=dept_aiml.id,
                branch_id=branch_aiml.id,
                division_id=branch_divs[branch_aiml.id]["B"].id,
                year="SY"
            )
        ])

        # Notification 3: Manager Campus-Wide Announcement
        n3 = Notification(
            title="Annual Sports & Cultural Festival 2026 - Registrations Open",
            description="Registrations are now open across all departments for football, basketball, cricket, badminton, and stage performance teams.",
            author_id=mgr_id,
            author_role=UserRole.MANAGER,
            priority="URGENT",
            expires_at=datetime.now() + timedelta(days=30)
        )
        db.add(n3)
        db.commit()
        db.add(NotificationTarget(
            notification_id=n3.id,
            target_type="ALL"
        ))

        # Notification 4: Manager to entire AIML Department
        n4 = Notification(
            title="AIML Department Special Research Seminar & Guest Lecture",
            description="All students in CSE(AIML) are invited to the Sharad Arena for a guest talk on Generative Systems.",
            author_id=mgr_id,
            author_role=UserRole.MANAGER,
            priority="NORMAL",
            expires_at=datetime.now() + timedelta(days=10)
        )
        db.add(n4)
        db.commit()
        db.add(NotificationTarget(
            notification_id=n4.id,
            target_type="DEPARTMENT",
            department_id=dept_aiml.id
        ))

        db.commit()

        print(f"Database successfully seeded with {len(faculty_objs)} faculty members, {len(classrooms)} classrooms across 4 academic buildings, {len(all_locations)} map locations, {len(slots)} timetable sessions, {len(auditorium_slots)} auditorium bookings, {len(demo_events)} campus events, and 4 sample targeted notifications.")

    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()

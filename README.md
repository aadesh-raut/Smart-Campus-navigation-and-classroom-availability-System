# Smart Campus Navigation & Management System

## Project Overview
This project is a comprehensive Smart Campus Navigation and Availability Management System. It allows students, faculty, and administrators to interact with a digital twin of the university campus. The system provides real-time pathfinding (Dijkstra's algorithm), faculty location tracking, classroom availability based on strict timetables, and an auditorium booking management system.

## Project Modules
1. **Navigation Module**: Minimum-cost pathfinding factoring in distance, crowd congestion, weather delays, and accessibility constraints.
2. **Faculty Module**: Real-time location and status tracking for faculty members (Free, Busy, In_Class).
3. **Classrooms Module**: Timetable-driven free/occupied room detection for ad-hoc study spaces.
4. **Auditorium Module**: Manager-controlled booking system validating overlap constraints mathematically.

## Architecture
- **Frontend**: React (Vite) + Tailwind CSS + React Router
- **Backend**: FastAPI (Python) + SQLAlchemy (SQLite)
- **Mathematical Foundation**: Discrete Mathematics (Graph Theory, Sets, Boolean Logic) powers the deterministic backend state.
- **Security**: JWT-based Role-Based Access Control (RBAC).

## Tech Stack
- React 18, Vite, Tailwind CSS, Axios, Lucide React
- Python 3.13+, FastAPI, SQLAlchemy, Pytest, Uvicorn, Passlib, python-jose
- SQLite3 (Development Database)

## Setup
Ensure you have Python 3.13+ and Node.js 18+ installed.

### Environment Variables
Create a `.env` file in the `backend/` directory:
```
SECRET_KEY=your_secure_random_string
```

### Database Initialization
Navigate to the `backend` directory and seed the database with the development demographic/campus data:
```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
python seed.py
```

### Backend Startup
```bash
cd backend
venv\Scripts\activate
uvicorn main:app --reload --port 8000
```
API runs on `http://localhost:8000`.

### Frontend Startup
```bash
cd frontend
npm install
npm run dev
```
App runs on `http://localhost:5173`.

### Demo Accounts
- **Student**: `student1` / `password123`
- **Faculty**: `faculty1` / `password123`
- **Manager**: `manager1` / `password123`

### Tests
Run the comprehensive Pytest suite:
```bash
cd backend
pytest ..\tests\
```

## Discrete Mathematics Mapping
The system relies on strong mathematical foundations to ensure data consistency and correctness. A full technical mapping of Sets, Functions, Relations, Matrices, Boolean Logic, Graph Theory (Dijkstra), and Cost Functions is available in the documentation.
See [DISCRETE_MATH_IMPLEMENTATION.md](docs/DISCRETE_MATH_IMPLEMENTATION.md) for the complete theoretical breakdown.

import os
from contextlib import asynccontextmanager
from datetime import date
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException, Query, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from .database import DEFAULT_DB_PATH, init_db, export_to_json, import_from_json
from .models import HabitCreate, HabitUpdate, LogEntry
from . import tracker

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    # Seed with realistic sample habits if fresh
    tracker.seed_sample_habits()
    yield

app = FastAPI(
    title="Habit Tracker API",
    description="Backend API for tracking daily habits, routines, streaks, and weekly statistics.",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")

@app.get("/api/habits")
def get_habits(
    include_archived: bool = Query(False),
    category: Optional[str] = Query(None),
    date: Optional[str] = Query(None)
):
    """List habits with current streak and date-specific completion state."""
    return tracker.list_habits(include_archived=include_archived, category=category, target_date=date)

@app.post("/api/habits", status_code=201)
def create_habit(habit_in: HabitCreate):
    """Create a new habit."""
    return tracker.create_habit(
        name=habit_in.name,
        description=habit_in.description or "",
        category=habit_in.category or "General",
        frequency=habit_in.frequency or "daily",
        target_count=habit_in.target_count or 1,
        unit=habit_in.unit or "times",
        color=habit_in.color or "#6366F1",
        icon=habit_in.icon or "check-circle"
    )

@app.get("/api/habits/{habit_id}")
def get_habit_detail(habit_id: int, date: Optional[str] = Query(None)):
    """Retrieve details for a single habit."""
    habit = tracker.get_habit(habit_id, target_date=date)
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    return habit

@app.put("/api/habits/{habit_id}")
def update_habit(habit_id: int, habit_in: HabitUpdate):
    """Update habit properties."""
    updated = tracker.update_habit(habit_id, habit_in.dict(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Habit not found")
    return updated

@app.delete("/api/habits/{habit_id}")
def delete_habit(habit_id: int):
    """Delete a habit and its progress history."""
    deleted = tracker.delete_habit(habit_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Habit not found")
    return {"success": True, "message": "Habit deleted successfully"}

@app.post("/api/habits/{habit_id}/toggle")
def toggle_habit(habit_id: int, date: Optional[str] = Query(None)):
    """Toggle completion status for a habit on a given date (defaults to today)."""
    try:
        return tracker.toggle_habit_completion(habit_id, log_date=date)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.post("/api/habits/{habit_id}/log")
def log_habit(habit_id: int, entry: LogEntry):
    """Record custom progress value and notes for a specific date."""
    try:
        return tracker.log_habit_completion(
            habit_id=habit_id,
            log_date=entry.date,
            completed=entry.completed,
            count=entry.count,
            notes=entry.notes or ""
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.get("/api/stats/weekly")
def get_weekly_stats(date: Optional[str] = Query(None)):
    """Get aggregated statistics, daily breakdown, percentages, and streaks."""
    return tracker.get_weekly_statistics(target_date=date)

@app.get("/api/export")
def export_data():
    """Export all habits and completion history as JSON."""
    return export_to_json()

@app.post("/api/import")
def import_data(payload: Dict[str, Any], clear_existing: bool = Query(False)):
    """Import habits and completion history from JSON."""
    try:
        import_from_json(payload, clear_existing=clear_existing)
        return {"success": True, "message": "Data imported successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to import data: {str(e)}")

@app.post("/api/seed")
def seed_demo_data(force: bool = Query(True)):
    """Reseed demo habits and realistic streak history."""
    tracker.seed_sample_habits(force=force)
    return {"success": True, "message": "Demo habits seeded"}

# Mount frontend directory for web interface
if os.path.exists(FRONTEND_DIR):
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

@app.get("/")
def serve_index():
    index_file = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"message": "Habit Tracker API is running. Frontend static assets will be served once created."}

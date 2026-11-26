import sqlite3
import os
import json
from datetime import datetime, date
from typing import Optional, List, Dict, Any

DEFAULT_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "habits.db")

def get_connection(db_path: Optional[str] = None) -> sqlite3.Connection:
    """Returns a SQLite connection with row factory enabled."""
    path = db_path or DEFAULT_DB_PATH
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db(db_path: Optional[str] = None):
    """Initializes tables for habits and habit_logs."""
    conn = get_connection(db_path)
    with conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS habits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT DEFAULT '',
                category TEXT DEFAULT 'General',
                frequency TEXT DEFAULT 'daily',
                target_count INTEGER DEFAULT 1,
                unit TEXT DEFAULT 'times',
                color TEXT DEFAULT '#6366F1',
                icon TEXT DEFAULT 'check-circle',
                created_at TEXT NOT NULL,
                archived INTEGER DEFAULT 0
            );
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS habit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                habit_id INTEGER NOT NULL,
                date TEXT NOT NULL,
                completed INTEGER DEFAULT 1,
                count INTEGER DEFAULT 1,
                notes TEXT DEFAULT '',
                updated_at TEXT NOT NULL,
                FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
                UNIQUE(habit_id, date)
            );
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_logs_date ON habit_logs(date);
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_logs_habit ON habit_logs(habit_id);
        """)
    conn.close()

def export_to_json(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Exports all habits and logs into a JSON-serializable dictionary."""
    conn = get_connection(db_path)
    cur = conn.cursor()
    
    cur.execute("SELECT * FROM habits")
    habits = [dict(row) for row in cur.fetchall()]
    
    cur.execute("SELECT * FROM habit_logs")
    logs = [dict(row) for row in cur.fetchall()]
    
    conn.close()
    return {
        "version": "1.0",
        "exported_at": datetime.now().isoformat(),
        "habits": habits,
        "logs": logs
    }

def import_from_json(data: Dict[str, Any], db_path: Optional[str] = None, clear_existing: bool = False):
    """Imports habits and logs from a dictionary."""
    conn = get_connection(db_path)
    with conn:
        if clear_existing:
            conn.execute("DELETE FROM habit_logs;")
            conn.execute("DELETE FROM habits;")
        
        for h in data.get("habits", []):
            conn.execute("""
                INSERT OR REPLACE INTO habits (id, name, description, category, frequency, target_count, unit, color, icon, created_at, archived)
                VALUES (:id, :name, :description, :category, :frequency, :target_count, :unit, :color, :icon, :created_at, :archived)
            """, {
                "id": h.get("id"),
                "name": h["name"],
                "description": h.get("description", ""),
                "category": h.get("category", "General"),
                "frequency": h.get("frequency", "daily"),
                "target_count": h.get("target_count", 1),
                "unit": h.get("unit", "times"),
                "color": h.get("color", "#6366F1"),
                "icon": h.get("icon", "check-circle"),
                "created_at": h.get("created_at", datetime.now().isoformat()),
                "archived": h.get("archived", 0)
            })
            
        for l in data.get("logs", []):
            conn.execute("""
                INSERT OR REPLACE INTO habit_logs (habit_id, date, completed, count, notes, updated_at)
                VALUES (:habit_id, :date, :completed, :count, :notes, :updated_at)
            """, {
                "habit_id": l["habit_id"],
                "date": l["date"],
                "completed": l.get("completed", 1),
                "count": l.get("count", 1),
                "notes": l.get("notes", ""),
                "updated_at": l.get("updated_at", datetime.now().isoformat())
            })
    conn.close()

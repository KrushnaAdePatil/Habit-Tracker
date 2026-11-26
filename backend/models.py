from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class HabitCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default="", max_length=500)
    category: Optional[str] = Field(default="General", max_length=50)
    frequency: Optional[str] = Field(default="daily")
    target_count: Optional[int] = Field(default=1, ge=1)
    unit: Optional[str] = Field(default="times", max_length=30)
    color: Optional[str] = Field(default="#6366F1")
    icon: Optional[str] = Field(default="check-circle")

class HabitUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    category: Optional[str] = Field(None, max_length=50)
    frequency: Optional[str] = None
    target_count: Optional[int] = Field(None, ge=1)
    unit: Optional[str] = Field(None, max_length=30)
    color: Optional[str] = None
    icon: Optional[str] = None
    archived: Optional[bool] = None

class LogEntry(BaseModel):
    date: str
    completed: bool = True
    count: Optional[int] = 1
    notes: Optional[str] = ""

class HabitResponse(BaseModel):
    id: int
    name: str
    description: str
    category: str
    frequency: str
    target_count: int
    unit: str
    color: str
    icon: str
    created_at: str
    archived: bool
    current_streak: int = 0
    longest_streak: int = 0
    completed_today: bool = False
    today_count: int = 0
    weekly_completion_rate: float = 0.0
    recent_history: Dict[str, bool] = {}

class WeeklyStats(BaseModel):
    start_date: str
    end_date: str
    total_active_habits: int
    overall_completion_percentage: float
    total_completions: int
    perfect_days: int
    daily_stats: List[Dict[str, Any]]
    category_breakdown: Dict[str, Dict[str, Any]]
    streaks_leaderboard: List[Dict[str, Any]]

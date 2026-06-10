from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# --- Auth Schemas ---
class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str = "candidate"  # candidate, recruiter, admin

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str
    id: int

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

# --- Resume Schemas ---
class ResumeResponse(BaseModel):
    id: int
    user_id: int
    file_url: str
    filename: str
    parsed_content: Optional[Dict[str, Any]] = None
    upload_date: datetime

    class Config:
        from_attributes = True

# --- Job Description Schemas ---
class JobDescriptionBase(BaseModel):
    title: str
    content: str

class JobDescriptionCreate(JobDescriptionBase):
    pass

class JobDescriptionResponse(JobDescriptionBase):
    id: int
    recruiter_id: int
    extracted_skills: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True

# --- Candidate Score & Matching Schemas ---
class CandidateScoreResponse(BaseModel):
    id: int
    candidate_id: int
    job_id: int
    score: float
    matched_skills: List[str]
    missing_skills: List[str]
    experience_match: Optional[str] = None
    education_match: Optional[str] = None
    recommendation: Optional[str] = None
    overall_fit: str
    created_at: datetime

    class Config:
        from_attributes = True

class CandidateRankResponse(BaseModel):
    candidate_id: int
    candidate_name: str
    candidate_email: str
    score: float
    overall_fit: str
    matched_skills_count: int
    missing_skills_count: int

# --- Interview Schemas ---
class InterviewStart(BaseModel):
    job_id: int
    question_count: int = 5
    difficulty: str = "Intermediate"  # Beginner, Intermediate, Advanced

class InterviewQuestion(BaseModel):
    id: int
    text: str
    type: str  # Technical, HR, Behavioral
    difficulty: str

class InterviewResponse(BaseModel):
    interview_id: int
    job_id: int
    current_question_index: int
    total_questions: int
    question: Optional[InterviewQuestion] = None
    completed: bool = False
    overall_score: Optional[float] = None
    feedback: Optional[Dict[str, Any]] = None
    questions: Optional[List[Dict[str, Any]]] = None


class AnswerSubmit(BaseModel):
    interview_id: int
    answer: str

class AnswerEvaluation(BaseModel):
    technical_accuracy: int
    communication_quality: int
    completeness: int
    confidence: int
    problem_solving: int
    score: float
    feedback: str

# --- Report Schemas ---
class ReportResponse(BaseModel):
    id: int
    candidate_id: int
    job_id: int
    interview_id: int
    report_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# --- Audit Log Schemas ---
class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_name: Optional[str] = None
    action: str
    timestamp: datetime
    details: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

# --- Analytics Schemas ---
class CandidateAnalytics(BaseModel):
    resume_score: float
    matched_jobs_count: int
    interviews_attended: int
    avg_interview_score: float
    recent_interviews: List[Dict[str, Any]]
    skill_gap: Dict[str, Any]

class RecruiterAnalytics(BaseModel):
    total_candidates: int
    total_jobs: int
    total_interviews: int
    hiring_funnel: Dict[str, int]
    skill_distribution: Dict[str, int]
    top_candidates: List[Dict[str, Any]]

class AdminAnalytics(BaseModel):
    active_users: int
    total_recruiters: int
    total_candidates: int
    uploaded_resumes: int
    api_usage_count: int
    estimated_ai_cost: float
    recent_audit_logs: List[Dict[str, Any]]

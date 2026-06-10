import time
from fastapi import FastAPI, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.config import settings
from backend.database import engine, Base
from backend.routers import auth, resumes, jobs, matching, interviews, reports, analytics, admin
from backend.services.rag_service import rag_service  # Triggers ChromaDB seeding on load

# Automatically initialize database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Recruitment & Mock Interview API",
    description="Backend services for AI Resume Screening & Interview Bot, powered by Gemini and ChromaDB",
    version="1.0.0"
)

# Enable CORS for React local dev and production domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],  # Specified exact origins for credential support compatibility
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# simple in-memory Rate Limiting Middleware
IP_REQUEST_LOGS = {}  # ip -> list of timestamps

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    # Skip rate limiting for docs or root checks
    if request.url.path in ["/", "/docs", "/openapi.json"]:
        return await call_next(request)
        
    client_ip = request.client.host if request.client else "unknown"
    current_time = time.time()
    
    # Prune expired timestamps
    if client_ip in IP_REQUEST_LOGS:
        IP_REQUEST_LOGS[client_ip] = [
            t for t in IP_REQUEST_LOGS[client_ip]
            if current_time - t < settings.RATE_LIMIT_WINDOW_SECONDS
        ]
    else:
        IP_REQUEST_LOGS[client_ip] = []
        
    if len(IP_REQUEST_LOGS[client_ip]) >= settings.RATE_LIMIT_CALLS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait a minute before sending another request."
        )
        
    IP_REQUEST_LOGS[client_ip].append(current_time)
    response = await call_next(request)
    return response

# Register API routers under api/v1
api_prefix = "/api/v1"
app.include_router(auth.router, prefix=api_prefix)
app.include_router(resumes.router, prefix=api_prefix)
app.include_router(jobs.router, prefix=api_prefix)
app.include_router(matching.router, prefix=api_prefix)
app.include_router(interviews.router, prefix=api_prefix)
app.include_router(reports.router, prefix=api_prefix)
app.include_router(analytics.router, prefix=api_prefix)
app.include_router(admin.router, prefix=api_prefix)

# Mount upload directory to serve files (e.g. reports)
app.mount("/static", StaticFiles(directory=settings.UPLOAD_DIR), name="static")

@app.get("/", tags=["Health Check"])
def root():
    return {
        "status": "Healthy",
        "service": "AI Resume Screening & Mock Interview Bot API",
        "api_docs": "/docs",
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)

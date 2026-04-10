from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.database import engine, Base
from app.routers import students, mentors, admin, predictions, interventions, alerts
from app.auth import auth_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup
    Base.metadata.create_all(bind=engine)
    # Seed default users
    from app.database import SessionLocal
    from app.services.seed import seed_database
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Academic Risk Predictor API",
    description="AI-powered student academic risk prediction with SHAP explainability",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(students.router, prefix="/api/students", tags=["Students"])
app.include_router(mentors.router, prefix="/api/mentors", tags=["Mentors"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin"])
app.include_router(predictions.router, prefix="/api/predictions", tags=["Predictions"])
app.include_router(interventions.router, prefix="/api/interventions", tags=["Interventions"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["Alerts"])


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "Academic Risk Predictor API is running"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}

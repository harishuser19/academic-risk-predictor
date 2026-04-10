# 🎓 AI-Based Student Academic Risk Prediction System

> A production-ready predictive analytics platform that identifies at-risk students early using ML, provides explainable AI insights, and empowers mentors with a closed-loop intervention workflow.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/Python-3.11-blue)
![React](https://img.shields.io/badge/React-18-61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688)

---

## 📌 Problem & Solution

| | |
|---|---|
| **Problem** | Educational institutions fail to identify struggling students early, leading to poor outcomes. |
| **Solution** | A predictive analytics system analyzing attendance, assessment scores, and submission trends to generate real-time risk scores with explainable AI. |

---

## 🚀 Features

### 🤖 ML Risk Prediction Engine
- **Models**: XGBoost + Random Forest ensemble
- **Output**: Composite risk score (0–100) per student
- **Training**: Synthetic data; swappable with real institutional data

### 🔍 SHAP Explainability
- Every prediction includes a human-readable reason (e.g., *"Attendance dropped 28% — primary risk driver"*)
- Transforms black-box ML into actionable mentor insights

### 🔐 Role-Based Access Control (RBAC)
| Role | Access |
|------|--------|
| **Admin** | User management, institutional settings |
| **Mentor** | Student heatmaps, risk scores, interventions |
| **Student** | Personal dashboard, goals, progress |

### 📋 Intervention & Action Panel
- One-click: schedule check-ins, send resources, flag for counseling
- Full timestamped audit trail

### 📡 Alerts
- **SMS** via Twilio — instant mentor notification on threshold breach
- **Email** via SendGrid — formatted risk reports

### 📈 Academic Trajectory Timeline
- Recharts line chart with risk scores over time
- Intervention events overlaid on the timeline

### 🎯 Student Goal Tracker
- Weekly progress bars, improvement milestones
- Shifts experience from surveillance → empowerment

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│                  Frontend                    │
│   React 18 + Vite + Tailwind + Recharts     │
│   Admin │ Mentor │ Student Dashboards        │
└────────────────────┬────────────────────────┘
                     │ REST API (JWT)
┌────────────────────▼────────────────────────┐
│                  Backend                     │
│         FastAPI + SQLAlchemy ORM            │
│   Auth │ Predictions │ Interventions │ Alerts│
└───────┬──────────────────────────┬──────────┘
        │                          │
┌───────▼───────┐      ┌──────────▼──────────┐
│  ML Engine    │      │      Database        │
│ XGBoost + RF  │      │ SQLite/PostgreSQL    │
│ SHAP Values   │      └─────────────────────┘
└───────────────┘
```

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Machine Learning | Scikit-learn, XGBoost, SHAP |
| Backend | FastAPI (Python 3.11), JWT Auth, SQLAlchemy |
| Frontend | React 18, Vite, Tailwind CSS, Recharts |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Alerts | Twilio (SMS), SendGrid (Email) |
| DevOps | Docker, Docker Compose, GitHub Actions |

---

## 🚦 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Docker (optional)

### Backend Setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate       # Windows
pip install -r requirements.txt
python -m app.services.ml.train   # Train ML models
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Using Docker Compose
```bash
docker-compose up --build
```

Access:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

---

## 🔑 Default Credentials (Dev)

| Role | Email | Password |
|------|-------|---------|
| Admin | admin@college.edu | admin123 |
| Mentor | mentor@college.edu | mentor123 |
| Student | student@college.edu | student123 |

---

## ⚙️ Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

```env
SECRET_KEY=your-super-secret-key
DATABASE_URL=sqlite:///./academic_risk.db
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=+1234567890
SENDGRID_API_KEY=your_sendgrid_key
SENDGRID_FROM_EMAIL=alerts@yourinstitution.edu
```

---

## 📁 Project Structure

```
academic-risk-predictor/
├── backend/                  # FastAPI Python backend
│   ├── app/
│   │   ├── main.py           # FastAPI app entry point
│   │   ├── database.py       # SQLAlchemy setup
│   │   ├── models/           # ORM models
│   │   ├── routers/          # API route handlers
│   │   ├── schemas/          # Pydantic schemas
│   │   ├── services/
│   │   │   ├── ml/           # ML prediction engine
│   │   │   └── alerts/       # Twilio + SendGrid
│   │   └── auth/             # JWT + RBAC
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                 # React + Tailwind frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Role-specific dashboards
│   │   ├── context/          # Auth + state management
│   │   └── services/         # API client
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
├── .github/workflows/        # CI/CD
└── README.md
```

---

## 📄 License

MIT © 2024 Academic Risk Predictor Team

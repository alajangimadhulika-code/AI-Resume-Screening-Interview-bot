# AI Resume Screening & Interview Bot

An AI-powered recruitment platform designed to automate resume screening, evaluate candidates against job descriptions using semantic matching, and conduct mock interviews with candidates using Google's Gemini LLM.

## 🚀 Features

- **Resume Parsing & Indexing**: Upload and parse PDF/Word resumes, storing structured candidate details.
- **RAG-based Semantic Match**: Job matching powered by Pinecone vector index and Gemini embeddings to calculate alignment with job profiles.
- **Interactive Mock Interviews**: Dynamic, AI-driven technical interviews that assess candidates based on their resumes and job target.
- **Detailed Evaluation Reports**: Automatic grading and downloadable PDF report generation summarizing candidate performance and feedback.
- **Recruiter Dashboard**: Analytics panel for recruiters to view screening history, pass/fail rates, and overall interview insights.

---

## 🛠️ Tech Stack

- **Backend**: FastAPI (Python), Uvicorn, SQLite (local config), MongoDB Atlas (persistent data)
- **Frontend**: React (v19), Tailwind CSS, Vite, Lucide Icons, Recharts (analytics)
- **AI / LLMs**: Google Gemini API (`gemini-1.5-pro` / `gemini-1.5-flash`), Google Generative AI Embeddings
- **Vector DB**: Pinecone Index / ChromaDB for semantic resume retrieval
- **File Parsing & Reports**: PyPDF, python-docx, ReportLab (PDF Generation)

---

## 📂 Project Structure

```text
├── backend/                  # FastAPI Python backend
│   ├── routers/              # Endpoint routes (auth, resumes, jobs, interviews, etc.)
│   ├── services/             # AI (Gemini), RAG (Pinecone/Chroma), and PDF services
│   ├── models.py             # Database models
│   ├── schemas.py            # Pydantic validation schemas
│   ├── database.py           # SQLite / MongoDB connection
│   ├── config.py             # App configurations
│   ├── .env.example          # Environment variables template
│   └── requirements.txt      # Python dependencies
├── frontend/                 # React Vite frontend
│   ├── src/                  # Components, Hooks, Pages & Contexts
│   ├── public/               # Public assets
│   ├── package.json          # Node dependencies and scripts
│   └── tailwind.config.js    # Styling configurations
├── recruitment_bot.db        # Local SQLite database (git-ignored)
├── chroma_db/                # Local Vector DB data (git-ignored)
├── uploads/                  # Uploaded resumes and files (git-ignored)
└── README.md                 # Project documentation
```

---

## ⚙️ Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB database (local or Atlas)
- Gemini API Key
- Pinecone account & API Key (if using Pinecone vector database)

### 1. Backend Setup

1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   - **Windows**:
     ```bash
     python -m venv .venv
     .venv\Scripts\activate
     ```
   - **macOS/Linux**:
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```
3. Install the required Python packages:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment variables:
   - Copy the `.env.example` file and rename it to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Open `.env` and fill in your actual credentials (API keys, MongoDB URI, etc.).

5. Run the FastAPI development server:
   ```bash
   python -m backend.main
   ```
   The backend API will start running at `http://localhost:8000`. You can access interactive Swagger API documentation at `http://localhost:8000/docs`.

### 2. Frontend Setup

1. Open a new terminal window and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install the frontend dependencies:
   ```bash
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
   The frontend application will start running at `http://localhost:5173`. Open this URL in your web browser.

---

## 🔒 Security Best Practices

> [!IMPORTANT]
> The `backend/.env` file contains sensitive API keys and database credentials (such as your MongoDB username/password and Gemini API keys). 
> **Never commit your `.env` file to GitHub.**
>
> A `.gitignore` has been pre-configured at the project root to ensure `.env`, `.venv`, local databases (`recruitment_bot.db`, `chroma_db/`), and resume uploads (`uploads/`) are not accidentally pushed to your public repository.

# NOVA AI
### An All-in-One Personal AI Assistant, AI Image Studio, Coding Agent, Research Assistant, and Automation Platform

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%200.111-emerald)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-blue)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38bdf8)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-slate)](LICENSE)

---

## 1. Project Overview & Vision
**NOVA AI** is a production-oriented, personal AI platform combining state-of-the-art conversational intelligence, high-fidelity AI image creation and artistic transformations, autonomous software engineering tooling, publication-grade academic research synthesis, document vector intelligence, voice interaction, and controlled computer automation into a unified, responsive application.

It is designed with a **provider-independent architecture**, meaning models (OpenAI, Google Gemini, Anthropic Claude, Groq, or offline local Ollama instances) can be swapped seamlessly without altering business logic.

---

## 2. Core Capabilities

### 💬 Conversational AI Engine
- **Multi-Turn Context**: Persistent conversation history stored in SQLite/PostgreSQL.
- **Provider Adapters**: Real integrations for OpenAI (GPT-4o, GPT-4o-mini), Google Gemini (1.5 Flash, 1.5 Pro, 2.0), Anthropic Claude (3.5 Sonnet, 3.5 Haiku), Groq (Llama 3.3 70B, Mixtral), and Ollama (Local offline models).
- **Streaming Tokens**: Server-Sent Events (SSE) streaming for real-time responsiveness.
- **Rich Output**: Markdown formatting, syntax-highlighted code blocks, one-click code copying.

### 🎨 AI Image Studio & Artistic Transformations
- **Text-to-Image Generation**: Prompt engineering, negative prompts, aspect ratios (`1:1`, `16:9`, `9:16`, `4:3`), seed control.
- **Image-to-Image Transformations**: Upload a photo and transform it into 12 artistic styles:
  - *Studio Ghibli aesthetic* (Miyazaki watercolor & lush skies)
  - *Anime illustration* (Makoto Shinkai vibrant line art)
  - *3D Pixar cartoon portrait*
  - *Classical oil painting on textured canvas*
  - *Delicate watercolor painting*
  - *Modern digital illustration*
  - *Vintage comic book halftone*
  - *Intricate pencil sketch*
  - *Cinematic 35mm photography*
  - *Cyberpunk neon sci-fi*
  - *Epic high fantasy concept art*
  - *Professional studio portrait enhancement (85mm)*
- **Side-by-Side Review**: Compare original photographs with transformed art.
- **History Gallery**: Inspect metadata and download high-resolution outputs.

### 💻 Autonomous Coding Agent & Sandboxed Runner
- **Code Intelligence**: Architectural explanations, Big-O complexity analysis, refactoring recommendations across Python, TypeScript, Go, Rust, C++, and SQL.
- **Repository Scanning**: Scans workspace, excludes `.git` and `node_modules`, maps package manifests (`package.json`, `requirements.txt`), detects likely entry points.
- **Static Bug Detection**: AST inspection for confirmed syntax errors, mutable default arguments, bare excepts, and potential security leaks.
- **Unified Diff Viewer**: Colorized addition (`+`) and deletion (`-`) viewer for interactive patch review.
- **Controlled Command Sandbox**: Strictly allowlisted developer commands (`npm`, `pytest`, `python`, `git`, `flake8`, `node`). Enforces workspace boundaries, execution timeouts, and confirmation modals for consequential state changes.

### 📚 Academic Research Assistant & Citation Manager
- **12-Step Scholarly Pipeline**: Systematically formulates research objectives, extracts evidence, analyzes research gaps, drafts sections, and verifies bibliographies.
- **Anti-Hallucination Policy**: Distinguishes verified empirical evidence from hypothetical suggestions.
- **Citation Management**: Formats references in APA, IEEE, Harvard, and BibTeX standards.
- **Multi-Format Export**: One-click download as Markdown (`.md`), BibTeX (`.bib`), or HTML (`.html`).

### 📄 Document Intelligence & Hybrid Retrieval
- **Multi-Format Ingestion**: Ingests PDF, DOCX, Markdown, Text, CSV, JSON, and source code files.
- **Recursive Chunking**: Overlapping token chunking preserving section and page numbers.
- **Grounded Q&A**: Formulates responses with exact citations (e.g. `[Source 1 - Page 3]`).

### 🎙️ Interactive Voice Assistant
- **Speech-to-Text**: Dual-mode speech recognition using browser Web Speech API (zero-config) + backend Whisper adapter.
- **Live Transcript Editor**: Edit recognized speech before submitting to AI.
- **Text-to-Speech**: High-fidelity speech synthesis playback with Play / Stop / Replay controls.

### ⚡ Controlled Computer Automation
- **Structured Action Registry**: Approved actions including opening verified research sites, launching approved desktop utilities, opening project folders, and preparing email or WhatsApp messages.
- **Consequential Authorization**: Consequential actions require explicit 2-step user confirmation before execution.
- **Audit Trail**: Real-time logging of all automated operations.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide React |
| **Backend** | Python 3.11, FastAPI, Pydantic V2, Async SQLAlchemy |
| **Database** | SQLite (`aiosqlite`) for zero-setup local dev / PostgreSQL (`asyncpg`) for production |
| **AI Adapters** | OpenAI, Google Gemini, Anthropic Claude, Groq, Ollama, Pollinations |
| **Parsers** | PyPDF, python-docx, Python AST |
| **Deployment** | Docker & Docker Compose (Multi-stage builds + Nginx) |

---

## 4. Quick Start (Local Development)

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & **npm**

### Step 1: Clone & Configure Environment
```bash
# Copy example configuration
cp .env.example .env
```
*(Optionally add your API keys to `.env`. If you don't have keys, NOVA AI runs immediately with free Pollinations image generation and DuckDuckGo search, or offline local Ollama.)*

---

### Step 2: Launch Backend

#### Windows (PowerShell):
```powershell
# From the project root
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*(Or simply run `powershell -ExecutionPolicy Bypass -File scripts\run_backend.ps1`)*

#### macOS / Linux (Bash):
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Backend API interactive documentation is accessible at:  
👉 **http://127.0.0.1:8000/api/v1/docs**

---

### Step 3: Launch Frontend

#### In a second terminal:

#### Windows (PowerShell):
```powershell
cd frontend
npm install
npm run dev
```
*(Or simply run `powershell -ExecutionPolicy Bypass -File scripts\run_frontend.ps1`)*

#### macOS / Linux (Bash):
```bash
cd frontend
npm install
npm run dev
```
Open your browser to:  
👉 **http://localhost:5173**

---

## 5. Running with Docker Compose
For containerized production or development deployment:
```bash
docker-compose up --build
```
This launches:
- `backend` on port `8000`
- `frontend` on port `80` / `5173`
- `db` (PostgreSQL 16) on port `5432`
- `redis` on port `6379`

To include local Ollama inside Docker:
```bash
docker-compose --profile local-ai up --build
```

---

## 6. Running Automated Tests

#### Windows (PowerShell):
```powershell
cd backend
.\venv\Scripts\Activate.ps1
pytest tests/ -v
```
*(Or simply run `powershell -ExecutionPolicy Bypass -File scripts\run_tests.ps1`)*

#### macOS / Linux (Bash):
```bash
cd backend
source venv/bin/activate
pytest tests/ -v
```

---

## 7. Monorepo Repository Structure
```
AI/
├── frontend/                # React 18 + TypeScript + Vite SPA
│   ├── src/
│   │   ├── components/      # Sidebar, TopNav, ConfirmationModal
│   │   ├── features/        # Chat, Image, Coding, Research, Documents, Voice, Automation, Workspace
│   │   ├── services/        # Typed API Client (api.ts)
│   │   └── types/           # TypeScript interfaces (index.ts)
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── backend/                 # FastAPI Asynchronous Application
│   ├── app/
│   │   ├── api/v1/          # Endpoints (auth, chat, models, images, coding, research, documents, voice, automation, tasks)
│   │   ├── core/            # Config (pydantic-settings), Security (JWT/bcrypt)
│   │   ├── database/        # Async SQLAlchemy session and init
│   │   ├── models/          # SQLAlchemy ORM entities
│   │   ├── schemas/         # Pydantic V2 validation schemas
│   │   ├── providers/       # Pluggable AI Adapters (OpenAI, Gemini, Claude, Groq, Ollama, Pollinations, Search)
│   │   └── services/        # Business logic & Sandboxed Command Runner
│   ├── tests/               # Pytest suite
│   ├── storage/             # File storage (uploads and generated art)
│   └── requirements.txt
├── docs/                    # ARCHITECTURE.md, SECURITY.md, TROUBLESHOOTING.md
├── scripts/                 # run_backend.ps1, run_frontend.ps1, run_tests.ps1
├── docker-compose.yml       # Full stack container configuration
├── .env.example             # Comprehensive environment variable definitions
├── DEVELOPMENT_STATUS.md    # Development log & phase status
└── README.md
```

---

## 8. License & Security
NOVA AI is distributed under the MIT License. See [docs/SECURITY.md](docs/SECURITY.md) for details on sandboxing, command allowlists, and prompt injection mitigation.

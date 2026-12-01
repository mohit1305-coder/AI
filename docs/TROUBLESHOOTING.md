# NOVA AI - Troubleshooting & Diagnostics Guide

## 1. Missing API Keys or "Provider Error"
- **Symptom**: NOVA AI shows a warning banner: `Provider Error: API key is not configured`.
- **Resolution**:
  1. Open the `.env` file in your workspace root or backend directory.
  2. Add your provider key (e.g. `OPENAI_API_KEY=sk-...`, `GEMINI_API_KEY=...`, or `GROQ_API_KEY=...`).
  3. Alternatively, switch to **Local AI Mode** using local Ollama (`http://localhost:11434`) which requires zero paid keys.

---

## 2. Local Ollama Offline Mode Setup
- **Symptom**: `Cannot connect to local Ollama server at http://localhost:11434`.
- **Resolution**:
  1. Download and install Ollama from [ollama.com](https://ollama.com).
  2. Pull a local model in your terminal:
     ```bash
     ollama run llama3.2
     ```
  3. Ensure Ollama is running in your system tray or terminal.
  4. In the NOVA AI Settings tab, toggle on "Privacy-First Local AI Mode".

---

## 3. Port Conflicts (8000 or 5173 Already in Use)
- **Backend (Port 8000)**:
  Run on a different port:
  ```powershell
  uvicorn app.main:app --port 8001 --reload
  ```
- **Frontend (Port 5173)**:
  Vite automatically negotiates port 5174 if 5173 is occupied. Update `frontend/vite.config.ts` if proxy port changes.

---

## 4. Voice Recognition Not Responding
- **Symptom**: `Speech recognition is not supported in this browser`.
- **Resolution**:
  1. Ensure you are using a modern browser supporting the Web Speech API (Google Chrome, Microsoft Edge, or Safari).
  2. Confirm your browser has microphone permission granted for `localhost:5173`.
  3. Speak clearly; speech recognized by the browser will immediately stream into the editable text box.

---

## 5. Command Sandbox Denied Execution
- **Symptom**: `Command executable is not in the approved allowlist`.
- **Resolution**:
  - The security policy restricts arbitrary command execution to prevent malicious tool takeovers.
  - Permitted prefixes: `npm`, `pytest`, `python`, `git`, `flake8`, `node`, `dir`, `ls`.
  - To approve extra developer executables, add them to `ALLOWED_COMMAND_PREFIXES` in your `.env`.

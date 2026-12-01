# NOVA AI - System Architecture & Technical Specifications

## 1. High-Level Architecture Overview
NOVA AI is built upon a modular, provider-independent orchestration engine. It unifies conversational intelligence, image synthesis, autonomous software development, academic literature review, document vector search, voice interaction, and operating-system desktop automation.

```mermaid
graph TD
    Client[React 18 / TypeScript SPA] <-->|REST + SSE Streaming| API[FastAPI Gateway]
    
    subgraph Core Orchestration
        API --> Auth[JWT & Local User Manager]
        API --> Router[Domain API Routers]
        Router --> TaskOrchestrator[Multi-Step State Machine]
        Router --> Sandbox[Allowlist Execution Sandbox]
        Router --> DocService[Vector & BM25 Ingestion]
        Router --> ResearchService[12-Step Literature Pipeline]
    end

    subgraph Pluggable Providers
        Router --> ProviderRegistry[Central Provider Matrix]
        ProviderRegistry --> OpenAI[OpenAI: GPT-4o / DALL-E / Whisper]
        ProviderRegistry --> Gemini[Google: Gemini 1.5 Pro / Flash / 2.0]
        ProviderRegistry --> Anthropic[Anthropic: Claude 3.5 Sonnet / Haiku]
        ProviderRegistry --> Groq[Groq: Llama 3.3 70B / Mixtral]
        ProviderRegistry --> Ollama[Local: Ollama Offline Llama 3.2]
        ProviderRegistry --> Pollinations[Pollinations: Free Artistic Styles]
        ProviderRegistry --> WebSearch[DuckDuckGo / Tavily Search]
    end

    subgraph Data & Storage
        Router --> ORM[(SQLAlchemy Async)]
        ORM --> DB[(SQLite / PostgreSQL)]
        Router --> Storage[(Local / S3 Artifact Storage)]
    end
```

---

## 2. Component Breakdown

### A. Provider Abstraction Layer (`backend/app/providers/`)
All AI engines inherit from clean abstract base classes:
- `BaseLLMProvider`: Exposes `generate_text`, `stream_text`, `health_check`, `list_models`.
- `BaseImageProvider`: Exposes `generate_image`, `transform_image`.
- `BaseSearchProvider`: Exposes `search` returning structured evidence snippets.

### B. Controlled Execution Sandbox (`backend/app/services/command_sandbox.py`)
- **Boundary Verification**: Commands are strictly contained within the project directory.
- **Prefix Allowlist**: Only designated developer tools are permitted (`npm`, `pytest`, `python`, `git`, `flake8`, `node`).
- **Consequential Classification**: Commands altering project state (e.g. `npm install`, `build`, `commit`, file removals) trigger an `Awaiting Confirmation` state requiring user approval via token.
- **Execution Limits**: Hard timeout of 30 seconds and output length truncation to prevent denial of service.

### C. Academic Research Pipeline (`backend/app/services/research_service.py`)
- Employs a 12-step structured scientific workflow.
- Ingests verified web sources via DuckDuckGo / Tavily.
- Disallows fabrication of citations, authors, or DOIs.
- Exports publication drafts to Markdown, BibTeX, and HTML.

### D. Document Ingestion & Hybrid Search (`backend/app/services/document_service.py`)
- Ingests PDF, DOCX, Markdown, Text, CSV, JSON, and Source Code files.
- Chunks documents with token overlap.
- Hybrid BM25 keyword matching with contextual grounding.
- Answers queries with exact source markers like `[Source 1 - Page 2]`.

---

## 3. Database Schema Entities
- **Users**: Authentication, hashed credentials, permissions.
- **UserPreferences**: Theme, default providers, offline local mode toggle.
- **Conversations & Messages**: Multi-turn history, model metadata, attachments.
- **GeneratedImages**: Prompts, artistic style presets, aspect ratios, image URLs.
- **UploadedDocuments & DocumentChunks**: Extracted text, chunk indices, page numbers.
- **ResearchReports & ResearchSources**: Topics, outlines, full drafts, formatted citations.
- **Tasks & TaskEvents**: Multi-step state machine (`Pending` $\rightarrow$ `Planning` $\rightarrow$ `Waiting for Approval` $\rightarrow$ `Running` $\rightarrow$ `Completed` / `Failed` / `Cancelled`).
- **AutomationActions & AuditLogs**: Recorded desktop operations and security audit trails.

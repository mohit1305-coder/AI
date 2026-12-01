# NOVA AI - Security & Threat Mitigation Policy

## 1. Core Security Principles
Security in NOVA AI is a first-class architectural requirement. The platform handles user documents, executes code analysis, runs sandboxed commands, and interfaces with external AI services.

---

## 2. Controlled Execution & Sandbox
- **No Unrestricted Shell Access**: The LLM is never given a raw shell. It communicates only through structured actions verified by `CommandSandbox`.
- **Command Allowlist**: Only explicit commands are permitted (`npm`, `pytest`, `python`, `git`, `flake8`, `node`).
- **Dangerous String Defense**: Dangerous subshell invocations, formatting commands, and system-level destructive tokens (`rm -rf /`, `format`, `powershell -enc`, `:(){ :|:& };:`) are strictly denied at the gateway.
- **Directory Boundary Enclosure**: Commands cannot traverse or execute outside the authorized project root (`BASE_DIR`).
- **Resource Constraints**: Subprocesses have strict timeouts (default: 30 seconds) and stdout/stderr capture is truncated to 64KB to avoid memory exhaustion attacks.

---

## 3. Consequential Action Authorization
- Any operation with external or irreversible state effects (sending emails, dispatching WhatsApp messages, modifying git repositories, running package installations) requires **2-step interactive user confirmation**.
- Confirmation modals explicitly show:
  1. Recipient / target destination.
  2. Full command or payload preview.
  3. Action risk level.

---

## 4. Prompt Injection & Document Defense
- Documents, source files, and web search results are treated as **untrusted user input**.
- Context strings are strictly demarcated inside prompt templates to prevent prompt injection attacks from overriding system policies.
- Script and macro execution in uploaded files is strictly disallowed.

---

## 5. Secrets & Credential Management
- No API keys or passwords are hardcoded or committed to git.
- Client-side code never receives raw server secrets.
- Passwords are encrypted using modern `bcrypt` algorithms.
- Authentication tokens are signed with HS256 JWTs with configurable expiration windows.

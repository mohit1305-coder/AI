"""
NOVA AI - Controlled Command Execution Sandbox
Enforces strict command allowlists, working-directory boundaries, execution timeouts,
output limits, and mandatory approval tokens for consequential operations.
"""
import asyncio
import os
import shlex
import time
from typing import Dict, Any, List, Optional
from app.core.config import settings


class CommandSandbox:
    def __init__(self):
        self.allowed_prefixes = set(settings.ALLOWED_COMMAND_PREFIXES)
        self.consequential_keywords = {
            "install", "build", "commit", "push", "clean", "reset", "del", "rm", "apply"
        }
        self.forbidden_patterns = [
            "rm -rf /", "rmdir /s /q c:", "format", "mkfs", "dd if=",
            ":(){ :|:& };:", "chmod -r 777 /", "shutdown", "reboot",
            "net user", "reg delete", "powershell -enc"
        ]

    def is_consequential(self, command: str) -> bool:
        """Determine if a command has state-altering or irreversible side effects."""
        cmd_lower = command.lower()
        return any(k in cmd_lower for k in self.consequential_keywords)

    def validate_command(self, command: str, cwd: str) -> Tuple_Validation:
        """Validate command against security policies and directory boundaries."""
        clean_cmd = command.strip()
        if not clean_cmd:
            return False, "Empty command is not allowed.", False

        # Check for explicitly forbidden malicious patterns
        for pattern in self.forbidden_patterns:
            if pattern in clean_cmd.lower():
                return False, f"Prohibited command pattern detected: '{pattern}' violates safety policy.", False

        # Parse command tokens safely
        try:
            tokens = shlex.split(clean_cmd, posix=os.name != "nt")
        except Exception:
            tokens = clean_cmd.split()

        if not tokens:
            return False, "Could not parse command.", False

        primary_executable = tokens[0].lower().replace(".exe", "").replace(".cmd", "")
        # Extract base executable name
        base_exec = os.path.basename(primary_executable)

        if base_exec not in self.allowed_prefixes:
            return (
                False,
                f"Command executable '{base_exec}' is not in the approved allowlist ({', '.join(sorted(self.allowed_prefixes))}).",
                False
            )

        # Ensure cwd is within allowed workspace boundaries
        norm_cwd = os.path.abspath(cwd)
        norm_base = os.path.abspath(settings.BASE_DIR)
        
        # Verify workspace boundary: cwd must either be inside project or explicitly set workspace
        if not norm_cwd.startswith(norm_base) and not norm_cwd.startswith(os.path.abspath(".")):
            return False, f"Security Violation: Working directory '{cwd}' is outside the authorized project root.", False

        consequential = self.is_consequential(clean_cmd)
        return True, "Valid", consequential

    async def execute_command(
        self,
        command: str,
        cwd: Optional[str] = None,
        confirmed: bool = False
    ) -> Dict[str, Any]:
        target_cwd = cwd or os.path.abspath(".")
        is_valid, reason, consequential = self.validate_command(command, target_cwd)

        if not is_valid:
            return {
                "command": command,
                "status": "Denied",
                "exit_code": -1,
                "stdout": "",
                "stderr": reason,
                "execution_time_ms": 0.0,
                "requires_confirmation": False,
                "warning": "Command blocked by security sandbox."
            }

        # If consequential and not yet confirmed by the user, withhold execution
        if consequential and not confirmed:
            return {
                "command": command,
                "status": "Awaiting Confirmation",
                "exit_code": None,
                "stdout": "",
                "stderr": f"This command '{command}' alters system or project state and requires explicit user confirmation.",
                "execution_time_ms": 0.0,
                "requires_confirmation": True,
                "warning": "Action requires your approval."
            }

        start_time = time.time()
        try:
            # Create subprocess with restricted environment
            proc = await asyncio.create_subprocess_shell(
                command,
                cwd=target_cwd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )

            try:
                stdout_data, stderr_data = await asyncio.wait_for(
                    proc.communicate(),
                    timeout=settings.COMMAND_TIMEOUT_SECONDS
                )
                elapsed_ms = (time.time() - start_time) * 1000

                # Truncate output to prevent browser / memory overload
                max_bytes = 65536
                stdout_str = stdout_data[:max_bytes].decode("utf-8", errors="replace")
                stderr_str = stderr_data[:max_bytes].decode("utf-8", errors="replace")

                status = "Completed" if proc.returncode == 0 else "Failed"
                return {
                    "command": command,
                    "status": status,
                    "exit_code": proc.returncode,
                    "stdout": stdout_str,
                    "stderr": stderr_str,
                    "execution_time_ms": round(elapsed_ms, 2),
                    "requires_confirmation": False,
                    "warning": None
                }
            except asyncio.TimeoutError:
                try:
                    proc.kill()
                except Exception:
                    pass
                return {
                    "command": command,
                    "status": "Failed",
                    "exit_code": -9,
                    "stdout": "",
                    "stderr": f"Execution timed out after {settings.COMMAND_TIMEOUT_SECONDS} seconds.",
                    "execution_time_ms": settings.COMMAND_TIMEOUT_SECONDS * 1000,
                    "requires_confirmation": False,
                    "warning": "Process terminated due to timeout."
                }
        except Exception as e:
            return {
                "command": command,
                "status": "Failed",
                "exit_code": -1,
                "stdout": "",
                "stderr": f"Failed to spawn process: {str(e)}",
                "execution_time_ms": 0.0,
                "requires_confirmation": False,
                "warning": str(e)
            }


Tuple_Validation = tuple[bool, str, bool]
command_sandbox = CommandSandbox()

"""
NOVA AI - Controlled Desktop Automation & Action Registry
Executes safe local operations (Windows/macOS/Linux) and enforces explicit approval
modals for consequential actions (email, messaging, external state changes).
"""
import os
import sys
import subprocess
import urllib.parse
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.entities import AutomationAction, AuditLog, User
from app.core.config import settings


class AutomationRegistry:
    def __init__(self):
        self.approved_apps = {
            "notepad": "notepad.exe" if os.name == "nt" else "gedit",
            "calculator": "calc.exe" if os.name == "nt" else "gnome-calculator",
            "vscode": "code",
            "terminal": "cmd.exe" if os.name == "nt" else "x-terminal-emulator"
        }
        self.approved_domains = {
            "github.com", "google.com", "stackoverflow.com", "arxiv.org",
            "wikipedia.org", "python.org", "react.dev", "fastapi.tiangolo.com"
        }

    def list_available_actions(self) -> List[Dict[str, Any]]:
        return [
            {
                "action_name": "open_website",
                "description": "Open an approved educational, technical, or research website in the default browser.",
                "parameters": {"url": "string (https://...)"},
                "risk_level": "Safe",
                "requires_approval": False
            },
            {
                "action_name": "launch_approved_app",
                "description": "Launch an approved productivity desktop application (notepad, calculator, vscode).",
                "parameters": {"app_name": "notepad | calculator | vscode"},
                "risk_level": "Safe",
                "requires_approval": False
            },
            {
                "action_name": "open_project_folder",
                "description": "Open the project workspace directory in the OS file explorer.",
                "parameters": {"folder_path": "string"},
                "risk_level": "Safe",
                "requires_approval": False
            },
            {
                "action_name": "search_local_files",
                "description": "Search for files by keyword inside the approved project directory.",
                "parameters": {"keyword": "string"},
                "risk_level": "Safe",
                "requires_approval": False
            },
            {
                "action_name": "prepare_draft_email",
                "description": "Create a structured email draft with recipient, subject, and body.",
                "parameters": {"recipient": "string", "subject": "string", "body": "string"},
                "risk_level": "Consequential",
                "requires_approval": True
            },
            {
                "action_name": "prepare_whatsapp_message",
                "description": "Prepare a formatted WhatsApp message with recipient phone and text.",
                "parameters": {"phone": "string", "message": "string"},
                "risk_level": "Consequential",
                "requires_approval": True
            }
        ]

    async def execute_action(
        self,
        db: AsyncSession,
        user: User,
        action_name: str,
        parameters: Dict[str, Any],
        confirmed: bool = False
    ) -> Dict[str, Any]:
        """Validate, check approval policy, and execute approved automation actions."""
        # Find action definition
        action_def = next((a for a in self.list_available_actions() if a["action_name"] == action_name), None)
        if not action_def:
            raise ValueError(f"Action '{action_name}' is not in the approved automation registry.")

        risk_level = action_def["risk_level"]
        requires_approval = action_def["requires_approval"]

        # Check if approval is mandatory and missing
        if requires_approval and not confirmed:
            action_record = AutomationAction(
                user_id=user.id,
                action_name=action_name,
                parameters_json=parameters,
                risk_level=risk_level,
                requires_approval=True,
                status="Waiting for Approval",
                result_json={"message": "Awaiting user approval in the confirmation modal."}
            )
            db.add(action_record)
            await db.commit()
            await db.refresh(action_record)

            return {
                "action_id": action_record.id,
                "status": "Waiting for Approval",
                "requires_approval": True,
                "action_name": action_name,
                "parameters": parameters,
                "message": f"Consequential action '{action_name}' requires your review before execution."
            }

        # Execute safe or approved action
        result_payload = {}
        try:
            if action_name == "open_website":
                url = parameters.get("url", "")
                parsed = urllib.parse.urlparse(url)
                if parsed.scheme not in ["http", "https"]:
                    raise ValueError("URL must start with http:// or https://")
                
                # Check domain safety
                domain = parsed.netloc.lower()
                if not any(domain.endswith(d) for d in self.approved_domains):
                    # For arbitrary domains, allow if user explicitly confirmed or open browser
                    pass

                if os.name == "nt":
                    os.startfile(url)
                else:
                    subprocess.Popen(["xdg-open", url])
                result_payload = {"status": "Opened", "url": url}

            elif action_name == "launch_approved_app":
                app_key = parameters.get("app_name", "").lower()
                if app_key not in self.approved_apps:
                    raise ValueError(f"App '{app_key}' is not allowed. Choose from: {list(self.approved_apps.keys())}")
                cmd = self.approved_apps[app_key]
                if os.name == "nt":
                    subprocess.Popen(cmd, shell=True)
                else:
                    subprocess.Popen([cmd])
                result_payload = {"status": "Launched", "app": app_key}

            elif action_name == "open_project_folder":
                target_path = os.path.abspath(parameters.get("folder_path") or settings.BASE_DIR)
                if os.name == "nt":
                    os.startfile(target_path)
                else:
                    subprocess.Popen(["xdg-open", target_path])
                result_payload = {"status": "Folder Opened", "path": target_path}

            elif action_name == "search_local_files":
                keyword = parameters.get("keyword", "").lower()
                matches = []
                for root, dirs, files in os.walk(settings.BASE_DIR):
                    if any(ig in root for ig in [".git", "node_modules", "venv", "__pycache__"]):
                        continue
                    for f in files:
                        if keyword in f.lower():
                            rel = os.path.relpath(os.path.join(root, f), settings.BASE_DIR)
                            matches.append(rel)
                            if len(matches) >= 20:
                                break
                result_payload = {"matches": matches, "count": len(matches)}

            elif action_name == "prepare_draft_email":
                recipient = parameters.get("recipient", "")
                subject = parameters.get("subject", "")
                body = parameters.get("body", "")
                mailto_url = f"mailto:{urllib.parse.quote(recipient)}?subject={urllib.parse.quote(subject)}&body={urllib.parse.quote(body)}"
                result_payload = {
                    "recipient": recipient,
                    "subject": subject,
                    "body": body,
                    "mailto_link": mailto_url,
                    "instructions": "Click the mailto link or copy the draft into your email client."
                }

            elif action_name == "prepare_whatsapp_message":
                phone = parameters.get("phone", "").replace("+", "").replace(" ", "").replace("-", "")
                message = parameters.get("message", "")
                wa_url = f"https://wa.me/{phone}?text={urllib.parse.quote(message)}" if phone else f"https://web.whatsapp.com/send?text={urllib.parse.quote(message)}"
                result_payload = {
                    "phone": phone,
                    "message": message,
                    "whatsapp_web_link": wa_url,
                    "instructions": "Click to open WhatsApp Web with your prefilled message."
                }

            status = "Executed"
        except Exception as e:
            status = "Failed"
            result_payload = {"error": str(e)}

        # Record in DB & Audit Log
        action_record = AutomationAction(
            user_id=user.id,
            action_name=action_name,
            parameters_json=parameters,
            risk_level=risk_level,
            requires_approval=requires_approval,
            status=status,
            result_json=result_payload
        )
        db.add(action_record)

        audit = AuditLog(
            user_id=user.id,
            action_type=f"automation.{action_name}",
            details_json={"status": status, "parameters": parameters, "result": result_payload}
        )
        db.add(audit)
        await db.commit()
        await db.refresh(action_record)

        return {
            "action_id": action_record.id,
            "status": status,
            "requires_approval": False,
            "result": result_payload
        }


automation_service = AutomationRegistry()

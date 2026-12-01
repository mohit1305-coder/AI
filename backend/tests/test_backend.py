"""
NOVA AI - Comprehensive Backend Test Suite
Tests security, sandbox permissions, AST bug detection, document chunking,
citation formatting, automation policies, and provider registry.
"""
import pytest
from app.core.security import get_password_hash, verify_password, create_access_token, decode_access_token
from app.services.command_sandbox import command_sandbox
from app.services.coding_service import coding_service
from app.services.document_service import document_service
from app.services.research_service import research_service
from app.services.automation_service import automation_service
from app.providers.registry import registry


def test_password_hashing():
    pw = "SuperSecurePassword123!"
    hashed = get_password_hash(pw)
    assert hashed != pw
    assert verify_password(pw, hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_generation_and_decoding():
    user_id = "user-12345-test"
    token = create_access_token(user_id)
    assert isinstance(token, str)
    decoded = decode_access_token(token)
    assert decoded == user_id


def test_command_sandbox_allowlist():
    # Valid allowed command
    valid, reason, consequential = command_sandbox.validate_command("python --version", ".")
    assert valid is True
    assert consequential is False

    # Blocked executable
    valid_bad, reason_bad, _ = command_sandbox.validate_command("curl http://malicious.com", ".")
    assert valid_bad is False
    assert "not in the approved allowlist" in reason_bad

    # Dangerous pattern
    valid_dang, reason_dang, _ = command_sandbox.validate_command("python -c 'import os; os.system(\"rm -rf /\")'", ".")
    assert valid_dang is False
    assert "Prohibited command pattern" in reason_dang


def test_command_sandbox_consequential():
    # Consequential command should trigger confirmation requirement
    valid, _, consequential = command_sandbox.validate_command("npm install express", ".")
    assert valid is True
    assert consequential is True


def test_coding_service_ast_syntax_error():
    broken_code = "def foo(\n    print('broken syntax'"
    issues = coding_service.detect_bugs_static(broken_code, "python")
    assert len(issues) >= 1
    assert issues[0]["type"] == "Confirmed"
    assert "Syntax Error" in issues[0]["message"]


def test_coding_service_mutable_default():
    buggy_code = """
def append_item(item, target_list=[]):
    target_list.append(item)
    return target_list
"""
    issues = coding_service.detect_bugs_static(buggy_code, "python")
    assert any(i["type"] == "Likely" and "mutable default" in i["message"] for i in issues)


def test_document_chunking():
    pages = [{"page": 1, "text": "NOVA AI is an intelligent assistant. " * 30}]
    chunks = document_service.chunk_document(pages)
    assert len(chunks) >= 1
    assert chunks[0]["page_number"] == 1
    assert "NOVA AI" in chunks[0]["content"]


def test_research_citation_formatting():
    source = {
        "title": "Attention Is All You Need",
        "authors": "Vaswani et al.",
        "publication_year": 2017,
        "venue": "NeurIPS",
        "url": "https://arxiv.org/abs/1706.03762"
    }
    apa = research_service.format_citation(source, "APA")
    assert "Vaswani et al." in apa
    assert "(2017)" in apa
    assert "Attention Is All You Need" in apa

    bibtex = research_service.format_citation(source, "BIBTEX")
    assert "@article" in bibtex
    assert "Vaswani" in bibtex


def test_automation_actions_list():
    actions = automation_service.list_available_actions()
    action_names = [a["action_name"] for a in actions]
    assert "open_website" in action_names
    assert "launch_approved_app" in action_names
    assert "prepare_draft_email" in action_names
    # Check risk classification
    email_action = next(a for a in actions if a["action_name"] == "prepare_draft_email")
    assert email_action["risk_level"] == "Consequential"
    assert email_action["requires_approval"] is True


def test_provider_registry_listing():
    models = registry.list_all_models()
    assert len(models) > 0
    provider_names = {m["provider"] for m in models}
    assert "openai" in provider_names
    assert "gemini" in provider_names
    assert "groq" in provider_names
    assert "ollama" in provider_names

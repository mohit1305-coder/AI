"""
NOVA AI - Coding Agent Service
Performs repository analysis, static AST inspection, bug risk classification,
and unified diff patch generation with rollback checkpoints.
"""
import ast
import difflib
import os
from typing import Any, Dict, List, Optional
from app.providers.registry import registry
class CodingService:
    def __init__(self):
        self.ignored_dirs = {
            ".git",
            "node_modules",
            "venv",
            ".venv",
            "__pycache__",
            "dist",
            "build",
            ".idea",
            ".vscode",
            "coverage",
            ".pytest_cache",
        }
        self.code_extensions = {
            ".py": "Python",
            ".ts": "TypeScript",
            ".tsx": "React TypeScript",
            ".js": "JavaScript",
            ".jsx": "React JavaScript",
            ".html": "HTML",
            ".css": "CSS",
            ".json": "JSON",
            ".sql": "SQL",
            ".go": "Go",
            ".rs": "Rust",
            ".java": "Java",
            ".c": "C",
            ".cpp": "C++",
        }
    async def explain_code(
        self,
        code: str,
        language: str = "python",
        query: Optional[str] = None,
        provider_name: Optional[str] = None,
        model_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Generate structured code explanation and architectural breakdown."""
        provider = registry.get_llm_provider(provider_name)
        system_prompt = (
            "You are NOVA Coding Agent, an expert software architect and senior "
            "engineer. Analyze the provided code thoroughly. Explain its purpose, "
            "key data structures, algorithmic complexity (Big-O), edge cases, "
            "and actionable refactoring suggestions."
        )
        user_message = (
            f"Language: {language}\n\n"
            f"Query: {query or 'Explain this code in detail.'}\n\n"
            f"Code:\n```{language}\n{code}\n```"
        )
        try:
            explanation = await provider.generate_text(
                messages=[
                    {
                        "role": "user",
                        "content": user_message,
                    }
                ],
                model=model_name,
                system_prompt=system_prompt,
            )
        except Exception as exc:
            explanation = (
                f"Could not complete AI explanation: {str(exc)}"
            )
        return {
            "language": language,
            "explanation": explanation,
            "line_count": len(code.splitlines()),
        }
    def analyze_repository(self, directory_path: str) -> Dict[str, Any]:
        """Scan repository, map file tree, detect frameworks, manifests,
        and entry points.
        """
        abs_path = os.path.abspath(directory_path)
        if not os.path.isdir(abs_path):
            raise ValueError(
                f"Directory '{directory_path}' does not exist "
                "or is not a directory."
            )
        tree = []
        languages: Dict[str, int] = {}
        manifests = []
        entry_points = []
        total_files = 0
        total_size = 0
        for root, dirs, files in os.walk(abs_path):
            dirs[:] = [
                directory
                for directory in dirs
                if directory not in self.ignored_dirs
                and not directory.startswith(".")
            ]
            for file in files:
                full_file_path = os.path.join(root, file)
                rel_file_path = os.path.relpath(
                    full_file_path,
                    abs_path,
                ).replace("\\", "/")
                try:
                    size = os.path.getsize(full_file_path)
                except OSError:
                    size = 0
                total_files += 1
                total_size += size
                _, extension = os.path.splitext(file)
                language = self.code_extensions.get(
                    extension.lower(),
                    "Other",
                )
                languages[language] = languages.get(language, 0) + 1
                # Detect dependency manifests.
                if file in {
                    "package.json",
                    "requirements.txt",
                    "pyproject.toml",
                    "Cargo.toml",
                    "go.mod",
                }:
                    manifests.append(rel_file_path)
                # Detect common entry points.
                if file in {
                    "main.py",
                    "app.py",
                    "index.html",
                    "main.tsx",
                    "index.js",
                    "server.js",
                }:
                    entry_points.append(rel_file_path)
                tree.append(
                    {
                        "path": rel_file_path,
                        "name": file,
                        "language": language,
                        "size_bytes": size,
                    }
                )
        # Infer frameworks from dependency manifests.
        frameworks = []
        for manifest in manifests:
            if "package.json" in manifest:
                frameworks.append("Node.js / NPM")
            if (
                "requirements.txt" in manifest
                or "pyproject.toml" in manifest
            ):
                frameworks.append("Python")
        # Sort languages by file count and select the top three.
        sorted_languages = sorted(
            languages.items(),
            key=lambda item: -item[1],
        )[:3]
        primary_languages = ", ".join(
            f"{name} ({count})"
            for name, count in sorted_languages
        )
        architecture_summary = (
            f"Repository contains {total_files} files "
            f"({round(total_size / (1024 * 1024), 2)} MB). "
            f"Primary languages: {primary_languages}."
        )
        return {
            "root_path": abs_path,
            "total_files": total_files,
            "total_size_bytes": total_size,
            "languages": languages,
            "manifests": manifests,
            "entry_points": entry_points,
            "frameworks": sorted(set(frameworks)),
            "architecture_summary": architecture_summary,
            "files": tree[:100],
        }
    def detect_bugs_static(
        self,
        code: str,
        language: str = "python",
        file_path: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Run AST and rule-based static analysis to classify bugs."""
        issues: List[Dict[str, Any]] = []
        clean_language = language.lower()
        if "python" in clean_language:
            # Detect Python syntax errors.
            try:
                tree = ast.parse(code)
            except SyntaxError as exc:
                issues.append(
                    {
                        "type": "Confirmed",
                        "file_path": file_path,
                        "line_number": exc.lineno,
                        "message": f"Syntax Error: {exc.msg}",
                        "suggested_fix": (
                            "Fix missing colons, unbalanced parentheses, "
                            "or improper indentation."
                        ),
                    }
                )
                return issues
            # Inspect the Python AST for common bug patterns.
            for node in ast.walk(tree):
                # Mutable default arguments.
                if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    for default in node.args.defaults:
                        if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                            issues.append(
                                {
                                    "type": "Likely",
                                    "file_path": file_path,
                                    "line_number": node.lineno,
                                    "message": (
                                        f"Function '{node.name}' uses a mutable "
                                        f"default argument "
                                        f"({type(default).__name__})."
                                    ),
                                    "suggested_fix": (
                                        "Use None as the default and initialize "
                                        "the mutable value inside the function."
                                    ),
                                }
                            )
                # Bare except clauses.
                if isinstance(node, ast.ExceptHandler):
                    if node.type is None:
                        issues.append(
                            {
                                "type": "Potential",
                                "file_path": file_path,
                                "line_number": node.lineno,
                                "message": (
                                    "Bare 'except:' catches exceptions such as "
                                    "SystemExit and KeyboardInterrupt, potentially "
                                    "hiding important errors."
                                ),
                                "suggested_fix": (
                                    "Catch a specific exception or use "
                                    "'except Exception:' when appropriate."
                                ),
                            }
                        )
        # General static security and bug heuristics.
        lines = code.splitlines()
        for line_number, line in enumerate(lines, start=1):
            line_str = line.strip()
            # Look for possible hardcoded credentials.
            credential_markers = (
                "api_key =",
                "secret =",
                "password =",
            )
            if (
                any(
                    marker in line_str.lower()
                    for marker in credential_markers
                )
                and not line_str.startswith("#")
            ):
                issues.append(
                    {
                        "type": "Potential",
                        "file_path": file_path,
                        "line_number": line_number,
                        "message": (
                            "Possible hardcoded secret or API credential detected."
                        ),
                        "suggested_fix": (
                            "Load credentials from environment variables "
                            "or a secure secrets manager."
                        ),
                    }
                )
            # Look for possible dynamically constructed SQL queries.
            lower_line = line_str.lower()
            if (
                "select " in lower_line
                and (
                    "%s" in line_str
                    or 'f"' in line_str
                    or "f'" in line_str
                    or ".format(" in line_str
                )
            ):
                issues.append(
                    {
                        "type": "Verification Needed",
                        "file_path": file_path,
                        "line_number": line_number,
                        "message": (
                            "Dynamic SQL query formatting may expose the "
                            "application to SQL injection."
                        ),
                        "suggested_fix": (
                            "Use parameterized queries or ORM bindings."
                        ),
                    }
                )
        return issues
    def generate_unified_diff(
        self,
        original_code: str,
        modified_code: str,
        file_path: str = "source_file",
    ) -> Dict[str, Any]:
        """Generate a unified diff suitable for the frontend diff viewer."""
        original_lines = original_code.splitlines(keepends=True)
        modified_lines = modified_code.splitlines(keepends=True)
        diff = list(
            difflib.unified_diff(
                original_lines,
                modified_lines,
                fromfile=f"a/{file_path}",
                tofile=f"b/{file_path}",
            )
        )
        diff_text = "".join(diff)
        additions = sum(
            1
            for line in diff
            if line.startswith("+") and not line.startswith("+++")
        )
        deletions = sum(
            1
            for line in diff
            if line.startswith("-") and not line.startswith("---")
        )
        return {
            "file_path": file_path,
            "has_changes": bool(diff_text),
            "diff": diff_text,
            "additions": additions,
            "deletions": deletions,
        }
coding_service = CodingService()
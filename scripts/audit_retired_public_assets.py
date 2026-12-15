#!/usr/bin/env python3
"""Inventory retired public assets and evidence of remaining source references.

This is read-only: references by basename can be shared or ambiguous, so no
asset is deleted automatically. A report is emitted in the ownership QA log.
"""
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEGACY = "static/public_preview/assets/"
ACTIVE = ("static/public_preview/lavender/", "static/public_preview/shared/")
TEXT = {".py", ".html", ".css", ".js", ".cjs", ".mjs", ".json", ".svg",
        ".md", ".yml", ".yaml", ".toml", ".txt", ".sh", ".xml", ".ini"}


def main():
    tracked = subprocess.check_output(
        ["git", "ls-files", "-z"], cwd=ROOT
    ).decode().split("\0")
    assets = [name for name in tracked if name.startswith(LEGACY)]
    sources = {}
    active_hashes = {}
    for name in tracked:
        if not name:
            continue
        path = ROOT / name
        if not path.is_file():
            continue
        if name.startswith(ACTIVE):
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            active_hashes.setdefault(digest, []).append(name)
        if (
            not name.startswith(LEGACY)
            and not name.startswith(".agents/")
            and name != "scripts/audit_retired_public_assets.py"
            and path.suffix.lower() in TEXT
        ):
            sources[name] = path.read_text(encoding="utf-8", errors="replace")
    report = []
    for name in assets:
        path = ROOT / name
        relative = name.removeprefix("static/")
        tail = name.removeprefix(LEGACY)
        direct = [key for key, value in sources.items() if relative in value]
        possible = [
            key for key, value in sources.items()
            if key not in direct and (tail in value or path.name in value)
        ]
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        report.append({
            "asset": name,
            "direct_references": direct,
            "possible_references": possible,
            "identical_active_assets": active_hashes.get(digest, []),
        })
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print(
        f"Retired asset inventory: {len(report)} files; "
        f"{sum(bool(row['direct_references']) for row in report)} with direct references; "
        f"{sum(bool(row['identical_active_assets']) for row in report)} identical active copies."
    )


if __name__ == "__main__":
    main()

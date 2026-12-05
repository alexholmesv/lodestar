"""Persist personal workspace snapshots in SQLite without changing their JSON format."""

from contextlib import closing
import json
import os
from pathlib import Path
import sqlite3
import sys

WORKSPACE_ROUTES = {
    "/api/local-workspace/custom": "custom",
    "/api/local-workspace/sample": "sample",
}
MAX_WORKSPACE_BYTES = 8 * 1024 * 1024
RECORD_GROUPS = ("recruiters", "jobs", "variants", "packs")


def default_workspace_path():
    """Keep data outside the extracted ZIP so it survives app upgrades."""
    if sys.platform == "darwin":
        data_root = Path.home() / "Library" / "Application Support"
    elif sys.platform == "win32":
        data_root = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
    else:
        data_root = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share")
    return data_root / "Lodestar" / "workspace.sqlite3"


def validate_workspace_update(request):
    """Check the snapshot envelope and record IDs without altering saved content."""
    if not isinstance(request, dict) or set(request) != {"revision", "workspace"}:
        raise ValueError("Invalid workspace request")
    revision, workspace = request["revision"], request["workspace"]
    if type(revision) is not int or revision < 0 or not isinstance(workspace, dict):
        raise ValueError("Invalid workspace revision")
    for group in RECORD_GROUPS:
        records = workspace.get(group)
        if not isinstance(records, list):
            raise ValueError("Missing workspace records")
        ids = set()
        for row in records:
            key = row.get("id") if isinstance(row, dict) else None
            if not isinstance(key, str) or not key or key in ids:
                raise ValueError("Invalid or duplicate record ID")
            ids.add(key)
    return revision, workspace


class WorkspaceDatabase:
    """Store one revisioned snapshot per mode with an atomic compare-and-write."""

    def __init__(self, path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
        if os.name == "posix":
            # Use owner-only permissions even if the destination directory already exists.
            try:
                os.close(os.open(self.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
            except FileExistsError:
                pass
        with closing(sqlite3.connect(self.path, isolation_level=None)) as connection:
            connection.execute("BEGIN IMMEDIATE")
            version = connection.execute("PRAGMA user_version").fetchone()[0]
            if version == 0:
                connection.execute("""
                    CREATE TABLE IF NOT EXISTS workspace (
                        mode TEXT PRIMARY KEY CHECK (mode IN ('custom', 'sample')),
                        revision INTEGER NOT NULL CHECK (revision > 0),
                        snapshot TEXT NOT NULL
                    )
                """)
                connection.execute("PRAGMA user_version = 1")
            elif version != 1:
                raise ValueError("This database was created by a newer Lodestar version.")
            connection.commit()

    def read(self, mode):
        """Return the workspace and revision, or revision zero for a fresh mode."""
        with closing(sqlite3.connect(self.path)) as connection:
            row = connection.execute(
                "SELECT revision, snapshot FROM workspace WHERE mode = ?", (mode,)
            ).fetchone()
        return {"revision": row[0], "workspace": json.loads(row[1])} if row else {
            "revision": 0, "workspace": None
        }

    def write(self, mode, revision, workspace):
        """Reject stale revisions so independent browser windows cannot silently overwrite data."""
        payload = json.dumps(workspace, ensure_ascii=False, allow_nan=False)
        with closing(sqlite3.connect(self.path)) as connection, connection:
            if revision == 0:
                changed = connection.execute("""
                    INSERT INTO workspace(mode, revision, snapshot) VALUES (?, 1, ?)
                    ON CONFLICT(mode) DO NOTHING
                """, (mode, payload))
            else:
                changed = connection.execute("""
                    UPDATE workspace SET revision = revision + 1, snapshot = ?
                    WHERE mode = ? AND revision = ?
                """, (payload, mode, revision))
            return revision + 1 if changed.rowcount == 1 else None

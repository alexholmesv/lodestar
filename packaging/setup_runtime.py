"""Track the fixed Ollama model download for the personal setup page."""

from http.client import HTTPConnection, HTTPException
import json
from threading import Lock, Thread

from local_ai import MODEL

SETUP_ROUTE = "/api/local-ai/setup"
MAX_RESPONSE = 131072
_lock = Lock()
_job = {"phase": "idle", "percent": None}


def installed_model():
    """Check readiness without connecting to any remote service."""
    conn = HTTPConnection("127.0.0.1", 11434, timeout=2)
    try:
        conn.request("GET", "/api/tags")
        reply = conn.getresponse()
        if reply.status != 200:
            return "runtime"
        records = json.loads(reply.read(MAX_RESPONSE))["models"]
        if not isinstance(records, list):
            return "runtime"
        if any(isinstance(row, dict) and row.get("name") == MODEL for row in records):
            return "ready"
        return "model"
    except (OSError, HTTPException, ValueError, TypeError, KeyError):
        return "runtime"
    finally:
        conn.close()


def setup_status():
    """Report progress across refreshes and detect installations completed outside Lodestar."""
    with _lock:
        job = dict(_job)
    if job["phase"] == "downloading":
        return job
    phase = installed_model()
    if phase == "model" and job["phase"] == "failed":
        return job
    return {"phase": phase, "percent": None}


def update_job(phase, percent=None):
    """Make one coherent progress update available to browser polling."""
    with _lock:
        _job.update(phase=phase, percent=percent)


def download_model():
    """Download only the built-in model using Ollama's streaming progress endpoint."""
    conn = HTTPConnection("127.0.0.1", 11434, timeout=90)
    try:
        conn.request("POST", "/api/pull", json.dumps({"model": MODEL, "stream": True}),
                     {"Content-Type": "application/json"})
        reply = conn.getresponse()
        if reply.status != 200:
            raise OSError("Ollama pull failed")
        layers = {}
        while line := reply.readline(MAX_RESPONSE):
            update = json.loads(line)
            if update.get("error"):
                raise OSError("Ollama reported a download error")
            if update.get("status") == "success":
                update_job("idle")
                return
            digest, completed, total = (update.get(key) for key in ("digest", "completed", "total"))
            if isinstance(digest, str) and type(completed) is int and type(total) is int and total > 0:
                layers[digest] = (max(0, min(completed, total)), total)
                done = sum(entry[0] for entry in layers.values())
                size = sum(entry[1] for entry in layers.values())
                update_job("downloading", min(99, 100 * done // size))
        raise OSError("The download ended without confirmation")
    except (OSError, HTTPException, ValueError, AttributeError):
        update_job("failed")
    finally:
        conn.close()


def begin_model_download():
    """Start one download at a time after the user's explicit request."""
    state = setup_status()
    if state["phase"] not in ("model", "failed"):
        return state
    with _lock:
        if _job["phase"] == "downloading":
            return dict(_job)
        _job.update(phase="downloading", percent=None)
        Thread(target=download_model, daemon=True).start()
        return dict(_job)

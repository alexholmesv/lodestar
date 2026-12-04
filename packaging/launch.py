"""Serve the extracted Lodestar package on this computer and open it in a browser."""

import argparse
import csv
from http.client import HTTPException
import json
import sqlite3
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

import cv_import
import linkedin_import
import interview_feedback
import interview_prep
from local_ai import (
    CLARIFY_ROUTE, MAX_REQUEST_BYTES, RANK_ROUTE, ROUTE, rank_evidence, suggest_questions, suggest_sources,
    validate_clarification, validate_reviewed_sources, validate_sources,
)

from setup_runtime import SETUP_ROUTE, begin_model_download, setup_status

from workspace_db import (
    MAX_WORKSPACE_BYTES, WORKSPACE_ROUTES, WorkspaceDatabase, default_workspace_path,
    validate_workspace_update,
)

LOCAL_AI_ROUTES = {
    ROUTE: (validate_sources, suggest_sources),
    interview_feedback.ROUTE: (interview_feedback.validate_request, interview_feedback.rate_answer),
    interview_prep.ROUTE: (interview_prep.validate_request, interview_prep.prepare_interview),
    CLARIFY_ROUTE: (validate_clarification, suggest_questions),
    RANK_ROUTE: (validate_reviewed_sources, rank_evidence),
    cv_import.ROUTE: (cv_import.validate_request, cv_import.suggest_cv),
}

HOST = "127.0.0.1"
DEFAULT_PORT = 8000


class WorkspaceHandler(SimpleHTTPRequestHandler):
    """Serve the packaged app without a directory index."""

    def parse_request(self):
        """Accept only requests addressed to this launcher's local origin."""
        if not super().parse_request():
            return False
        port = self.server.server_port
        allowed = {f"localhost:{port}", f"{HOST}:{port}"}
        if self.headers.get("Host", "").lower() not in allowed:
            self.send_error(403, "Use the local Lodestar address shown in the launcher")
            return False
        return True

    def end_headers(self):
        """Tell browsers to use the declared content type and keep local URLs private."""
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def json_reply(self, status, payload):
        """Return local AI responses without caching source selections."""
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path in WORKSPACE_ROUTES:
            self.handle_workspace()
        elif self.path == SETUP_ROUTE:
            self.json_reply(200, setup_status())
        elif self.path == ROUTE:
            self.json_reply(200, {"available": True, "clarification": True, "evidenceRanking": True,
                                  "cvImport": True, "linkedinImport": True, "interviewPrep": True})
        else:
            super().do_GET()

    def do_POST(self):
        """Restrict local imports and AI requests to the launcher's own browser origin."""
        if self.path in WORKSPACE_ROUTES:
            self.handle_workspace()
            return
        if self.path not in (SETUP_ROUTE, linkedin_import.ROUTE) and self.path not in LOCAL_AI_ROUTES:
            self.send_error(404)
            return
        origin = "http://" + self.headers["Host"].lower()
        if (self.headers.get("Origin") != origin or
                self.headers.get_content_type() != "application/json"):
            self.json_reply(403, {"error": "Open the local Lodestar workspace to use this feature."})
            return
        if self.path == linkedin_import.ROUTE:
            self.handle_linkedin_import()
            return
        validate, run_model = (validate_setup_request, lambda _: begin_model_download()) if self.path == SETUP_ROUTE else LOCAL_AI_ROUTES[self.path]
        try:
            length = int(self.headers.get("Content-Length", "0"))
            limit = cv_import.MAX_REQUEST_BYTES if self.path == cv_import.ROUTE else MAX_REQUEST_BYTES
            if not 0 < length <= limit:
                raise ValueError("The source review request is too large or empty.")
            data = validate(json.loads(self.rfile.read(length)))
        except (ValueError, UnicodeError):
            message = ("Choose a supported CV up to 2 MB or paste up to 12,000 characters."
                       if self.path == cv_import.ROUTE else "Check the vacancy and CV excerpts and try again.")
            self.json_reply(400, {"error": message})
            return
        try:
            result = run_model(data)
        except RuntimeError as error:
            self.json_reply(503, {"error": str(error)})
        except (HTTPException, OSError):
            self.json_reply(503, {"error": "Start Ollama on this computer and try again."})
        except (ValueError, TypeError, KeyError, AttributeError):
            self.json_reply(502, {"error": "The local AI returned an incomplete result. Try again or use the copy-and-paste prompt."})
        else:
            self.json_reply(200, result)

    def handle_linkedin_import(self):
        """Return local, read-only LinkedIn suggestions after the origin check."""
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= linkedin_import.MAX_REQUEST_BYTES:
                raise ValueError("LinkedIn import request is too large or empty.")
            files = linkedin_import.validate_request(json.loads(self.rfile.read(length)))
            result = linkedin_import.import_profile(files)
        except (ValueError, csv.Error, UnicodeError):
            self.json_reply(400, {"error": "Choose a readable LinkedIn ZIP or one of its supported profile and career CSV files."})
        else:
            self.json_reply(200, result)

    def handle_workspace(self):
        """Serve the fixed local workspace routes to the launcher browser only."""
        mode = WORKSPACE_ROUTES[self.path]
        if self.headers.get("X-Lodestar-Workspace") != "1":
            self.json_reply(403, {"error": "Open the local workspace from the launcher."})
            return
        database = self.server.workspace_database
        try:
            if self.command == "GET":
                self.json_reply(200, database.read(mode))
                return
            origin = "http://" + self.headers["Host"].lower()
            if (self.headers.get("Origin") != origin or
                    self.headers.get_content_type() != "application/json"):
                self.json_reply(403, {"error": "Save from the local Lodestar workspace."})
                return
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_WORKSPACE_BYTES:
                self.json_reply(413, {"error": "The workspace update is empty or too large."})
                return
            revision, workspace = validate_workspace_update(json.loads(self.rfile.read(length)))
            updated = database.write(mode, revision, workspace)
            if updated is None:
                self.json_reply(409, {"error": "A newer workspace version is already saved."})
            else:
                self.json_reply(200, {"revision": updated})
        except (ValueError, UnicodeError, OverflowError):
            self.json_reply(400, {"error": "The workspace update could not be read."})
        except sqlite3.Error:
            self.json_reply(503, {"error": "Lodestar could not access its local database."})

    def list_directory(self, path):
        self.send_error(404)
        return None


def validate_setup_request(data):
    """Accept an empty object, without model names, commands or file paths."""
    if data != {}:
        raise ValueError("Unexpected setup options")
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=DEFAULT_PORT)
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--workspace-db", type=Path, default=default_workspace_path())
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    if not (root / "index.html").is_file() or not (root / "client" / "index.html").is_file():
        parser.exit(1, "Extract the full Lodestar download before launching it.\n")
    handler = partial(WorkspaceHandler, directory=root)
    try:
        server = ThreadingHTTPServer((HOST, args.port), handler)
    except OSError:
        parser.exit(1, f"Could not start Lodestar on port {args.port}. Close any existing Lodestar window and its launcher, then try again.\n")
    with server:
        try:
            server.workspace_database = WorkspaceDatabase(args.workspace_db)
        except (OSError, sqlite3.Error, ValueError):
            parser.exit(1, "Could not open the Lodestar database. Check your user folder permissions and app version.\n")
        address = f"http://localhost:{server.server_port}/"
        print(f"Lodestar is running at {address} Keep this window open while you use it.", flush=True)
        if not args.no_browser:
            page = "" if setup_status()["phase"] == "ready" else "setup-local.html?launch=1"
            webbrowser.open(address + page)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

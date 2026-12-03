"""Serve the extracted Lodestar package on this computer and open it in a browser."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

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

    def list_directory(self, path):
        self.send_error(404)
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=DEFAULT_PORT)
    parser.add_argument("--no-browser", action="store_true")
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
        address = f"http://localhost:{server.server_port}/"
        print(f"Lodestar is running at {address} Keep this window open while you use it.", flush=True)
        if not args.no_browser:
            webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

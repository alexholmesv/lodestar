"""Build and serve a disposable personal edition for browser integration tests."""

from pathlib import Path
import signal
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
PORT = "41737"


def main():
    """Give the launcher a fresh database and remove it when the browser suite exits."""
    with TemporaryDirectory(prefix="lodestar-browser-") as directory:
        root = Path(directory)
        archive = root / "Lodestar.zip"
        subprocess.run([sys.executable, "-B", str(ROOT / "packaging/build.py"), str(archive)], check=True)
        with ZipFile(archive) as release:
            release.extractall(root)
        command = [sys.executable, "-B", str(root / "Lodestar/launch.py"), "--port", PORT,
                   "--no-browser", "--workspace-db", str(root / "fictional.sqlite3")]

        # Playwright terminates its web server after the tests. Let the context clean up the database.
        def stop(_signal, _frame):
            """Unwind the temporary workspace on a normal runner shutdown."""
            raise SystemExit(0)

        signal.signal(signal.SIGTERM, stop)
        with subprocess.Popen(command) as launcher:
            try:
                return launcher.wait()
            finally:
                if launcher.poll() is None:
                    launcher.terminate()


if __name__ == "__main__":
    sys.exit(main())

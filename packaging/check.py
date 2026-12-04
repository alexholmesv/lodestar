"""Build, extract and smoke-test the personal edition from a clean directory."""

import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from zipfile import ZipFile

from build import package


def main():
    with TemporaryDirectory() as work:
        root = Path(work)
        archive = root / "Lodestar.zip"
        package(archive)
        with ZipFile(archive) as release:
            assert release.testzip() is None
            assert not any(name.split("/")[1].startswith(".") for name in release.namelist())
            release.extractall(root)

        app = root / "Lodestar"
        with subprocess.Popen(
            [sys.executable, str(app / "launch.py"), "--port", "0", "--no-browser"],
            cwd=root, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
        ) as process:
            try:
                status = process.stdout.readline()
                assert "running at http://localhost:" in status, status or process.stderr.read()
                address = status.split()[4]
                for path, content in [("", b"Lodestar"), ("client/index.html", b"Opportunity"), ("client/workspace-storage.js", b"localStorage")]:
                    with urlopen(address + path, timeout=5) as response:
                        assert response.headers["X-Content-Type-Options"] == "nosniff"
                        assert content in response.read(), path
                try:
                    urlopen(address + "chrome-helper/", timeout=5)
                except HTTPError as error:
                    assert error.code == 404
                else:
                    raise AssertionError("Directory listing is available")
                try:
                    urlopen(Request(address, headers={"Host": "example.test"}), timeout=5)
                except HTTPError as error:
                    assert error.code == 403
                else:
                    raise AssertionError("The launcher accepted a non-local hostname")
                route = address + "api/local-ai/source-review"
                with urlopen(route, timeout=5) as response:
                    assert response.headers["Cache-Control"] == "no-store"
                    assert b'"available": true' in response.read()
                for endpoint in (route, address + "api/local-ai/clarify", address + "api/local-ai/rank-evidence"):
                    for headers, status in (
                        ({"Origin": "https://example.test", "Content-Type": "application/json"}, 403),
                        ({"Content-Type": "application/json"}, 403),
                        ({"Origin": address.rstrip("/"), "Content-Type": "application/json"}, 400),
                    ):
                        try:
                            urlopen(Request(endpoint, data=b'{}', headers=headers), timeout=5)
                        except HTTPError as error:
                            assert error.code == status
                        else:
                            raise AssertionError("Invalid local AI request was accepted")
            finally:
                process.terminate()


if __name__ == "__main__":
    main()

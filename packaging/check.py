"""Build, extract and smoke-test the personal edition from a clean directory."""

from io import BytesIO
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from zipfile import ZipFile

from build import package
from cv_import import suggest_cv, validate_request
from setup_runtime import MODEL, SETUP_ROUTE, download_model, setup_status, update_job
from unittest.mock import patch



def check_model_download():
    """Exercise progress, completion and failure without fetching a real model."""
    class FakeConnection:
        def __init__(self, *args, **kwargs):
            self.status = 200
            self.lines = iter([
                b'{"digest":"fake","completed":50,"total":100}\n',
                b'{"status":"success"}\n',
            ])

        def request(self, method, path, body, headers):
            assert (method, path) == ("POST", "/api/pull")
            assert MODEL in body and "insecure" not in body

        def getresponse(self):
            return self

        def readline(self, limit):
            return next(self.lines, b"")

        def close(self):
            pass

    with patch("setup_runtime.HTTPConnection", FakeConnection), patch(
        "setup_runtime.update_job", wraps=update_job
    ) as progress:
        download_model()
        assert progress.call_args_list[0].args == ("downloading", 50)
        assert progress.call_args_list[-1].args == ("idle",)
    class StoppedConnection(FakeConnection):
        def request(self, *args, **kwargs):
            raise OSError("Not running")

    with patch("setup_runtime.HTTPConnection", StoppedConnection):
        assert setup_status()["phase"] == "runtime"
    class FailedDownload(FakeConnection):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self.lines = iter([b'{"error":"fake interrupted download"}\n'])

    with patch("setup_runtime.HTTPConnection", FailedDownload), patch(
        "setup_runtime.update_job", wraps=update_job
    ) as progress:
        download_model()
        assert progress.call_args.args == ("failed",)
    update_job("idle")


def check_cv_import():
    """Verify Word extraction, source matching and date precision without Ollama."""
    word = BytesIO()
    with ZipFile(word, "w") as archive:
        archive.writestr("word/document.xml", """\
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:r><w:t>Fictional Alex</w:t></w:r></w:p>
<w:p><w:r><w:t>Delivery Lead · Example Studio · abril de 2022 – Present</w:t></w:r></w:p>
<w:p><w:r><w:t>BSc · Example University · 2015 – 2019</w:t></w:r></w:p>
</w:body></w:document>""")
    suggestions = {"profile": {"name": "Fictional Alex", "email": "made-up@example.test"},
                   "work": [{"title": "Delivery Lead", "employer": "Example Studio", "period": "April 2022 – Present",
                             "description": "Invented description"}],
                   "education": [{"institution": "Example University", "qualification": "BSc", "field": "BSc", "period": "2015 – 2019"}]}
    with patch("cv_import.call_local_model", return_value=suggestions) as model:
        imported = suggest_cv(("docx", word.getvalue()))
    assert model.call_args.args[0]["cv"].startswith("Fictional Alex\n")
    assert imported["profile"]["email"] == ""
    assert imported["history"]["work"] == [{"title": "Delivery Lead", "employer": "Example Studio",
                                           "start": "2022-04", "end": "", "description": ""}]
    assert imported["history"]["education"][0]["end"] == "2019"
    assert imported["history"]["education"][0]["field"] == ""
    assert validate_request({"kind": "text", "content": "  Fictional CV  "}) == ("text", "  Fictional CV  ")


def main():
    check_model_download()
    check_cv_import()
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
            [sys.executable, str(app / "launch.py"), "--port", "0", "--no-browser",
             "--workspace-db", str(root / "test-workspace.sqlite3")],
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
                with urlopen(address + SETUP_ROUTE.lstrip("/"), timeout=5) as response:
                    assert response.headers["Cache-Control"] == "no-store"
                    assert b'"phase"' in response.read()
                with urlopen(address + "setup-local.html", timeout=5) as response:
                    assert b"setup-model" in response.read()
                for endpoint in (route, address + "api/local-ai/clarify", address + "api/local-ai/rank-evidence",
                                 address + "api/local-ai/import-cv"):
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
                setup_url = address + SETUP_ROUTE.lstrip("/")
                for headers, body, status in (
                    ({"Origin": "https://example.test", "Content-Type": "application/json"}, b'{}', 403),
                    ({"Origin": address.rstrip("/"), "Content-Type": "application/json"}, b'{"model":"other"}', 400),
                ):
                    try:
                        urlopen(Request(setup_url, data=body, headers=headers), timeout=5)
                    except HTTPError as error:
                        assert error.code == status
                    else:
                        raise AssertionError("Invalid installer request was accepted")
                workspace_url = address + "api/local-workspace/custom"
                try:
                    urlopen(workspace_url, timeout=5)
                except HTTPError as error:
                    assert error.code == 403
                else:
                    raise AssertionError("The database accepted a request without the workspace header")
                read_headers = {"X-Lodestar-Workspace": "1"}
                write_headers = {**read_headers, "Origin": address.rstrip("/"),
                                 "Content-Type": "application/json"}
                with urlopen(Request(workspace_url, headers=read_headers), timeout=5) as response:
                    assert json.load(response) == {"revision": 0, "workspace": None}
                fixture = {"recruiters": [], "jobs": [{"id": "sample-job", "stage": "Interview"}],
                           "variants": [], "packs": []}
                payload = json.dumps({"revision": 0, "workspace": fixture}).encode()
                try:
                    urlopen(Request(workspace_url, data=payload,
                                    headers={**write_headers, "Origin": "https://example.test"}), timeout=5)
                except HTTPError as error:
                    assert error.code == 403
                else:
                    raise AssertionError("The database accepted a cross-origin update")
                with urlopen(Request(workspace_url, data=payload, headers=write_headers), timeout=5) as response:
                    assert json.load(response) == {"revision": 1}
                try:
                    urlopen(Request(workspace_url, data=payload, headers=write_headers), timeout=5)
                except HTTPError as error:
                    assert error.code == 409
                else:
                    raise AssertionError("A stale workspace write replaced the saved data")
                with urlopen(Request(workspace_url, headers=read_headers), timeout=5) as response:
                    assert json.load(response) == {"revision": 1, "workspace": fixture}
                with urlopen(Request(address + "api/local-workspace/sample",
                                     headers=read_headers), timeout=5) as response:
                    assert json.load(response) == {"revision": 0, "workspace": None}
            finally:
                process.terminate()


if __name__ == "__main__":
    main()

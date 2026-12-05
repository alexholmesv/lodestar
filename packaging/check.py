"""Build, extract and smoke-test the personal edition from a clean directory."""

import argparse
from io import BytesIO
from base64 import b64encode
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from zipfile import ZipFile

from build import package
from cv_import import suggest_cv, validate_request
from interview_feedback import ROUTE as FEEDBACK_ROUTE, rate_answer, validate_request as validate_feedback
from interview_prep import ROUTE as INTERVIEW_ROUTE, prepare_interview, validate_request as validate_interview
from linkedin_import import import_profile as import_linkedin_profile
from linkedin_import import ROUTE as LINKEDIN_ROUTE, validate_request as validate_linkedin_request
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


def linkedin_fixture():
    """Produce example exports with multiline text, partial dates and unrelated files."""
    positions = ("Company Name,Title,Description,Location,Started On,Finished On\r\n"
                 'Example Studio,Delivery Lead,"Built launch plans,\r\ncoordinated releases.",Barcelona,May 2022,\r\n').encode()
    education = ("\ufeffSchool Name,Start Date,End Date,Notes,Degree Name,Activities\r\n"
                 "Example University,2016,2019,,BSc Computing,\r\n").encode()
    files = {
        "Positions.csv": positions, "Education.csv": education,
        "Profile.csv": ("First Name,Last Name,Headline,Summary,City,Public Profile URL,Address,Birth Date\n"
                        "Fictional,Alex,Delivery lead,Coordinated releases,Barcelona,"
                        "https://www.linkedin.com/in/fictional-alex,Private address,Private date\n").encode(),
        "Email Addresses.csv": b"Email Address,Confirmed,Primary\nold@example.test,Yes,No\nalex@example.test,Yes,Yes\n",
        "Phone Numbers.csv": b"Number,Type\n+1 202 555 0100,Mobile\n",
        "Skills.csv": b"Name\nProject delivery\nStakeholder engagement\n",
        "Languages.csv": b"Name,Proficiency\nSpanish,Native\n",
        "Certifications.csv": b"Name,Authority,License Number\nExample Certificate,Example Institute,Private identifier\n",
    }
    archive = BytesIO()
    with ZipFile(archive, "w") as package:
        for name, content in files.items():
            package.writestr("LinkedIn Export/" + name, content)
        package.writestr("Messages.csv", b"\x90\x91 unrelated data that must be ignored")
    payload = {"files": [{"name": "LinkedIn Export.zip", "content": b64encode(archive.getvalue()).decode()}]}
    return payload, files


def check_linkedin_import():
    """Verify equivalent archive and CSV results and rejection of unsupported data."""
    payload, files = linkedin_fixture()
    imported = import_linkedin_profile(validate_linkedin_request(payload))
    csv_payload = {"files": [{"name": name, "content": b64encode(content).decode()} for name, content in files.items()]}
    assert import_linkedin_profile(validate_linkedin_request(csv_payload)) == imported
    assert imported == {"profile": {"name": "Fictional Alex", "background": "Coordinated releases", "city": "Barcelona",
                                    "linkedin": "https://www.linkedin.com/in/fictional-alex", "email": "alex@example.test",
                                    "phone": "+1 202 555 0100", "skills": "Project delivery\nStakeholder engagement",
                                    "languages": "Spanish · Native", "certifications": "Example Certificate · Example Institute"},
                        "history": {
        "work": [{"title": "Delivery Lead", "employer": "Example Studio", "start": "2022-05", "end": "",
                  "description": "Built launch plans,\r\ncoordinated releases."}],
        "education": [{"institution": "Example University", "qualification": "BSc Computing",
                       "field": "", "start": "2016", "end": "2019"}],
    }}
    assert import_linkedin_profile({"profile.csv": b"First Name,Last Name\nFictional,Alex\n"}) == {
        "profile": {"name": "Fictional Alex"}, "history": {}}
    assert import_linkedin_profile({
        "profile.csv": b"First Name,Last Name\nFictional,Alex\n",
        "email addresses.csv": b"Email Address,Confirmed,Primary\nold@example.test,Yes,No\nunknown@example.test,No,Yes\n",
        "phone numbers.csv": b"Phone Number\n+1 202 555 0100\n+1 202 555 0101\n",
    })["profile"] == {"name": "Fictional Alex"}
    for bad_files in ({"education.csv": b"Email,First Name\nuser@example.test,Sample"},
                      {"export.zip": b"Not a ZIP"}):
        try:
            import_linkedin_profile(bad_files)
        except ValueError:
            pass
        else:
            raise AssertionError("An invalid LinkedIn file was accepted")
    return payload, imported


def check_interview_prep():
    """Only return the user's exact evidence even when the model selects an example."""
    data = validate_interview({
        "role": "Product Lead", "round": "Panel", "vacancy": "Align product and engineering.",
        "language": "Spanish", "examples": ["Coordiné tres entregas con ingeniería."],
    })
    suggestion = {"questionText": "¿Cómo alinearía a los equipos?", "coachingSentence": "Explique cómo acordaría las prioridades."}
    partial = {**suggestion, "questionText": "¿Cómo resolvería un bloqueo en"}
    with patch("interview_prep.call_local_model", side_effect=[[suggestion, partial], {"1": "1"}]) as model:
        questions = prepare_interview(data)["questions"]
        assert len(questions) == 1 and questions[0]["example"] == data["examples"][0]
        assert "examples" not in model.call_args_list[0].args[0]
    with patch("interview_prep.call_local_model", side_effect=[[suggestion], {"1": "unknown"}]):
        try:
            prepare_interview(data)
        except ValueError:
            pass
        else:
            raise AssertionError("An unconfirmed interview example was accepted")


def check_interview_feedback():
    """Calculate totals and reject model references to anything outside the user's answer."""
    data = validate_feedback({"question": "How did you handle a late scope change?", "answer": "I agreed a new scope. We shipped on time.",
                              "vacancy": "Lead software delivery.", "language": "English"})
    raw = {"addressesTopic": "1", "answersMainAsk": "1", "setsContext": "",
           "linksSteps": "", "statesOwnAction": "1", "explainsReasoning": "",
           "statesOutcome": "2", "makesItVerifiable": "2"}
    with patch("interview_feedback.call_local_model", return_value=raw):
        result = rate_answer(data)
        assert result["total"] == 5 and result["maximum"] == 8
        assert result["ratings"][-1]["evidence"]["statesOutcome"] == "We shipped on time."
    invalid = {**raw, "statesOutcome": "9"}
    with patch("interview_feedback.call_local_model", return_value=invalid):
        try:
            rate_answer(data)
        except ValueError:
            pass
        else:
            raise AssertionError("A rating cited an excerpt outside the answer")


def launcher_command(app, database):
    """Use the user-facing platform launcher with an isolated test database."""
    flags = ["--port", "0", "--no-browser", "--workspace-db", str(database)]
    if os.name == "nt":
        shell = subprocess.list2cmdline([os.environ.get("COMSPEC", "cmd.exe")])
        command = subprocess.list2cmdline([str(app / "Open Lodestar.cmd"), *flags])
        return f'{shell} /d /s /c "{command}"'
    return ["sh", str(app / "Open Lodestar.command"), *flags]


def stop_launcher(process):
    """Stop the Windows batch file and its Python child before cleaning test files."""
    if process.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(["taskkill", "/pid", str(process.pid), "/t", "/f"], capture_output=True, check=False)
    if process.poll() is None:
        process.terminate()


def check_replacement_install(root, release, expected):
    """Launch a separately extracted copy against the existing user database."""
    replacement = root / "replacement"
    with ZipFile(release) as archive:
        archive.extractall(replacement)
    with (root / "replacement.log").open("wb") as log, subprocess.Popen(
        launcher_command(replacement / "Lodestar", root / "test-workspace.sqlite3"),
        cwd=replacement, stdout=subprocess.PIPE, stderr=log, text=True,
    ) as process:
        try:
            status = process.stdout.readline()
            assert "running at http://localhost:" in status, status or "The replacement launcher did not start."
            address = status.split()[4]
            request = Request(address + "api/local-workspace/custom", headers={"X-Lodestar-Workspace": "1"})
            with urlopen(request, timeout=5) as response:
                assert json.load(response) == {"revision": 1, "workspace": expected}
        finally:
            stop_launcher(process)


def main(archive_path=None):
    """Run the smoke checks against a fresh build or the exact archive for release."""
    check_interview_feedback()
    check_interview_prep()
    check_model_download()
    check_cv_import()
    linkedin_payload, linkedin_expected = check_linkedin_import()
    with TemporaryDirectory() as work:
        root = Path(work)
        archive = archive_path or root / "Lodestar.zip"
        if archive_path is None:
            package(archive)
        with ZipFile(archive) as release:
            assert release.testzip() is None
            assert not any(name.split("/")[1].startswith(".") for name in release.namelist())
            assert release.getinfo("Lodestar/Open Lodestar.command").external_attr >> 16 & 0o111
            assert b"Python 3.10" in release.read("Lodestar/START HERE.txt")
            release.extractall(root)

        app = root / "Lodestar"
        log_path = root / "launcher.log"
        # Access logs must not fill a pipe while the parent waits for a response.
        with log_path.open("wb") as log, subprocess.Popen(
            launcher_command(app, root / "test-workspace.sqlite3"),
            cwd=root, stdout=subprocess.PIPE, stderr=log, text=True,
        ) as process:
            try:
                status = process.stdout.readline()
                assert "running at http://localhost:" in status, status or "The launcher did not start."
                address = status.split()[4]
                if os.name == "posix":
                    assert (root / "test-workspace.sqlite3").stat().st_mode & 0o077 == 0
                for path, content in [("", b"Lodestar"), ("client/index.html", b"Opportunity"), ("client/workspace-storage.js", b"localStorage")]:
                    with urlopen(address + path, timeout=5) as response:
                        assert response.headers["X-Content-Type-Options"] == "nosniff"
                        assert content in response.read(), path
                with urlopen(address + "client/lodestar-logo-dark.png", timeout=5) as response:
                    assert response.headers["Content-Type"] == "image/png"
                    assert response.read(8) == b"\x89PNG\r\n\x1a\n"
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
                linkedin_route = address + LINKEDIN_ROUTE.lstrip("/")
                for endpoint in (route, address + "api/local-ai/clarify", address + "api/local-ai/rank-evidence",
                                 address + "api/local-ai/import-cv", linkedin_route, address + INTERVIEW_ROUTE.lstrip("/"),
                                 address + FEEDBACK_ROUTE.lstrip("/")):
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
                            raise AssertionError("Invalid local import or AI request was accepted")
                request = Request(linkedin_route, data=json.dumps(linkedin_payload).encode(),
                                  headers={"Origin": address.rstrip("/"), "Content-Type": "application/json"})
                with urlopen(request, timeout=5) as response:
                    assert response.headers["Cache-Control"] == "no-store"
                    assert json.load(response) == linkedin_expected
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
                fixture = {
                    "recruiters": [{"id": "recruiter-1", "stage": "Contacted"}],
                    "jobs": [{"id": "sample-job", "stage": "Interview"}],
                    "variants": [{"id": "cv-1", "body": "Existing CV"}],
                    "packs": [{"id": "draft-1", "text": {"letter": "Existing letter"},
                               "reviews": {"letter": "Existing approval"}}],
                    "interviewRounds": [{"id": "round-1", "jobId": "sample-job", "name": "Panel"}],
                }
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
            except Exception:
                print(log_path.read_text(encoding="utf-8", errors="replace"), file=sys.stderr)
                raise
            finally:
                stop_launcher(process)

        check_replacement_install(root, archive, fixture)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Test an existing Lodestar ZIP.")
    main(parser.parse_args().archive)

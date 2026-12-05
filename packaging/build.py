"""Build the portable personal edition from an explicit set of source files."""

import argparse
from pathlib import Path
from stat import S_IFREG
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
APP_FILES = ("index.html", "client/lodestar-logo-dark.png")
ASSET_SUFFIXES = {".html", ".js", ".css"}
HELPER_SUFFIXES = ASSET_SUFFIXES | {".json", ".md"}
LAUNCH_FILES = ("launch.py", "local_ai.py", "interview_prep.py", "interview_feedback.py", "cv_import.py", "linkedin_import.py", "setup_runtime.py", "workspace_db.py",
                "setup-local.html", "setup-local.js", "Open Lodestar.command", "Open Lodestar.cmd", "START HERE.txt")


def package(output):
    """Create a deterministic ZIP without repository or workspace data."""
    files = {name: ROOT / name for name in APP_FILES}
    files.update({name: ROOT / "packaging" / name for name in LAUNCH_FILES})
    for folder, suffixes in [("client", ASSET_SUFFIXES), ("chrome-helper", HELPER_SUFFIXES)]:
        for path in (ROOT / folder).iterdir():
            if path.suffix in suffixes and path.is_file() and not path.is_symlink():
                files[path.relative_to(ROOT).as_posix()] = path

    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
        for name, path in sorted(files.items()):
            info = ZipInfo(f"Lodestar/{name}")
            info.create_system = 3
            mode = 0o755 if name.endswith(".command") else 0o644
            info.external_attr = (S_IFREG | mode) << 16
            archive.writestr(info, path.read_bytes(), compress_type=ZIP_DEFLATED)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    package(args.output)
    print(args.output)


if __name__ == "__main__":
    main()

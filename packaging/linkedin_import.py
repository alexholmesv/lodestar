"""Read only positions and education from a member-supplied LinkedIn export."""

import base64
import csv
from io import BytesIO, StringIO
import re
import unicodedata
from zipfile import BadZipFile, ZipFile
from zlib import error as DecompressionError

from cv_import import normalized_date

ROUTE = "/api/local-profile/import-linkedin"
MAX_ARCHIVE_BYTES = 10 * 1024 * 1024
MAX_CSV_BYTES = 512 * 1024
MAX_REQUEST_BYTES = (MAX_ARCHIVE_BYTES + 2) // 3 * 4 + 1024
MAX_ROWS = 25
CSV_KINDS = {"positions.csv": "work", "education.csv": "education"}
FIELDS = {
    "work": {
        "title": ("title", "job title", "cargo", "puesto"),
        "employer": ("company name", "company", "empresa", "nombre de la empresa"),
        "start": ("started on", "start date", "fecha de inicio"),
        "end": ("finished on", "end date", "fecha de finalizacion", "fecha de fin"),
        "description": ("description", "descripcion"),
    },
    "education": {
        "institution": ("school name", "school", "institution", "nombre del centro", "institucion", "centro educativo"),
        "qualification": ("degree name", "degree", "titulacion", "titulo"),
        "field": ("field of study", "field of study name", "especialidad", "campo de estudio"),
        "start": ("start date", "started on", "fecha de inicio"),
        "end": ("end date", "finished on", "fecha de finalizacion", "fecha de fin"),
    },
}
REQUIRED_COLUMNS = {"work": ("title", "employer"), "education": ("institution",)}


def archive_name(name):
    """Use only the final ZIP entry name for allowlist matching. No files are extracted."""
    return name.replace("\\", "/").rsplit("/", 1)[-1].casefold()


def validate_request(data):
    """Accept one ZIP or the one or two named CSV files from the browser."""
    if not isinstance(data, dict) or set(data) != {"files"} or not isinstance(files := data["files"], list):
        raise ValueError("Invalid LinkedIn import.")
    if not 1 <= len(files) <= 2:
        raise ValueError("Choose one archive or up to two CSVs.")
    decoded = {}
    for file in files:
        if not isinstance(file, dict) or set(file) != {"name", "content"} or not all(isinstance(v, str) for v in file.values()):
            raise ValueError("Invalid LinkedIn file.")
        name = archive_name(file["name"])
        is_zip = name.endswith(".zip") and len(files) == 1
        if (not is_zip and name not in CSV_KINDS) or name in decoded:
            raise ValueError("Unrecognised or repeated LinkedIn file.")
        content = base64.b64decode(file["content"], validate=True)
        if not 0 < len(content) <= (MAX_ARCHIVE_BYTES if is_zip else MAX_CSV_BYTES):
            raise ValueError("LinkedIn file size is outside the limit.")
        decoded[name] = content
    return decoded


def read_archive(data):
    """Read only allowed CSV entries and cap their decompressed size."""
    selected = {}
    try:
        with ZipFile(BytesIO(data)) as archive:
            for entry in archive.infolist():
                name = archive_name(entry.filename)
                if name not in CSV_KINDS or entry.is_dir():
                    continue
                if name in selected or entry.file_size > MAX_CSV_BYTES:
                    raise ValueError("Duplicate or oversized LinkedIn CSV.")
                with archive.open(entry) as csv_file:
                    selected[name] = csv_file.read(MAX_CSV_BYTES + 1)
                if len(selected[name]) > MAX_CSV_BYTES:
                    raise ValueError("Oversized LinkedIn CSV.")
    except (BadZipFile, DecompressionError, EOFError, NotImplementedError, OSError, RuntimeError) as error:
        raise ValueError("Unreadable LinkedIn ZIP.") from error
    return selected


def header_key(header):
    """Normalize export labels so translated accents and case do not change matching."""
    header = unicodedata.normalize("NFKD", header.strip().casefold())
    return " ".join("".join(char for char in header if not unicodedata.combining(char)).split())


def read_history(kind, data):
    """Map known CSV columns and preserve only values the original export provided."""
    document = StringIO(data.decode("utf-8-sig"), newline="")
    # LinkedIn archives use commas. Some spreadsheet applications resave them with semicolons.
    header = document.readline()
    document.seek(0)
    reader = csv.reader(document, delimiter=";" if header.count(";") > header.count(",") else ",", strict=True)
    headers = [header_key(value) for value in next(reader, [])]
    if not headers or len(set(headers)) != len(headers):
        raise ValueError("Unrecognised LinkedIn column headings.")
    fields = FIELDS[kind]
    columns = {key: next((headers.index(alias) for alias in aliases if alias in headers), None)
               for key, aliases in fields.items()}
    identity = REQUIRED_COLUMNS[kind]
    if any(columns[key] is None for key in identity):
        raise ValueError("The CSV is missing LinkedIn history columns.")

    records = []
    for row in reader:
        if not any(cell.strip() for cell in row):
            continue
        if len(row) != len(headers):
            raise ValueError("The CSV contains a malformed row.")
        record = {key: row[index].strip() if index is not None else "" for key, index in columns.items()}
        if not any(record[key] for key in identity):
            continue
        for field in ("start", "end"):
            raw = record[field]
            record[field] = normalized_date(re.sub(r"\s+", " ", raw))
        for key, value in record.items():
            if len(value) > (2000 if key == "description" else 160):
                raise ValueError("A LinkedIn field is too long to import.")
        records.append(record)
        if len(records) > MAX_ROWS:
            raise ValueError("Too many LinkedIn history entries.")
    return records


def import_history(files):
    """Return editable history to the browser. The launcher writes nothing to the workspace."""
    if len(files) == 1 and next(iter(files)).endswith(".zip"):
        files = read_archive(next(iter(files.values())))
    history = {CSV_KINDS[name]: read_history(CSV_KINDS[name], data) for name, data in files.items()}
    if not any(history.values()):
        raise ValueError("The export has no work or education entries.")
    return {"history": history}

"""Read application-related fields from a member-supplied LinkedIn export."""

import base64
import csv
from io import BytesIO, StringIO
import re
import unicodedata
from urllib.parse import urlsplit
from zipfile import BadZipFile, ZipFile
from zlib import error as DecompressionError

from cv_import import normalized_date

ROUTE = "/api/local-profile/import-linkedin"
MAX_ARCHIVE_BYTES = 10 * 1024 * 1024
MAX_CSV_BYTES = 512 * 1024
MAX_REQUEST_BYTES = (MAX_ARCHIVE_BYTES + 2) // 3 * 4 + 1024
MAX_ROWS = 25
CSV_KINDS = {
    "positions.csv": "work", "education.csv": "education", "profile.csv": "profile",
    "email addresses.csv": "email", "phone numbers.csv": "phone", "skills.csv": "skills",
    "languages.csv": "languages", "certifications.csv": "certifications",
}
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
    "profile": {
        "first": ("first name", "nombre"), "last": ("last name", "apellidos"),
        "name": ("full name", "name", "nombre completo"),
        "background": ("summary", "about", "extracto", "acerca de"), "headline": ("headline", "titular"),
        "city": ("city", "locality", "ciudad", "localidad"),
        "linkedin": ("public profile url", "linkedin profile url", "profile url", "linkedin url", "url del perfil"),
        "email": ("email address", "email", "correo electronico"),
        "phone": ("phone number", "phone", "telefono"),
    },
    "email": {
        "email": ("email address", "email", "direccion de correo electronico"),
        "primary": ("primary", "is primary", "principal"),
        "confirmed": ("confirmed", "verified", "confirmado"),
    },
    "phone": {"phone": ("phone number", "number", "telefono"), "primary": ("primary", "is primary", "principal")},
    "skills": {"name": ("name", "skill", "skill name", "aptitud", "nombre")},
    "languages": {"name": ("name", "language", "idioma", "nombre"), "detail": ("proficiency", "nivel", "competencia")},
    "certifications": {
        "name": ("name", "certification name", "certification", "nombre"),
        "detail": ("authority", "issuing organization", "issuer", "entidad emisora", "autoridad"),
    },
}
REQUIRED_COLUMNS = {"work": ("title", "employer"), "education": ("institution",)}
PROFILE_LIMITS = {"name": 120, "email": 254, "phone": 60, "city": 120, "linkedin": 300, "background": 3000,
                  "skills": 3000, "languages": 2000, "certifications": 2000}


def archive_name(name):
    """Use only the final ZIP entry name for allowlist matching. No files are extracted."""
    return name.replace("\\", "/").rsplit("/", 1)[-1].casefold()


def validate_request(data):
    """Accept one ZIP or the explicitly supported CSV files from the browser."""
    if not isinstance(data, dict) or set(data) != {"files"} or not isinstance(files := data["files"], list):
        raise ValueError("Invalid LinkedIn import.")
    if not 1 <= len(files) <= len(CSV_KINDS):
        raise ValueError("Choose one archive or supported CSV files.")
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


def read_rows(kind, data):
    """Yield only columns explicitly mapped for this export category."""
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
    if not any(index is not None for index in columns.values()) or any(
        columns[key] is None for key in REQUIRED_COLUMNS.get(kind, ())
    ):
        raise ValueError("The CSV is missing recognised LinkedIn columns.")
    for row in reader:
        if not any(cell.strip() for cell in row):
            continue
        if len(row) != len(headers):
            raise ValueError("The CSV contains a malformed row.")
        yield {key: row[index].strip() if index is not None else "" for key, index in columns.items()}


def read_history(kind, data):
    """Normalize known dates without increasing their precision."""
    records = []
    for record in read_rows(kind, data):
        if not any(record[key] for key in REQUIRED_COLUMNS[kind]):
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


def unique_contact(rows, field, *, require_primary=False):
    """Use a single primary value, or a single unambiguous phone if none is marked primary."""
    affirmative = {"yes", "true", "1", "si", "sí"}
    primary = {row[field] for row in rows if row[field] and row["primary"].casefold() in affirmative}
    values = primary if primary or require_primary else {row[field] for row in rows if row[field]}
    return next(iter(values)) if len(values) == 1 else ""


def profile_url(value):
    """Accept an HTTPS LinkedIn member URL supplied by the export."""
    try:
        url = urlsplit(value)
    except ValueError:
        return ""
    hostname = url.hostname or ""
    if (url.scheme == "https" and (hostname == "linkedin.com" or hostname.endswith(".linkedin.com"))
       and url.path.startswith(("/in/", "/pub/")) and url.path.rstrip("/") not in ("/in", "/pub")
       and url.username is None and not any(char.isspace() for char in value)):
        return value
    return ""


def profile_details(files):
    """Build application fields while excluding private profile columns and ambiguous contact values."""
    details = {}
    if "profile" in files:
        rows = list(read_rows("profile", files["profile"]))
        if len(rows) == 1:
            row = rows[0]
            details = {"name": row["name"] or " ".join(filter(None, (row["first"], row["last"]))),
                       "background": row["background"] or row["headline"], "city": row["city"],
                       "linkedin": profile_url(row["linkedin"]), "email": row["email"], "phone": row["phone"]}
    if "email" in files and not details.get("email"):
        rows = [row for row in read_rows("email", files["email"]) if row["confirmed"].casefold() not in {"no", "false", "0"}]
        details["email"] = unique_contact(rows, "email", require_primary=True)
    if "phone" in files and not details.get("phone"):
        details["phone"] = unique_contact(list(read_rows("phone", files["phone"])), "phone")
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", details.get("email", "")):
        details.pop("email", None)

    for kind in ("skills", "languages", "certifications"):
        if kind not in files:
            continue
        lines = (" · ".join(filter(None, (row["name"], row.get("detail"))))
                 for row in read_rows(kind, files[kind]) if row["name"])
        details[kind] = "\n".join(dict.fromkeys(lines))
    return {key: value for key, value in details.items() if value and len(value) <= PROFILE_LIMITS[key]}


def import_profile(files):
    """Return editable application data without writing to the workspace."""
    if len(files) == 1 and next(iter(files)).endswith(".zip"):
        files = read_archive(next(iter(files.values())))
    by_kind = {CSV_KINDS[name]: data for name, data in files.items()}
    history = {kind: read_history(kind, by_kind[kind]) for kind in REQUIRED_COLUMNS if kind in by_kind}
    profile = profile_details(by_kind)
    if not profile and not any(history.values()):
        raise ValueError("The export has no supported profile or career entries.")
    return {"profile": profile, "history": history}

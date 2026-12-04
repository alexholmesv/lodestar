"""Suggest CV source selections through the installed Ollama model on loopback."""

from http.client import HTTPConnection
import json

MODEL = "qwen3:4b-instruct"
ROUTE = "/api/local-ai/source-review"
MAX_REQUEST_BYTES = 65536
MAX_REPLY_BYTES = 131072
GROUPS = {"required": "vacancy", "optional": "vacancy", "heading": "evidence", "fact": "evidence"}


def validate_sources(data):
    """Bound the request and accept only numbered, non-empty source lines."""
    if not isinstance(data, dict) or set(data) != {"vacancy", "evidence"}:
        raise ValueError("Provide both a vacancy and CV evidence.")
    for key, limit in (("vacancy", 5000), ("evidence", 4000)):
        rows = data[key]
        if (not isinstance(rows, dict) or not 1 <= len(rows) <= 200 or
                not all(i.isascii() and i.isdigit() and i == str(int(i)) and 0 < int(i) <= limit
                        and isinstance(text, str) and text.strip() for i, text in rows.items()) or
                sum(map(len, rows.values())) > limit):
            raise ValueError("Use up to 200 non-empty lines per source.")
    return data


def suggest_sources(data):
    """Use a fixed IP, port, model, route and output schema."""
    properties = {}
    for source, rows in data.items():
        choices = ["ignore", *(kind for kind, group in GROUPS.items() if group == source)]
        properties[source] = {
            "type": "object", "required": list(rows), "additionalProperties": False,
            "properties": {i: {"type": "string", "enum": choices} for i in rows},
        }
    schema = {"type": "object", "required": list(data), "additionalProperties": False,
              "properties": properties}
    instructions = (
        "Classify each numbered source line exactly once. For the vacancy use required, "
        "optional or ignore. Mark the role title and section headings ignore. For CV "
        "evidence use heading for an employer or project title, fact for a confirmed "
        "experience or result, and ignore for everything else. Do not copy or rewrite "
        "text. Include each input number as a key under its source."
    )
    request = {"model": MODEL, "stream": False, "think": False, "format": schema,
               "options": {"temperature": 0, "num_ctx": 12288, "num_predict": 3072},
               "messages": [{"role": "system", "content": instructions},
                            {"role": "user", "content": json.dumps(data, ensure_ascii=False)}]}
    connection = HTTPConnection("127.0.0.1", 11434, timeout=60)
    try:
        connection.request("POST", "/api/chat", json.dumps(request).encode(),
                           {"Content-Type": "application/json"})
        response = connection.getresponse()
        if response.status == 404:
            raise RuntimeError(f"Install {MODEL} in Ollama, then try again.")
        if response.status != 200:
            raise RuntimeError("Ollama could not generate suggestions. Check that the local model is running.")
        raw = response.read(MAX_REPLY_BYTES + 1)
        if len(raw) > MAX_REPLY_BYTES:
            raise ValueError("Oversized model response")
        result = json.loads(raw)
        if result.get("done_reason") == "length":
            raise ValueError("Incomplete suggestions")
        selections = json.loads(result["message"]["content"])
        return group_selections(selections, data)
    finally:
        connection.close()


def group_selections(selections, data):
    """Check that the model classified each line once and convert to review IDs."""
    if not isinstance(selections, dict) or set(selections) != set(data):
        raise ValueError("Invalid suggestion groups")
    grouped = {kind: [] for kind in GROUPS}
    for source, rows in selections.items():
        if not isinstance(rows, dict) or set(rows) != set(data[source]):
            raise ValueError("Invalid source reference")
        for i, kind in rows.items():
            if kind == "ignore":
                continue
            if not isinstance(kind, str) or GROUPS.get(kind) != source:
                raise ValueError("Invalid source classification")
            grouped[kind].append(int(i))
    return grouped

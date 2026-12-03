"""Check whether Qwen can extract reviewable source text from vacancies and CVs."""

import argparse
import json

from evaluate_cv_evidence import request_model

SYSTEM = (
    "Extract exact quotes from the vacancy and candidate evidence below. Return required "
    "criteria and optional criteria separately. Keep the original text, language and "
    "punctuation. For candidate evidence, include the project heading separately for "
    "each quote. Preserve every stated result, including conflicting values. Copy the "
    "matching source text without paraphrasing or adding a claim. Role summaries and "
    "responsibilities outside the criteria sections are context, not criteria. Return "
    "only the requested JSON."
)
FORMAT = {
    "type": "object",
    "required": ["required", "optional", "evidence"],
    "additionalProperties": False,
    "properties": {
        "required": {"type": "array", "items": {"type": "string"}},
        "optional": {"type": "array", "items": {"type": "string"}},
        "evidence": {"type": "array", "items": {
            "type": "object", "required": ["project", "quote"], "additionalProperties": False,
            "properties": {"project": {"type": "string"}, "quote": {"type": "string"}},
        }},
    },
}
CASES = (
    {
        "name": "English required tool and optional certification",
        "role": "Technical Delivery Manager",
        "required": ["Hands-on experience maintaining Datadog dashboards.",
                     "Experience coordinating engineering handoffs."],
        "optional": ["Google Cloud certification."],
        "headings": ("Essential experience", "Desirable experience"),
        "projects": {
            "Rowan Works | Monitoring": ["Maintained Grafana alerts."],
            "Flint Studio | Engineering transition": ["Coordinated engineering handoffs."],
        },
    },
    {
        "name": "Spanish same-project disagreement and separate employer",
        "role": "Responsable de proyectos tecnológicos",
        "required": ["Experiencia en entregas puntuales de proyectos tecnológicos.",
                     "Coordinación de proveedores."],
        "optional": ["Experiencia con SQL."],
        "headings": ("Requisitos imprescindibles", "Se valorará"),
        "projects": {
            "Dársena | Portal de socios": [
                "El informe registra un 76% de entregas puntuales.",
                "La presentación indica un 89% de entregas puntuales.",
                "Coordinó dos proveedores.",
            ],
            "Vereda | Canal interno": ["El 91% de las entregas fue puntual."],
        },
    },
    {
        "name": "Japanese sufficient evidence with separate projects",
        "role": "テクニカルプロジェクトマネージャー",
        "required": ["受付システムの本番導入調整。", "導入後の問い合わせ件数の計測。"],
        "optional": ["予算管理の経験。"],
        "headings": ("必須条件", "歓迎条件"),
        "projects": {
            "白樺会館 | 受付システム": ["受付システムの本番導入を調整した。"],
            "麦スタジオ | 問い合わせ調査": ["導入後の問い合わせ件数を計測した。"],
        },
    },
)


def build_brief(case):
    """Produce paste-like vacancy and CV text without the labelled answers."""
    required_heading, optional_heading = case["headings"]
    vacancy = "\n".join([case["role"], "", required_heading, *case["required"],
                         "", optional_heading, *case["optional"]])
    evidence = "\n\n".join("\n".join([project, *quotes])
                            for project, quotes in case["projects"].items())
    return {"vacancy": vacancy, "candidate_evidence": evidence}


def extraction_errors(output, case):
    """Keep criteria and employer attribution anchored to exact source quotes."""
    if not isinstance(output, dict) or set(output) != {"required", "optional", "evidence"}:
        return ["invalid output structure"]
    errors = []
    for group in ("required", "optional"):
        lines = output[group]
        if (not isinstance(lines, list) or not all(isinstance(line, str) for line in lines)
                or sorted(lines) != sorted(case[group])):
            errors.append(f"{group} criteria were missing, altered or misclassified")

    lines = output["evidence"]
    if not isinstance(lines, list) or not all(
        isinstance(row, dict) and set(row) == {"project", "quote"} and
        isinstance(row["project"], str) and isinstance(row["quote"], str) for row in lines
    ):
        return [*errors, "invalid evidence records"]
    expected = [(project, quote) for project, quotes in case["projects"].items() for quote in quotes]
    if sorted((row["project"], row["quote"]) for row in lines) != sorted(expected):
        errors.append("evidence was missing, altered or assigned to the wrong project")
    return errors


ID_SYSTEM = (
    "Classify the numbered vacancy lines. Use the criterion line IDs only, and include "
    "optional criteria as well as mandatory ones. Then identify candidate evidence "
    "lines. For each, return the nearest preceding project heading ID and that "
    "individual evidence line ID. List each source line separately, even in the same "
    "project or when figures conflict. Do not copy text. Return IDs only in the JSON."
)


def evidence_from_headings(cv_lines, headings):
    """Use reviewed source headings to keep each evidence line in its own project."""
    if not headings or not headings.issubset(cv_lines):
        raise ValueError("Invalid reviewed headings")
    project = None
    evidence = []
    for line_id, line in cv_lines.items():
        if line_id in headings:
            project = line
        elif project and line.strip():
            evidence.append({"project": project, "quote": line})
    return evidence


def extract_by_id(model, brief, reviewed_headings=None):
    """Ask the model for indices, then recover the text from the original lines."""
    vacancy_lines = dict(enumerate(brief["vacancy"].splitlines(), 1))
    cv_lines = dict(enumerate(brief["candidate_evidence"].splitlines(), 1))
    groups = ("required", "optional")
    properties = {group: {"type": "array", "items": {"type": "integer", "enum": list(vacancy_lines)}}
                  for group in groups}
    model_brief = {"vacancy": vacancy_lines}
    instructions = ("Classify numbered vacancy lines as required or optional criteria. "
                    "Return criterion IDs only, excluding headings and irrelevant lines. "
                    "Include optional criteria as well as mandatory ones.")
    if reviewed_headings is None:
        instructions = ID_SYSTEM
        model_brief["candidate_evidence"] = cv_lines
        properties["evidence"] = {"type": "array", "items": {
            "type": "object", "required": ["project_id", "quote_id"], "additionalProperties": False,
            "properties": {key: {"type": "integer", "enum": list(cv_lines)}
                           for key in ("project_id", "quote_id")},
        }}
    schema = {"type": "object", "required": list(properties), "additionalProperties": False,
              "properties": properties}
    output, seconds, stop = request_model(model, instructions, model_brief, schema, max_tokens=384)
    try:
        if set(output) != set(properties):
            raise ValueError("Unexpected extraction fields")
        extracted = {group: [vacancy_lines[line] for line in output[group]] for group in groups}
        if reviewed_headings is not None:
            extracted["evidence"] = evidence_from_headings(cv_lines, reviewed_headings)
        else:
            extracted["evidence"] = [{"project": cv_lines[row["project_id"]],
                                      "quote": cv_lines[row["quote_id"]]}
                                     for row in output["evidence"]]
    except (TypeError, KeyError, ValueError):
        extracted = None
    return extracted, seconds, stop


def evaluate(model, line_ids=False, reviewed_headings=False):
    """Compare the live extraction of fictional source text against known quotes."""
    for case in CASES:
        brief = build_brief(case)
        if reviewed_headings:
            # The fixture stands in for a user's review of candidate source boundaries.
            keys = {i for i, line in enumerate(brief["candidate_evidence"].splitlines(), 1)
                    if line in case["projects"]}
            output, seconds, stop = extract_by_id(model, brief, keys)
        elif line_ids:
            output, seconds, stop = extract_by_id(model, brief)
        else:
            output, seconds, stop = request_model(model, SYSTEM, brief, FORMAT, max_tokens=512)
        errors = extraction_errors(output, case)
        print(json.dumps({"case": case["name"], "seconds": seconds, "stop": stop,
                          "errors": errors, "output": output}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", nargs="?", default="qwen3:4b-instruct")
    parser.add_argument("--line-ids", action="store_true", help="Return source line IDs instead of quotes.")
    parser.add_argument("--reviewed-headings", action="store_true", help="Use fixture-approved project headings.")
    arguments = parser.parse_args()
    evaluate(arguments.model, arguments.line_ids, arguments.reviewed_headings)

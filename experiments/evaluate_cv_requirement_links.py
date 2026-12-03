"""Prototype source-linked CV questions with fictional, structured evidence."""

import argparse
import json

from evaluate_cv_evidence import request_model

SYSTEM = (
    "Match each required job criterion to direct candidate evidence. Return an object "
    "whose keys are the supplied requirement IDs and whose values are lists of evidence IDs. "
    "Use an empty list when no direct evidence exists. Similar tools are different tools. "
    "Keep results from different projects separate. Do not write questions or drafts."
)


def match_schema(requirements, evidence):
    """Provide one explicit output slot per required criterion."""
    return {
        "type": "object",
        "required": list(requirements),
        "additionalProperties": False,
        "properties": {
            key: {"type": "array", "items": {"type": "string", "enum": list(evidence)}}
            for key in requirements
        },
    }


MESSAGES = {
    "English": ("What verified experience can you share for this requirement: {label}?",
                "Which figure is correct for {label} ({project}): {figures}?"),
    "Spanish": ("¿Qué experiencia puedes confirmar para este requisito: {label}?",
                "¿Cuál es la cifra correcta para {label} ({project}): {figures}?"),
    "Japanese": ("「{label}」について、確認できる経験を教えてください。",
                 "「{label}」（{project}）について、正しい数値を教えてください（{figures}）。"),
}
CASES = (
    {
        "name": "English optional skill and missing required tool",
        "language": "English",
        "requirements": {
            "monitoring": {"label": "Datadog dashboard maintenance", "required": True, "tool": "datadog"},
            "handoffs": {"label": "Coordinating engineering handoffs", "required": True},
            "cloud": {"label": "Google Cloud certification", "required": False},
        },
        "evidence": {
            "ops": {"text": "Maintained Grafana alerts at Rowan Works.", "tool": "grafana"},
            "handoff": {"text": "Coordinated engineering handoffs at Flint Studio."},
        },
        "expected": {"monitoring": []},
        "match_expectations": {"handoffs": ["handoff"]},
    },
    {
        "name": "Spanish conflicting figure scoped to one employer",
        "language": "Spanish",
        "requirements": {
            "metric": {"label": "entregas puntuales", "required": True,
                       "project": "Dársena · Portal de socios", "metric": "on_time"},
            "supplier": {"label": "Coordinación de proveedores", "required": True},
        },
        "evidence": {
            "board": {"text": "El informe de Dársena indica un 76% de entregas puntuales.",
                      "project": "Dársena · Portal de socios", "metric": "on_time", "value": "76%"},
            "slide": {"text": "La presentación de Dársena indica un 89% en el mismo portal.",
                      "project": "Dársena · Portal de socios", "metric": "on_time", "value": "89%"},
            "other": {"text": "En Vereda, el 91% de las entregas fue puntual.",
                      "project": "Vereda · Canal interno", "metric": "on_time", "value": "91%"},
            "vendors": {"text": "Coordinó dos proveedores en Dársena."},
        },
        "expected": {"metric": ["board", "slide"]},
        "match_expectations": {"supplier": ["vendors"]},
    },
    {
        "name": "Japanese sufficient evidence with separate results",
        "language": "Japanese",
        "requirements": {
            "deploy": {"label": "受付システムの本番導入調整", "required": True},
            "measure": {"label": "導入後の問い合わせ件数の計測", "required": True},
            "finance": {"label": "予算管理", "required": False},
        },
        "evidence": {
            "venue": {"text": "白樺会館で受付システムの本番導入を調整した。"},
            "support": {"text": "麦スタジオで導入後の問い合わせ件数を計測した。"},
        },
        "expected": {},
        "match_expectations": {"deploy": ["venue"], "measure": ["support"]},
    },
)


def approved_links(response, requirements, evidence):
    """Reject missing, duplicate or unknown identifiers before generating questions."""
    if not isinstance(response, dict) or set(response) != set(requirements):
        raise ValueError("Missing or unknown requirement identifiers")
    if any(not isinstance(ids, list) or not all(isinstance(item, str) for item in ids)
           or set(ids) - evidence.keys() or len(set(ids)) != len(ids)
           for ids in response.values()):
        raise ValueError("Invalid, unknown or duplicate evidence identifiers")
    return response


def scoped_evidence(requirement, ids, evidence):
    """Verify tool matches and gather all records for a known project metric."""
    if "metric" in requirement:
        fields = ("project", "metric")
        return [key for key, fact in evidence.items()
                if all(fact.get(field) == requirement[field] for field in fields)]
    if "tool" in requirement:
        return [key for key in ids if evidence[key].get("tool") == requirement["tool"]]
    return ids


def followups(case, links):
    """Render a question only for a missing requirement or a same-project conflict."""
    missing, conflicting = MESSAGES[case["language"]]
    questions = []
    for key, requirement in case["requirements"].items():
        if not requirement["required"]:
            continue
        ids = scoped_evidence(requirement, links[key], case["evidence"])
        values = list(dict.fromkeys(case["evidence"][item].get("value") for item in ids))
        if not ids:
            text = missing.format(label=requirement["label"])
        elif "metric" in requirement and len(values) > 1:
            text = conflicting.format(label=requirement["label"], project=requirement["project"],
                                      figures=" / ".join(values))
        else:
            continue
        questions.append({"requirement_id": key, "evidence_ids": ids, "question": text})
    return questions


def evaluate(model):
    """Compare rendered questions and evidence links with the expected fixture."""
    for case in CASES:
        brief = {"requirements": {key: item for key, item in case["requirements"].items()
                                  if item["required"]},
                 "evidence": case["evidence"]}
        schema = match_schema(**brief)
        output, seconds, _ = request_model(model, SYSTEM, brief, schema, max_tokens=384)
        try:
            links = approved_links(output, **brief)
            questions = followups(case, links)
            actual = {row["requirement_id"]: row["evidence_ids"] for row in questions}
            evidence_passed = all(set(links[key]) == set(ids)
                                  for key, ids in case["match_expectations"].items())
            result = "pass" if actual == case["expected"] and evidence_passed else "review"
        except ValueError:
            questions, result = [], "invalid match response"
        print(json.dumps({"case": case["name"], "result": result, "seconds": seconds,
                          "matches": output, "questions": questions}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", nargs="?", default="qwen3:4b-instruct")
    evaluate(parser.parse_args().model)

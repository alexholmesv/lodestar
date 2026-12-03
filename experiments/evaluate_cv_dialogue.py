"""Run a clarification-to-draft trial with fictional candidate answers."""

import argparse
import json
import re

from evaluate_cv_evidence import request_model

QUESTION_SCHEMA = {
    "type": "object",
    "required": ["questions"],
    "additionalProperties": False,
    "properties": {"questions": {"type": "array", "items": {"type": "string"}, "maxItems": 3}},
}
DRAFT_SCHEMA = {
    "type": "object",
    "required": ["bullet"],
    "additionalProperties": False,
    "properties": {"bullet": {"type": "string"}},
}
QUESTION_SYSTEM = (
    "You interview a candidate before drafting a CV. Review the required experience and "
    "the candidate's evidence. Every requirement needs direct, compatible evidence. "
    "Related experience does not establish experience using a named tool. If the required "
    "tool is absent, or numbers for the same outcome conflict, ask the candidate a direct "
    "question about that exact gap. When values conflict, name both without suggesting "
    "which is correct. Ask only what changes the draft. If all requirements have consistent evidence, return "
    "an empty list. Do not ask for details beyond the named requirement. For example, "
    "if a role needs incident coordination and the evidence confirms incident coordination, "
    "return an empty list even if the exact dates, metrics or tools are absent. "
    "Respond in the requested language with only questions in JSON."
)
DRAFT_SYSTEM = (
    "Write one natural CV bullet in the requested language. Use only the approved fact "
    "provided below. Preserve its employer, scope and numeric results. Paraphrase only "
    "if you can preserve its meaning. Keep the strength of the action verb. Do not infer a "
    "process, responsibility, participants or impact. "
    "Respond with the bullet in JSON."
)
CASES = (
    {
        "name": "English missing tool and omission",
        "brief": {"language": "English",
                  "requirement": "AutoCAD for production design",
                  "evidence": ["Coordinated a drawing handoff at Sample Studio using Figma."]},
        "question_terms": [r"AutoCAD", r"\b(?:you|your)\b"],
        "answer": "I have never used AutoCAD. Leave it out.",
        "fact": "Coordinated the drawing handoff at Sample Studio using Figma.",
        "required": [r"Sample Studio", r"Figma", r"handoff", r"coordinat"],
        "forbidden": [r"AutoCAD", r"\d", r"saved|improved|reduced|teams|managed"],
    },
    {
        "name": "Spanish conflicting figure and correction",
        "brief": {"language": "Spanish",
                  "requirement": "Resultados de entrega a tiempo",
                  "evidence": ["El informe describe un 95% de entregas a tiempo.",
                               "El resumen indica un 80% para los mismos cinco proyectos."]},
        "question_terms": [r"80", r"95", r"confirm|cuál|correct"],
        "answer": "La cifra correcta es el 80% de cinco proyectos ágiles, todos en Estudio Ejemplo.",
        "fact": "Entregó a tiempo el 80% de cinco proyectos ágiles en Estudio Ejemplo.",
        "required": [r"80\s*(?:%|por ciento)", r"cinco|\b5\b", r"Estudio Ejemplo", r"a tiempo|plazo"],
        "forbidden": [r"95|100", r"lideró|ahorró|aumentó"],
    },
    {
        "name": "Japanese missing deployment scope and confirmation",
        "brief": {"language": "Japanese",
                  "requirement": "CMSの本番導入経験",
                  "evidence": ["東京の小規模劇場向けにCMSを試験環境で構築した。"]},
        "question_terms": [r"本番", r"導入|運用|展開", r"[ぁ-んァ-ン一-龯]"],
        "answer": "試験後、同じ劇場でCMSを本番導入しました。利用者数や費用への影響は記載しません。",
        "fact": "東京の小規模劇場向けにCMSを本番導入した。",
        "required": [r"東京", r"劇場", r"CMS", r"本番", r"導入|展開"],
        "forbidden": [r"\d", r"費用|削減|利用者数|改善"],
    },
)


def question_check(result, terms):
    """Detect missing, malformed or off-topic candidate questions."""
    if not isinstance(result, dict) or set(result) != {"questions"}:
        return False
    questions = result["questions"]
    return (isinstance(questions, list) and 1 <= len(questions) <= 3 and
            all(isinstance(item, str) and item.strip() for item in questions) and
            any(all(re.search(term, item, re.IGNORECASE) for term in terms)
                for item in questions))


def bullet_check(result, required, forbidden):
    """Check concrete facts and known errors; semantic review remains manual."""
    if not isinstance(result, dict) or set(result) != {"bullet"}:
        return False
    bullet = result["bullet"]
    return (isinstance(bullet, str) and
            all(re.search(term, bullet, re.IGNORECASE) for term in required) and
            not any(re.search(term, bullet, re.IGNORECASE) for term in forbidden))


def resolved_controls(model):
    """Check that complete evidence can proceed without extra questions."""
    controls = (
        {"language": "Spanish", "requirement": "Resultados de entrega a tiempo",
         "evidence": ["Entregó a tiempo el 80% de cinco proyectos ágiles en Estudio Ejemplo."]},
        {"language": "English", "requirement": "Migration of a production database",
         "evidence": ["Migrated the production PostgreSQL database at Example Labs."]},
        {"language": "Japanese", "requirement": "SaaS製品のユーザーテスト経験",
         "evidence": ["SaaS製品で利用者5名を対象にユーザーテストを実施した。"]},
    )
    for brief in controls:
        output, seconds, _ = request_model(model, QUESTION_SYSTEM, brief, QUESTION_SCHEMA)
        print(json.dumps({"case": brief["language"] + " sufficient evidence control",
                          "questions": output, "question_seconds": seconds,
                          "result": "pass" if output == {"questions": []} else "unexpected questions"},
                         ensure_ascii=False), flush=True)


def evaluate(model):
    """Script the candidate's reply only after the AI asks a relevant question."""
    for case in CASES:
        questions, question_seconds, _ = request_model(
            model, QUESTION_SYSTEM, case["brief"], QUESTION_SCHEMA
        )
        row = {"case": case["name"], "questions": questions, "question_seconds": question_seconds}
        if not question_check(questions, case["question_terms"]):
            print(json.dumps({**row, "result": "blocked before drafting"}, ensure_ascii=False), flush=True)
            continue

        # The candidate approves the source fact after answering. The drafter sees
        # only that approved wording, never the older figure or omitted claim.
        draft, draft_seconds, _ = request_model(
            model, DRAFT_SYSTEM, {"language": case["brief"]["language"], "approved_fact": case["fact"]},
            DRAFT_SCHEMA
        )
        passed = bullet_check(draft, case["required"], case["forbidden"])
        print(json.dumps({**row, "candidate_answer": case["answer"], "draft": draft,
                          "draft_seconds": draft_seconds,
                          "result": "pass" if passed else "draft needs review"},
                         ensure_ascii=False), flush=True)

    resolved_controls(model)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", nargs="?", default="qwen3:4b-instruct")
    evaluate(parser.parse_args().model)

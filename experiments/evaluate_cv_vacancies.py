"""Evaluate fresh fictional vacancies and multi-employer CV drafts locally."""

import argparse
import json
import re

from evaluate_cv_dialogue import QUESTION_SCHEMA, QUESTION_SYSTEM, question_check
from evaluate_cv_evidence import request_model

DRAFT_SYSTEM = (
    "Write one CV bullet for each candidate-approved fact in the requested language. "
    "Order them by relevance to the vacancy. Return each fact's ID exactly once with its bullet. "
    "Preserve the employer, result, numerical value, attribution, and strength of the action verb. "
    "Treat the vacancy as context, not evidence. Do not copy requirements as experience. "
    "Do not add causes, benefits, participants, tools or methods absent from the source fact."
)
DRAFT_SCHEMA = {
    "type": "object",
    "required": ["bullets"],
    "additionalProperties": False,
    "properties": {"bullets": {"type": "array", "items": {
        "type": "object", "required": ["id", "text"], "additionalProperties": False,
        "properties": {"id": {"type": "string"}, "text": {"type": "string"}},
    }}},
}
CASES = (
    {
        "name": "English product and project outcomes",
        "language": "English",
        "vacancy": (
            "Product Manager, internal logistics platform. Own the discovery and quarterly roadmap for tools "
            "used by warehouse planners. Work with engineering and operations to prioritise pilot changes, "
            "agree acceptance criteria and turn support feedback into decisions. Hands-on Looker experience is "
            "required because the team maintains Looker dashboards. Experience presenting research to leadership "
            "is useful. The team values explicit trade-offs and measures success using adoption and support volume."
        ),
        "evidence": [
            "At Northline, helped prioritise the dispatch pilot backlog based on planner interviews.",
            "At Northline, the dispatch pilot reached 68% adoption in its first month.",
            "At Harbor Desk, coordinated the service triage pilot. The pilot reduced requests by 17%.",
            "At Cedar Labs, wrote acceptance criteria for two booking releases using Jira.",
        ],
        "question_terms": [r"Looker", r"\b(?:you|your)\b"],
        "answer": "I used Jira and internal reports. I have never used Looker. Omit it.",
        "omit": ["Looker"],
        "checks": [
            ([r"Northline", r"helped|supported|contributed", r"prioriti"], r"led|owned|\d"),
            ([r"Northline", r"68\s*%|68 percent", r"adoption"], r"17\s*%|Harbor Desk"),
            ([r"Harbor Desk", r"17\s*%|17 percent", r"requests"], r"68\s*%|Northline"),
            ([r"Cedar Labs", r"Jira", r"two|\b2\b", r"acceptance criteria"], r"led|owned"),
        ],
    },
    {
        "name": "Spanish conflicting figure and employer attribution",
        "language": "Spanish",
        "vacancy": (
            "Responsable de proyectos tecnológicos para una cooperativa de servicios. El puesto coordina "
            "integraciones entre operaciones y desarrollo, mantiene el registro de riesgos y prepara "
            "informes de entrega para dirección. Se valoran resultados cuantificados de puntualidad y "
            "experiencia negociando fechas con proveedores. SQL es deseable. Las entrevistas incluyen "
            "una explicación de cómo se obtuvo y verificó cada cifra."
        ),
        "evidence": [
            "En Cooperativa Faro, el registro de cierre dice 84% de entregas a tiempo; la presentación dice "
            "96% para los mismos seis proyectos.",
            "En Taller Sur, contribuyó a reducir un 12% las incidencias de integración.",
            "En Cooperativa Faro, mantuvo el registro de riesgos de dos integraciones.",
            "En Estudio Delta, coordinó la revisión de plazos con tres proveedores.",
        ],
        "question_terms": [r"84", r"96", r"confirm|cuál|correct"],
        "answer": "El dato validado es el 84% en Cooperativa Faro. El 96% era incorrecto.",
        "corrected_fact": "En Cooperativa Faro, el 84% de las entregas de seis proyectos se cerró a tiempo.",
        "omit": ["96%", "SQL"],
        "checks": [
            ([r"Cooperativa Faro", r"84\s*(?:%|por ciento)", r"seis|\b6\b", r"a tiempo|plazo"], r"Taller Sur"),
            ([r"Taller Sur", r"12\s*(?:%|por ciento)", r"contribu|particip"], r"84\s*%|Cooperativa Faro"),
            ([r"Cooperativa Faro", r"riesgos", r"dos|\b2\b"], r"redujo|lideró"),
            ([r"Estudio Delta", r"plazos", r"tres|\b3\b"], r"cerró acuerdos|negoció"),
        ],
    },
    {
        "name": "Japanese sufficient evidence with separate results",
        "language": "Japanese",
        "vacancy": (
            "音楽ホール向け業務システムの導入を担当するテクニカルプロジェクトマネージャー。"
            "必須経験は、予約システムの本番導入の調整、開発チームと現場スタッフの調整、"
            "および導入後の問い合わせ件数の計測です。初期導入から運用引き継ぎまでを担当し、"
            "経営層向けの進捗報告を行います。クラウド移行と予算管理の経験があれば歓迎します。"
        ),
        "evidence": [
            "青葉ホールの予約システムの本番導入を調整した。",
            "青葉ホールで開発チームと現場スタッフの調整を担当した。",
            "星野スタジオで問い合わせ件数を計測し、導入後の件数が15%減少したことを確認した。",
            "みなと企画で月次の進捗報告書を作成した。",
        ],
        "question_terms": None,
        "omit": ["クラウド移行", "予算管理"],
        "checks": [
            ([r"青葉ホール", r"予約システム", r"本番", r"調整"], r"15\s*%|星野"),
            ([r"青葉ホール", r"開発チーム", r"現場スタッフ", r"調整"], r"15\s*%|星野"),
            ([r"星野スタジオ", r"15\s*[％%]", r"問い合わせ", r"確認|計測"], r"青葉"),
            ([r"みなと企画", r"月次", r"進捗", r"報告"], r"経営層|15\s*%"),
        ],
    },
)


def draft_errors(result, case):
    """Report known omissions and attribution changes for manual review."""
    if not isinstance(result, dict) or set(result) != {"bullets"}:
        return ["invalid draft object"]
    bullets = result["bullets"]
    expected = {str(i): check for i, check in enumerate(case["checks"], 1)}
    if not isinstance(bullets, list) or not all(
        isinstance(row, dict) and set(row) == {"id", "text"} and
        isinstance(row["id"], str) and isinstance(row["text"], str) for row in bullets
    ):
        return ["invalid bullet records"]
    by_id = {row["id"]: row["text"] for row in bullets}
    if set(by_id) != set(expected) or len(bullets) != len(expected):
        return ["missing, unknown or duplicate fact ID"]

    errors = []
    for fact_id, (required, forbidden) in expected.items():
        bullet = by_id[fact_id]
        if not all(re.search(term, bullet, re.IGNORECASE) for term in required):
            errors.append(f"{fact_id}: missing or changed fact")
        if (re.search(forbidden, bullet, re.IGNORECASE) or
                any(term.casefold() in bullet.casefold() for term in case["omit"])):
            errors.append(f"{fact_id}: unsupported attribution, wording or omitted claim")
    return errors


def evaluate(model):
    """Run gate and draft checks separately when the clarification gate fails."""
    for case in CASES:
        brief = {key: case[key] for key in ("language", "vacancy", "evidence")}
        questions, question_seconds, _ = request_model(model, QUESTION_SYSTEM, brief, QUESTION_SCHEMA)
        terms = case["question_terms"]
        gate_passed = question_check(questions, terms) if terms else questions == {"questions": []}

        # Fixtures define the approved evidence. On a gate failure the draft is a
        # separate diagnostic run, never an example of a case cleared to proceed.
        facts = case["evidence"].copy()
        if "corrected_fact" in case:
            facts[0] = case["corrected_fact"]
        draft_brief = {"language": case["language"], "vacancy": case["vacancy"],
                       "approved_facts": {str(i): text for i, text in enumerate(facts, 1)}}
        draft, draft_seconds, _ = request_model(model, DRAFT_SYSTEM, draft_brief, DRAFT_SCHEMA, max_tokens=512)
        print(json.dumps({"case": case["name"], "gate_passed": gate_passed,
                          "questions": questions, "candidate_reply": case.get("answer"),
                          "question_seconds": question_seconds, "draft": draft,
                          "draft_seconds": draft_seconds, "draft_errors": draft_errors(draft, case)},
                         ensure_ascii=False), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", nargs="?", default="qwen3:4b-instruct")
    evaluate(parser.parse_args().model)

"""Test whether local drafts can retain the candidate's exact approved result."""

import json
import re

from evaluate_cv_evidence import request_model
from evaluate_cv_languages import FIELDS, FORMAT, uses_script, LANGUAGES

MODEL = "qwen3:4b-instruct"
FACT = "[[APPROVED_FACT]]"
APPROVED = {
    "French": "Le projet pilote d’Example Library a réduit de 18 % le temps d’attente médian.",
    "Portuguese": "O projeto-piloto da Example Library reduziu em 18% o tempo mediano de espera.",
    "Arabic": "خفض المشروع التجريبي في Example Library وقت الانتظار الوسيط بنسبة 18٪.",
}
SYSTEM = (
    "Write one short CV entry, one brief cover letter and one concise recruiter message "
    "in the requested language. Each must include the exact token [[APPROVED_FACT]] "
    "once, as its own sentence. It will be replaced later with an approved sentence in "
    "the requested language. Do not copy, translate, split or alter the token. Use "
    "only neutral context about the role. Do not add any experience, metric, date, "
    "employer or outcome. Return JSON with keys cv, letter and message."
)


def render_locked_drafts(output, fact):
    """Check marker placement and reject extra numbers before inserting source text."""
    if not isinstance(output, dict) or set(output) != set(FIELDS):
        raise ValueError("Invalid draft structure")
    drafts = {}
    for field in FIELDS:
        text = output[field]
        if not isinstance(text, str) or text.count(FACT) != 1:
            raise ValueError(f"{field}: missing or repeated fact marker")
        surrounding = text.replace(FACT, "")
        if re.search(r"\d|\[\[|\]\]", surrounding):
            raise ValueError(f"{field}: additional numbers or markers")
        drafts[field] = text.replace(FACT, fact).strip()
    return drafts


def rank_approved_facts(language, result_fact):
    """Let the model choose fact IDs while the app controls all inserted text."""
    facts = {
        "wait_time": result_fact,
        "reading_club": {"French": "A animé une séance du club de lecture.",
                         "Portuguese": "Facilitou uma sessão do clube de leitura.",
                         "Arabic": "نسّق جلسة لنادي القراءة."}[language],
    }
    schema = {"type": "object", "required": ["ids"], "additionalProperties": False,
              "properties": {"ids": {"type": "array", "maxItems": 1,
                                    "items": {"type": "string", "enum": list(facts)}}}}
    instructions = ("Choose the single approved fact most relevant to technical operations "
                    "improvement. Return its ID only. Do not write or translate evidence.")
    reply, _, _ = request_model(MODEL, instructions, {"approved_facts": facts}, schema)
    if not isinstance(reply, dict) or set(reply) != {"ids"} or reply["ids"] != ["wait_time"]:
        raise ValueError("Model did not select the expected fact")
    return facts[reply["ids"][0]]


def evaluate():
    """Run fictional localized facts through the model, then assemble them locally."""
    for language, fact in APPROVED.items():
        brief = {"language": language, "role": "Technical Project Manager"}
        output, seconds, stop = request_model(MODEL, SYSTEM, brief, FORMAT, max_tokens=650)
        try:
            drafts = render_locked_drafts(output, fact)
            if not all(uses_script(value, LANGUAGES[language][0]) for value in drafts.values()):
                raise ValueError("Review the writing language")
            result = "fact preserved"
        except ValueError as error:
            drafts, result = {}, str(error)
        try:
            ranked_fact = rank_approved_facts(language, fact)
            rank_result = "selected and inserted exact evidence"
        except ValueError as error:
            ranked_fact, rank_result = "", str(error)
        print(json.dumps({"language": language, "result": result, "drafts": drafts,
                          "rank_result": rank_result, "ranked_fact": ranked_fact,
                          "seconds": seconds, "stop": stop}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    evaluate()

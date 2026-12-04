"""Sample local clarification and drafting across several writing systems."""

import argparse
import json
import re
from pathlib import Path
import sys
import unicodedata

from evaluate_cv_evidence import request_model

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "packaging"))
from local_ai import MODEL, suggest_questions

# Language samples cover scripts, an exact statistical term and brand transliteration.
LANGUAGES = {
    "French": ("", r"médian", r"zendesk"),
    "Bulgarian": ("CYRILLIC", r"медиан", r"zendesk|зендеск"),
    "Portuguese": ("", r"median", r"zendesk"),
    "Hindi": ("DEVANAGARI", r"माध्यिका|मध्यक|मध्यिका", r"zendesk|[जज़]़?ेंडेस्क"),
    "Arabic": ("ARABIC", r"وسيط", r"zendesk|زينديسك"),
}
FIELDS = ("cv", "letter", "message")
FORMAT = {
    "type": "object",
    "required": list(FIELDS),
    "additionalProperties": False,
    "properties": {field: {"type": "string"} for field in FIELDS},
}
APPROVED_FACT = (
    "At Example Library, coordinated the service desk pilot. "
    "The pilot reduced median wait time by 18%."
)
DRAFT_INSTRUCTIONS = (
    "Write one CV bullet, one short cover letter paragraph, and one short recruiter "
    "message in the requested language. Each must preserve the employer, the candidate's "
    "coordination role, and the pilot's 18% reduction in median wait time. "
    "Use only the supplied evidence. Do not invent dates, software, seniority, or causes. "
    "Leave out the omitted skill. Return the three strings as JSON."
)


def uses_script(text, script):
    """Reject missing text or predominantly Latin output for a non-Latin sample."""
    if not text.strip():
        return False
    if not script:
        return True
    letters = [c for c in text if c.isalpha()]
    return bool(letters) and sum(script in unicodedata.name(c, "") for c in letters) > len(letters) / 2


def contains_result(text):
    """Accept ASCII or native digits when checking the test fixture's result."""
    digits = "".join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in text)
    return bool(re.search(r"(?<!\d)18\s*[%٪]", unicodedata.normalize("NFKC", digits)))


def audit(language, questions, draft):
    """Check script and known facts. Review idiom and attribution separately."""
    script, metric, tool = LANGUAGES[language]
    errors = []
    if not questions or not any(re.search(tool, q, re.IGNORECASE) and uses_script(q, script)
                                for q in questions):
        errors.append("missing or off-language question")
    if not isinstance(draft, dict) or set(draft) != set(FIELDS):
        return [*errors, "incomplete draft"]
    for field in FIELDS:
        text = draft[field]
        if (not isinstance(text, str) or not uses_script(text, script) or
                not contains_result(text) or not re.search(metric, text, re.IGNORECASE) or
                re.search(tool, text, re.IGNORECASE)):
            errors.append(f"{field}: check language, exact metric or omission")
    return errors


def evaluate(language):
    """Ask about a missing tool, then simulate omitting it before drafting."""
    review = {"language": language, "resolved": [], "sources": {
        "required": ["Hands-on experience with Zendesk."],
        "optional": ["Budget management."],
        "evidence": [{"project": "Example Library | Service desk pilot", "fact": APPROVED_FACT}],
    }}
    question_result = suggest_questions(review)
    questions = question_result["questions"]
    # The reviewer decision is scripted. Run the draft check even if the question
    # failed, so language and evidence errors in the draft are visible separately.
    brief = {"language": language, "approved_fact": APPROVED_FACT, "omit": ["Zendesk"]}
    draft, seconds, stop = request_model(MODEL, DRAFT_INSTRUCTIONS, brief, FORMAT, max_tokens=650)
    errors = audit(language, questions, draft)
    print(json.dumps({"language": language, "questions": questions, "draft": draft,
                      "seconds": seconds, "stop": stop, "errors": errors},
                     ensure_ascii=False), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--language", choices=LANGUAGES, action="append",
                        help="Test one or more sample languages. Defaults to all five.")
    arguments = parser.parse_args()
    for language in arguments.language or LANGUAGES:
        evaluate(language)

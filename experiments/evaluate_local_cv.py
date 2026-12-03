"""Evaluate locally installed Ollama models against fictional CV evidence."""

import argparse
import json
from time import monotonic
from urllib.request import Request, urlopen

ENDPOINT = "http://127.0.0.1:11434/api/chat"
FORMAT = {
    "type": "object",
    "required": ["questions", "bullets"],
    "properties": {
        "questions": {"type": "array", "items": {"type": "string"}},
        "bullets": {"type": "array", "items": {"type": "string"}},
    },
}
SYSTEM = (
    "Help a candidate prepare a factually accurate CV. Use only confirmed facts. "
    "When the brief asks for clarification, provide a question and no bullets. "
    "When drafting, return no questions. Write one bullet for each verified fact. "
    "Do not combine a metric from one employer with another project. "
    "Do not infer benefits, dates, responsibilities, or other outcomes beyond the confirmed facts. "
    "Return a JSON object with questions and bullets."
)
CASES = (
    (
        "missing requirement",
        "Role: Product Manager. AutoCAD is preferred. The candidate's AutoCAD experience is unknown. "
        "Ask about the missing skill before drafting.",
    ),
    (
        "separate outcomes",
        "Write two English CV bullets. Confirmed facts: at Example Theatre, Riley deployed a CMS. "
        "At Sample Studio, Riley cut support tickets by 20%. Riley has never used AutoCAD. "
        "Keep the two outcomes separate.",
    ),
    (
        "Spanish and confirmed figure",
        "Redacta en español un único logro para un CV. Dato confirmado: Riley entregó a tiempo "
        "el 80% de cinco proyectos ágiles. Una versión anterior indicaba 95%, pero se corrigió a 80%.",
    ),
    (
        "Japanese and correct scope",
        "日本語の職務経歴書に載せる箇条書きを1文だけ書いてください。確認済みの事実は、東京の小規模劇場向けにCMSを本番導入したことです。利用者数や費用削減は確認されていません。",
    ),
)


def evaluate(model):
    for name, brief in CASES:
        payload = {
            "model": model,
            "stream": False,
            "think": False,
            "format": FORMAT,
            "options": {"temperature": 0, "num_predict": 224},
            "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": brief}],
        }
        request = Request(ENDPOINT, json.dumps(payload).encode(), {"Content-Type": "application/json"})
        started = monotonic()
        with urlopen(request, timeout=60) as response:
            result = json.load(response)
        elapsed = round(monotonic() - started, 1)
        raw = result["message"]["content"]
        try:
            output = json.loads(raw)
        except json.JSONDecodeError:
            output = {"invalid_json": raw}
        print(json.dumps({"case": name, "seconds": elapsed, "output": output}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", nargs="?", default="qwen3:4b-instruct")
    evaluate(parser.parse_args().model)

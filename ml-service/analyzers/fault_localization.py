import re
from typing import Any


def localize_faults(code: str, errors: list[str]) -> list[dict]:
    lines = code.split("\n")
    scores: dict[int, dict] = {}

    for i in range(len(lines)):
        scores[i + 1] = {"line": i + 1, "score": 0, "reasons": []}

    for error in errors:
        for match in re.finditer(r":(\d+):", error):
            ln = int(match.group(1))
            if ln in scores:
                scores[ln]["score"] += 3
                scores[ln]["reasons"].append("error stack reference")

    keywords = ["return", "if", "for", "while", "throw", "else"]
    for i, line in enumerate(lines):
        ln = i + 1
        for kw in keywords:
            if kw in line:
                scores[ln]["score"] += 1
                scores[ln]["reasons"].append(f"contains {kw}")

    ranked = sorted(
        [v for v in scores.values() if v["score"] > 0],
        key=lambda x: x["score"],
        reverse=True,
    )[:10]

    return [
        {
            "line": r["line"],
            "score": r["score"],
            "severity": "high" if r["score"] >= 5 else "medium" if r["score"] >= 3 else "low",
            "reasons": list(set(r["reasons"])),
        }
        for r in ranked
    ]

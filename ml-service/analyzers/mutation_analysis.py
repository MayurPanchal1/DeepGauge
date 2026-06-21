from typing import Any


def analyze_mutations(original_results: list[dict], mutant_results: list[dict]) -> dict:
    killed = 0
    details = []

    for i, (orig, mut) in enumerate(zip(original_results, mutant_results)):
        diff = (
            orig.get("passed") != mut.get("passed")
            or orig.get("error") != mut.get("error")
            or str(orig.get("output")) != str(mut.get("output"))
        )
        if diff:
            killed += 1
        details.append({"index": i, "killed": diff})

    total = len(details)
    return {
        "killed": killed,
        "survived": total - killed,
        "score": killed / total if total else 1.0,
        "details": details,
    }

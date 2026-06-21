import math
from collections import Counter
from typing import Any

import numpy as np
from scipy.stats import entropy as scipy_entropy


def compute_behavioral_diversity(outputs: list[Any]) -> dict:
    serialized = [str(o) for o in outputs]
    counts = Counter(serialized)
    total = len(serialized)
    unique = len(counts)

    if total == 0:
        return {"uniqueOutputs": 0, "ratio": 0, "entropy": 0, "lowDiversity": True}

    probs = np.array([c / total for c in counts.values()])
    ent = float(scipy_entropy(probs, base=2))
    max_ent = math.log2(total) if total > 1 else 1
    normalized = ent / max_ent if max_ent > 0 else 0

    return {
        "uniqueOutputs": unique,
        "ratio": unique / total,
        "entropy": normalized,
        "lowDiversity": (unique / total) < 0.3,
        "source": "ml-service",
    }

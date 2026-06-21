function parseStackLines(errorMessage) {
  if (!errorMessage) return [];
  const lines = [];
  const regex = /:(\d+):(\d+)/g;
  let match;
  while ((match = regex.exec(errorMessage)) !== null) {
    lines.push(parseInt(match[1], 10));
  }
  return lines;
}

function rankLines(code, results, mutations) {
  const codeLines = code.split('\n');
  const lineScores = codeLines.map((_, i) => ({ line: i + 1, score: 0, reasons: [] }));

  results.filter((r) => !r.passed).forEach((r) => {
    const stackLines = parseStackLines(r.error);
    stackLines.forEach((ln) => {
      if (ln > 0 && ln <= lineScores.length) {
        lineScores[ln - 1].score += 3;
        lineScores[ln - 1].reasons.push('appeared in error stack');
      }
    });
  });

  if (mutations?.details) {
    mutations.details.filter((m) => !m.killed).forEach((m) => {
      const mutantLines = m.code.split('\n');
      mutantLines.forEach((line, i) => {
        if (codeLines[i] && line !== codeLines[i] && lineScores[i]) {
          lineScores[i].score += 2;
          lineScores[i].reasons.push(`surviving mutant: ${m.name}`);
        }
      });
    });
  }

  results.filter((r) => !r.passed).forEach(() => {
    codeLines.forEach((line, i) => {
      if (/return|if|for|while|throw/.test(line)) {
        lineScores[i].score += 1;
        if (!lineScores[i].reasons.includes('control flow near failure')) {
          lineScores[i].reasons.push('control flow near failure');
        }
      }
    });
  });

  return lineScores
    .filter((l) => l.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

async function callMlFaultLocalization(code, errorMessages) {
  const mlUrl = process.env.ML_SERVICE_URL;
  if (!mlUrl) return null;
  try {
    const res = await fetch(`${mlUrl}/analyze/fault-lines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, errors: errorMessages }),
    });
    if (res.ok) return await res.json();
  } catch {
    /* fallback */
  }
  return null;
}

export async function localizeFaults(code, results, mutations) {
  const errorMessages = results.filter((r) => !r.passed).map((r) => r.error).filter(Boolean);
  const localLines = rankLines(code, results, mutations);

  const mlResult = await callMlFaultLocalization(code, errorMessages);
  if (mlResult?.lines) {
    return mlResult.lines;
  }

  return localLines.map((l) => ({
    line: l.line,
    score: l.score,
    severity: l.score >= 5 ? 'high' : l.score >= 3 ? 'medium' : 'low',
    reasons: [...new Set(l.reasons)],
  }));
}

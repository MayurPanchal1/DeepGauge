import { getConfidenceFromAI } from './aiProvider.js';

const COVERAGE_BUCKETS = ['small', 'large', 'null_empty', 'boundary', 'invalid', 'normal', 'edge'];

function categorizeInput(input, category) {
  if (category === 'invalid') return 'invalid';
  if (category === 'boundary') return 'boundary';
  if (category === 'edge') return 'edge';
  if (category === 'null_empty' || input === null || input === undefined) return 'null_empty';
  if (category === 'large') return 'large';
  if (Array.isArray(input) && input.length > 10) return 'large';
  if (typeof input === 'string' && input.length > 20) return 'large';
  if (Array.isArray(input) && input.length <= 3) return 'small';
  return category || 'normal';
}

function computeInputCoverage(testCases) {
  const bucketCounts = {};
  COVERAGE_BUCKETS.forEach((b) => { bucketCounts[b] = 0; });

  testCases.forEach((tc) => {
    const bucket = categorizeInput(tc.input, tc.category);
    bucketCounts[bucket] = (bucketCounts[bucket] || 0) + 1;
  });

  const covered = COVERAGE_BUCKETS.filter((b) => bucketCounts[b] > 0);
  const score = (covered.length / COVERAGE_BUCKETS.length) * 100;

  return {
    buckets: COVERAGE_BUCKETS.map((b) => ({ name: b, count: bucketCounts[b] || 0, covered: (bucketCounts[b] || 0) > 0 })),
    coveredBuckets: covered.length,
    totalBuckets: COVERAGE_BUCKETS.length,
    score,
  };
}

function computeBehavioralDiversity(results) {
  if (!results || results.length === 0) {
    return { uniqueOutputs: 0, totalTests: 0, ratio: 0, entropy: 0, lowDiversity: true };
  }

  const outputCounts = {};
  results.forEach((r) => {
    const key = JSON.stringify(r.output);
    outputCounts[key] = (outputCounts[key] || 0) + 1;
  });

  const uniqueOutputs = Object.keys(outputCounts).length;
  const totalTests = results.length;
  const ratio = uniqueOutputs / totalTests;

  const probs = Object.values(outputCounts).map((c) => c / totalTests);
  const entropy = -probs.reduce((sum, p) => sum + (p > 0 ? p * Math.log2(p) : 0), 0);
  const maxEntropy = Math.log2(totalTests) || 1;
  const normalizedEntropy = entropy / maxEntropy;

  return {
    uniqueOutputs,
    totalTests,
    ratio,
    entropy: normalizedEntropy,
    lowDiversity: ratio < 0.3,
  };
}

function computePassFail(results) {
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  const passRate = results.length > 0 ? passed / results.length : 0;
  return { passed, failed, total: results.length, passRate };
}

function computeCategoryAccuracy(results) {
  const categories = {};
  results.forEach((r) => {
    const cat = r.category || 'normal';
    if (!categories[cat]) categories[cat] = { passed: 0, total: 0 };
    categories[cat].total++;
    if (r.passed) categories[cat].passed++;
  });

  return Object.entries(categories).map(([category, data]) => ({
    category,
    passRate: data.total > 0 ? data.passed / data.total : 0,
    passed: data.passed,
    total: data.total,
  }));
}

async function callMlBehavioral(results) {
  const mlUrl = process.env.ML_SERVICE_URL;
  if (!mlUrl) return null;
  try {
    const res = await fetch(`${mlUrl}/analyze/behavioral`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outputs: results.map((r) => r.output) }),
    });
    if (res.ok) return await res.json();
  } catch {
    /* use JS fallback */
  }
  return null;
}

export async function computeMetrics(session) {
  const { testCases, results, consistency, prompt, code, mutations } = session;

  const inputCoverage = computeInputCoverage(testCases);
  let behavioralDiversity = computeBehavioralDiversity(results);
  const mlBehavioral = await callMlBehavioral(results);
  if (mlBehavioral) {
    behavioralDiversity = { ...behavioralDiversity, ...mlBehavioral, source: 'ml-service' };
  }

  const passFail = computePassFail(results);
  const categoryAccuracy = computeCategoryAccuracy(results);
  const consistencyScore = consistency?.score ?? 100;

  const confidenceData = await getConfidenceFromAI(prompt, code, passFail.passRate);
  const confidence = confidenceData.confidence ?? 0.8;
  const reliabilityGap = confidence - passFail.passRate;

  const confidenceScatter = categoryAccuracy.map((ca) => ({
    category: ca.category,
    confidence,
    accuracy: ca.passRate,
    gap: confidence - ca.passRate,
  }));

  const insights = generateInsights({
    passFail,
    inputCoverage,
    behavioralDiversity,
    consistencyScore,
    confidence,
    reliabilityGap,
    mutations,
  });

  return {
    inputCoverage,
    behavioralDiversity,
    consistency: {
      score: consistencyScore,
      details: consistency?.results || [],
    },
    confidence: {
      score: confidence,
      reasoning: confidenceData.reasoning || '',
      reliabilityGap,
      scatter: confidenceScatter,
    },
    passFail,
    categoryAccuracy,
    mutationScore: mutations?.score ?? null,
    insights,
  };
}

function generateInsights({ passFail, inputCoverage, behavioralDiversity, consistencyScore, confidence, reliabilityGap, mutations }) {
  const insights = [];

  if (reliabilityGap > 0.15) {
    insights.push(`Pass rate ${(passFail.passRate * 100).toFixed(0)}% but AI confidence ${(confidence * 100).toFixed(0)}% → overconfidence detected`);
  }
  if (inputCoverage.score < 60) {
    insights.push(`Input coverage ${inputCoverage.score.toFixed(0)}% → edge cases may be untested`);
  }
  if (behavioralDiversity.lowDiversity) {
    insights.push('Low behavioral diversity → model may return trivial/constant outputs');
  }
  if (consistencyScore < 80) {
    insights.push(`Consistency ${consistencyScore.toFixed(0)}% → output instability detected across runs`);
  }
  if (passFail.passRate < 0.7) {
    insights.push(`Only ${(passFail.passRate * 100).toFixed(0)}% tests pass → AI-generated code is unreliable`);
  }
  if (mutations && mutations.score < 0.5) {
    insights.push(`Mutation score ${(mutations.score * 100).toFixed(0)}% → tests miss most injected faults`);
  }
  if (insights.length === 0) {
    insights.push('All metrics within acceptable ranges — but deeper analysis still recommended');
  }

  return insights;
}

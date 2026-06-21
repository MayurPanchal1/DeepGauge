import { generateTestsFromAI } from './aiProvider.js';
import { buildHeuristicTestCasesWithIds } from './heuristicTestCases.js';
import { v4 as uuidv4 } from 'uuid';

function normalizeTestCases(testCases) {
  return testCases.map((tc, i) => ({
    id: tc.id || uuidv4(),
    input: tc.input,
    category: tc.category || 'normal',
    description: tc.description || `Test case ${i + 1}`,
    expected: tc.expected !== undefined ? tc.expected : null,
  }));
}

export async function generateTests(prompt, code) {
  const { testCases: raw, warning } = await generateTestsFromAI(prompt, code);
  let testCases = raw;

  if (!Array.isArray(testCases) || testCases.length === 0) {
    testCases = buildHeuristicTestCasesWithIds(prompt);
  }

  return {
    testCases: normalizeTestCases(testCases),
    warning,
  };
}

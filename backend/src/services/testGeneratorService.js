import { generateTestsFromAI } from './aiProvider.js';
import { v4 as uuidv4 } from 'uuid';

function heuristicTests(prompt) {
  const lower = prompt.toLowerCase();
  const tests = [
    { id: uuidv4(), input: [1, 2, 3], category: 'normal', description: 'Standard input', expected: [3, 2, 1] },
    { id: uuidv4(), input: [], category: 'edge', description: 'Empty input', expected: [] },
    { id: uuidv4(), input: [1], category: 'boundary', description: 'Single element', expected: [1] },
    { id: uuidv4(), input: null, category: 'null_empty', description: 'Null input', expected: null },
    { id: uuidv4(), input: undefined, category: 'null_empty', description: 'Undefined input', expected: null },
    { id: uuidv4(), input: Array.from({ length: 20 }, (_, i) => i), category: 'large', description: 'Large input', expected: Array.from({ length: 20 }, (_, i) => 19 - i) },
    { id: uuidv4(), input: 'invalid', category: 'invalid', description: 'Invalid input type', expected: null },
    { id: uuidv4(), input: [-1, 0, 1], category: 'boundary', description: 'Boundary values', expected: [1, 0, -1] },
  ];

  if (lower.includes('sum') || lower.includes('add')) {
    return tests.map((t, i) => ({
      ...t,
      input: i < 3 ? [1, 2, 3] : t.input,
      expected: i < 3 ? 6 : t.expected,
    }));
  }

  return tests;
}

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
    testCases = heuristicTests(prompt);
  }

  return {
    testCases: normalizeTestCases(testCases),
    warning,
  };
}

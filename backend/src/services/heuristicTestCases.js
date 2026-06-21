import { v4 as uuidv4 } from 'uuid';

const BASE_INPUTS = [
  { input: [1, 2, 3], category: 'normal', description: 'Standard array' },
  { input: [], category: 'edge', description: 'Empty array' },
  { input: [1], category: 'boundary', description: 'Single element' },
  { input: null, category: 'null_empty', description: 'Null input' },
  { input: 'hello', category: 'normal', description: 'String input' },
  { input: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], category: 'large', description: 'Larger array' },
  { input: undefined, category: 'null_empty', description: 'Undefined input' },
  { input: 'not-an-array', category: 'invalid', description: 'Invalid input type' },
  { input: [-1, 0, 1], category: 'boundary', description: 'Boundary values' },
  { input: [1, 1, 1], category: 'edge', description: 'Duplicate elements' },
];

function detectTaskKind(prompt) {
  const lower = prompt.toLowerCase();
  if (/\b(max|maximum|largest|biggest|greatest)\b/.test(lower)) return 'max';
  if (/\b(min|minimum|smallest|least)\b/.test(lower)) return 'min';
  if (/\b(sum|add|total)\b/.test(lower)) return 'sum';
  if (/\bpalindrome\b/.test(lower)) return 'palindrome';
  if (/\breverse\b/.test(lower)) return 'reverse';
  return 'reverse';
}

function computeExpected(input, kind) {
  switch (kind) {
    case 'max':
      if (input === null || input === undefined) return null;
      if (!Array.isArray(input)) return null;
      if (input.length === 0) return null;
      return Math.max(...input);

    case 'min':
      if (input === null || input === undefined) return null;
      if (!Array.isArray(input)) return null;
      if (input.length === 0) return null;
      return Math.min(...input);

    case 'sum':
      if (input === null || input === undefined) return null;
      if (!Array.isArray(input)) return 0;
      return input.reduce((a, b) => a + b, 0);

    case 'palindrome':
      if (input === null || input === undefined) return null;
      if (typeof input === 'string') {
        const normalized = input.toLowerCase().replace(/[^a-z0-9]/g, '');
        return normalized === [...normalized].reverse().join('');
      }
      return null;

    case 'reverse':
    default:
      if (input === null || input === undefined) return null;
      if (Array.isArray(input)) return [...input].reverse();
      if (typeof input === 'string') return input.split('').reverse().join('');
      return input;
  }
}

export function buildHeuristicTestCases(prompt) {
  const kind = detectTaskKind(prompt);

  return BASE_INPUTS.map((tc, i) => {
    const category =
      tc.category === 'invalid' && kind !== 'reverse' ? 'normal' : tc.category;

    return {
      id: `t${i + 1}`,
      input: tc.input,
      category,
      description: tc.description,
      expected: computeExpected(tc.input, kind),
    };
  });
}

export function buildHeuristicTestCasesWithIds(prompt) {
  return buildHeuristicTestCases(prompt).map((tc) => ({
    ...tc,
    id: uuidv4(),
  }));
}

import { runTestSuite } from './executionService.js';

const MUTATION_OPS = [
  { name: 'arithmetic_flip', pattern: /\+/g, replacement: '-' },
  { name: 'comparison_weaken', pattern: /<=/g, replacement: '<' },
  { name: 'comparison_weaken2', pattern: />=/g, replacement: '>' },
  { name: 'boolean_flip', pattern: /\btrue\b/g, replacement: 'false' },
  { name: 'off_by_one', pattern: /return\s+(\w+)/g, replacement: 'return $1 + 1' },
  { name: 'slice_bug', pattern: /\.slice\(\)/g, replacement: '.slice(1)' },
];

function generateMutants(code) {
  const mutants = [];
  for (const op of MUTATION_OPS) {
    if (op.pattern.test(code)) {
      const mutantCode = code.replace(op.pattern, op.replacement);
      if (mutantCode !== code) {
        mutants.push({ id: op.name, name: op.name, code: mutantCode });
      }
      op.pattern.lastIndex = 0;
    }
  }
  return mutants.slice(0, 5);
}

function isMutantKilled(mutantResults, originalResults) {
  return mutantResults.some((mr, i) => {
    const orig = originalResults[i];
    if (!orig) return false;
    if (mr.passed !== orig.passed) return true;
    if (mr.error !== orig.error) return true;
    return JSON.stringify(mr.output) !== JSON.stringify(orig.output);
  });
}

export async function runMutationTesting(code, testCases, language = 'javascript') {
  const mutants = generateMutants(code);
  if (mutants.length === 0) {
    return { mutants: [], killed: 0, survived: 0, score: 1, details: [] };
  }

  const originalResults = await runTestSuite(code, testCases, language);
  const details = [];
  for (const mutant of mutants) {
    const mutantResults = await runTestSuite(mutant.code, testCases, language);
    const killed = isMutantKilled(mutantResults, originalResults);
    details.push({ ...mutant, killed, mutantResults });
  }

  const killed = details.filter((d) => d.killed).length;
  const survived = details.length - killed;
  const score = details.length > 0 ? killed / details.length : 1;

  return { mutants: details, killed, survived, score, details };
}

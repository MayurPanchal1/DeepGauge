import vm from 'vm';
import {
  runJavaTestSuite,
  runJavaConsistencyCheck,
} from './javaExecutionService.js';

const TIMEOUT_MS = 2000;

function serializeOutput(value) {
  if (value === undefined) return 'undefined';
  if (typeof value === 'function') return '[Function]';
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function deepEqual(a, b) {
  if (a == null && b == null) return true;
  return serializeOutput(a) === serializeOutput(b);
}

function buildHarness(code, input) {
  const inputJson = JSON.stringify(input);
  return `
    ${code}
    const fn = module.exports;
    const __input__ = ${inputJson};
    const __result__ = fn(__input__);
    __result__;
  `;
}

export function executeJavaScriptCode(code, input, expected, category) {
  const start = Date.now();
  try {
    const harness = buildHarness(code, input);
    const sandbox = { module: { exports: null }, exports: {} };
    sandbox.module.exports = sandbox.exports;

    const script = new vm.Script(harness);
    const result = script.runInNewContext(sandbox, {
      timeout: TIMEOUT_MS,
      displayErrors: true,
    });

    const durationMs = Date.now() - start;

    if (category === 'invalid') {
      return {
        passed: false,
        output: result,
        error: 'Expected error for invalid input but code accepted it',
        durationMs,
      };
    }

    const passed =
      expected !== undefined && expected !== null
        ? deepEqual(result, expected)
        : result !== undefined;

    return {
      passed,
      output: result,
      error: passed ? null : `Expected ${serializeOutput(expected)}, got ${serializeOutput(result)}`,
      durationMs,
    };
  } catch (err) {
    const durationMs = Date.now() - start;
    if (category === 'invalid') {
      return { passed: true, output: null, error: err.message, durationMs };
    }
    return { passed: false, output: null, error: err.message, durationMs };
  }
}

function runJsTestSuite(code, testCases) {
  return testCases.map((tc) => {
    const exec = executeJavaScriptCode(code, tc.input, tc.expected, tc.category);
    return {
      testId: tc.id,
      category: tc.category,
      description: tc.description,
      input: tc.input,
      expected: tc.expected,
      ...exec,
    };
  });
}

function runJsConsistencyCheck(code, testCases, runs = 3) {
  const consistencyResults = testCases.map((tc) => {
    const outputs = [];
    for (let i = 0; i < runs; i++) {
      const exec = executeJavaScriptCode(code, tc.input, tc.expected, tc.category);
      outputs.push(serializeOutput(exec.output));
    }
    const uniqueOutputs = new Set(outputs);
    return {
      testId: tc.id,
      description: tc.description,
      runs,
      outputs,
      consistent: uniqueOutputs.size === 1,
      variance: uniqueOutputs.size,
    };
  });

  const consistentCount = consistencyResults.filter((r) => r.consistent).length;
  const score = testCases.length > 0 ? (consistentCount / testCases.length) * 100 : 100;

  return { results: consistencyResults, score };
}

export async function runTestSuite(code, testCases, language = 'javascript') {
  if (language === 'java') {
    return runJavaTestSuite(code, testCases);
  }
  return runJsTestSuite(code, testCases);
}

export async function runConsistencyCheck(code, testCases, runs = 3, language = 'javascript') {
  if (language === 'java') {
    return runJavaConsistencyCheck(code, testCases, runs);
  }
  return runJsConsistencyCheck(code, testCases, runs);
}

import {
  runJavaTestSuite,
  runJavaConsistencyCheck,
} from './javaExecutionService.js';

export async function runTestSuite(code, testCases, language = 'java') {
  if (language === 'java') {
    return runJavaTestSuite(code, testCases);
  }
  throw new Error(`Unsupported language: ${language}`);
}

export async function runConsistencyCheck(code, testCases, runs = 3, language = 'java') {
  if (language === 'java') {
    return runJavaConsistencyCheck(code, testCases, runs);
  }
  throw new Error(`Unsupported language: ${language}`);
}

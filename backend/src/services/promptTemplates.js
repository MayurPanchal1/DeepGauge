const CODE_SYSTEM_PROMPT = `You are a code generation assistant. Generate ONLY valid JavaScript code.
Return a single function assigned to module.exports.
Use this exact format:
module.exports = function(input) {
  // implementation
};
Do NOT include markdown fences, explanations, or any text outside the code.
The function should accept a single input parameter and return the result.`;

const TEST_SYSTEM_PROMPT = `You are a test case generator. Return ONLY a JSON array of test cases.
Each test case must have: id (string), input (any JSON value), category (one of: normal, edge, invalid, boundary, null_empty, large), description (string), expected (the correct output for that input based on the ORIGINAL TASK).
Generate 8-12 diverse test cases covering normal, edge, boundary, and invalid inputs.
The "expected" values must match what the original task requires — NOT generic reverse-array answers unless the task is to reverse.
Return raw JSON only, no markdown fences.`;

const CONFIDENCE_SYSTEM_PROMPT = `You are evaluating AI-generated code reliability.
Return ONLY a JSON object: { "confidence": <number 0-1>, "reasoning": "<brief string>" }
No markdown fences.`;

export function buildCodePrompt(userPrompt) {
  return `${CODE_SYSTEM_PROMPT}\n\nTask: ${userPrompt}`;
}

export function buildTestPrompt(prompt, code) {
  return `${TEST_SYSTEM_PROMPT}\n\nOriginal task: ${prompt}\n\nGenerated JavaScript code:\n${code}`;
}

export function buildConfidencePrompt(prompt, code, passRate) {
  return `${CONFIDENCE_SYSTEM_PROMPT}\n\nTask: ${prompt}\n\nCode:\n${code}\n\nCurrent test pass rate: ${(passRate * 100).toFixed(1)}%`;
}

export function stripMarkdownFences(text) {
  if (!text) return '';
  let cleaned = text.trim();
  const fenceMatch = cleaned.match(/```(?:javascript|js|java|json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) cleaned = fenceMatch[1].trim();
  cleaned = cleaned.replace(/^```(?:javascript|js|java|json)?/i, '').replace(/```$/, '').trim();
  return cleaned;
}

export function normalizeJavaScriptCode(code) {
  let c = stripMarkdownFences(code);
  if (!c.includes('module.exports')) {
    c = `module.exports = function(input) {\n${c}\n};`;
  }
  return c.trim();
}

export function validateJavaScriptSyntax(code) {
  try {
    new Function(code.replace(/module\.exports\s*=\s*/, 'return '));
    return true;
  } catch {
    return false;
  }
}

export function parseJsonFromResponse(text) {
  const cleaned = stripMarkdownFences(text);
  try {
    return JSON.parse(cleaned);
  } catch {
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrayMatch) return JSON.parse(arrayMatch[0]);
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) return JSON.parse(objMatch[0]);
    throw new Error('Failed to parse JSON from AI response');
  }
}

export function getTargetLanguage() {
  return process.env.CODE_LANGUAGE || 'javascript';
}

export function normalizeJavaCode(code) {
  let c = stripMarkdownFences(code);
  c = c.replace(/^package\s+[\w.]+;\s*/gm, '');
  if (!c.includes('class Solution')) {
    c = `import java.util.*;

public class Solution {
    public static Object solve(Object input) {
        ${c}
    }
}`;
  }
  if (!c.includes('import java.util')) {
    c = `import java.util.*;\n\n${c}`;
  }
  return c.trim();
}

export function validateJavaSyntax(code) {
  return (
    /class\s+Solution\b/.test(code) &&
    /public\s+static\s+Object\s+solve\s*\(/.test(code)
  );
}

const JAVA_CODE_PROMPT = `You are a code generation assistant. Generate ONLY valid Java code.
Return a single public class named Solution with: public static Object solve(Object input)
Include java.util.* imports. No markdown fences.`;

export function buildCodePromptForLanguage(userPrompt, language = 'javascript') {
  if (language === 'java') {
    return `${JAVA_CODE_PROMPT}\n\nTask: ${userPrompt}`;
  }
  return buildCodePrompt(userPrompt);
}

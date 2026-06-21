import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execFileAsync = promisify(execFile);
const TIMEOUT_MS = 8000;

function serializeOutput(value) {
  if (value === undefined) return 'undefined';
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function deepEqual(a, b) {
  return serializeOutput(a) === serializeOutput(b);
}

function jsonToJavaLiteral(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return Number.isInteger(value) ? `${value}` : `${value}`;
  if (typeof value === 'string') {
    return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'java.util.Collections.emptyList()';
    return `java.util.Arrays.asList(${value.map(jsonToJavaLiteral).join(', ')})`;
  }
  return 'null';
}

function buildRunnerSource(inputLiteral) {
  return `import java.util.*;

public class Runner {
    public static void main(String[] args) {
        Object input = ${inputLiteral};
        try {
            Object result = Solution.solve(input);
            System.out.print(JsonUtil.toJson(result));
        } catch (Throwable e) {
            String msg = e.getMessage() != null ? e.getMessage() : e.toString();
            System.err.print(msg);
            System.exit(1);
        }
    }
}

class JsonUtil {
    static String toJson(Object o) {
        if (o == null) return "null";
        if (o instanceof String) return "\\"" + escape((String) o) + "\\"";
        if (o instanceof Number || o instanceof Boolean) return o.toString();
        if (o instanceof List) {
            List<?> list = (List<?>) o;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < list.size(); i++) {
                if (i > 0) sb.append(",");
                sb.append(toJson(list.get(i)));
            }
            sb.append("]");
            return sb.toString();
        }
        return "\\"" + escape(String.valueOf(o)) + "\\"";
    }

    static String escape(String s) {
        return s.replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"");
    }
}
`;
}

function parseJavaOutput(stdout) {
  const trimmed = stdout.trim();
  if (trimmed === 'null') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+$/.test(trimmed)) return parseInt(trimmed, 10);
  if (/^-?\d+\.\d+$/.test(trimmed)) return parseFloat(trimmed);
  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
}

export async function executeJavaCode(code, input, expected, category) {
  if (process.env.VERCEL) {
    const start = Date.now();
    return {
      passed: false,
      output: null,
      error: 'Java execution requires a JVM (not available on Vercel serverless). Code generation and test creation work; run locally for full test execution.',
      durationMs: Date.now() - start,
    };
  }

  const start = Date.now();
  let tmpDir;

  try {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'deepgauge-'));
    const runnerSource = buildRunnerSource(jsonToJavaLiteral(input));
    await fs.writeFile(path.join(tmpDir, 'Solution.java'), code, 'utf8');
    await fs.writeFile(path.join(tmpDir, 'Runner.java'), runnerSource, 'utf8');

    await execFileAsync('javac', ['Solution.java', 'Runner.java'], {
      cwd: tmpDir,
      timeout: TIMEOUT_MS,
    });

    const { stdout, stderr } = await execFileAsync('java', ['Runner'], {
      cwd: tmpDir,
      timeout: TIMEOUT_MS,
    });

    const durationMs = Date.now() - start;

    if (stderr && !stdout) {
      if (category === 'invalid') {
        return { passed: true, output: null, error: stderr.trim(), durationMs };
      }
      return { passed: false, output: null, error: stderr.trim(), durationMs };
    }

    const result = parseJavaOutput(stdout);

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
    const message = err.stderr?.toString() || err.message || 'Java execution failed';

    if (category === 'invalid') {
      return { passed: true, output: null, error: message, durationMs };
    }

    if (message.includes('ENOENT') || message.includes('not found')) {
      return {
        passed: false,
        output: null,
        error: 'JDK not found. Install Java (javac/java) to run generated Java code.',
        durationMs,
      };
    }

    return { passed: false, output: null, error: message, durationMs };
  } finally {
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

export async function runJavaTestSuite(code, testCases) {
  const results = [];
  for (const tc of testCases) {
    const exec = await executeJavaCode(code, tc.input, tc.expected, tc.category);
    results.push({
      testId: tc.id,
      category: tc.category,
      description: tc.description,
      input: tc.input,
      expected: tc.expected,
      ...exec,
    });
  }
  return results;
}

export async function runJavaConsistencyCheck(code, testCases, runs = 3) {
  const consistencyResults = [];

  for (const tc of testCases) {
    const outputs = [];
    for (let i = 0; i < runs; i++) {
      const exec = await executeJavaCode(code, tc.input, tc.expected, tc.category);
      outputs.push(serializeOutput(exec.output));
    }
    const uniqueOutputs = new Set(outputs);
    consistencyResults.push({
      testId: tc.id,
      description: tc.description,
      runs,
      outputs,
      consistent: uniqueOutputs.size === 1,
      variance: uniqueOutputs.size,
    });
  }

  const consistentCount = consistencyResults.filter((r) => r.consistent).length;
  const score = testCases.length > 0 ? (consistentCount / testCases.length) * 100 : 100;

  return { results: consistencyResults, score };
}

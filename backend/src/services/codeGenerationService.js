import { generateCodeFromAI } from './aiProvider.js';
import {
  normalizeJavaScriptCode,
  validateJavaScriptSyntax,
  normalizeJavaCode,
  validateJavaSyntax,
  getTargetLanguage,
} from './promptTemplates.js';

const JS_FALLBACK = `module.exports = function(input) {
  if (input === null || input === undefined) return null;
  if (Array.isArray(input)) return input.slice().reverse();
  if (typeof input === 'string') return input.split('').reverse().join('');
  return input;
};`;

const JAVA_FALLBACK = `import java.util.*;

public class Solution {
    public static Object solve(Object input) {
        if (input == null) return null;
        if (input instanceof List) {
            List<?> list = (List<?>) input;
            List<Object> reversed = new ArrayList<>();
            for (int i = list.size() - 1; i >= 0; i--) reversed.add(list.get(i));
            return reversed;
        }
        return input;
    }
}`;

export async function generateCode(prompt) {
  const language = getTargetLanguage();
  const { code: rawCode, provider, model, warning } = await generateCodeFromAI(prompt, language);

  let code = rawCode;
  if (language === 'java') {
    code = normalizeJavaCode(rawCode);
    if (!validateJavaSyntax(code)) code = JAVA_FALLBACK;
  } else {
    code = normalizeJavaScriptCode(rawCode);
    if (!validateJavaScriptSyntax(code)) code = JS_FALLBACK;
  }

  return { code, language, provider, model, warning };
}

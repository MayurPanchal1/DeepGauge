import { generateCodeFromAI } from './aiProvider.js';
import { normalizeJavaCode, validateJavaSyntax } from './promptTemplates.js';

const JAVA_FALLBACK = `import java.util.*;

public class Solution {
    public static Object solve(Object input) {
        if (input == null) return null;
        if (input instanceof List) {
            List<?> list = (List<?>) input;
            List<Object> reversed = new ArrayList<>();
            for (int i = list.size() - 1; i >= 0; i--) {
                reversed.add(list.get(i));
            }
            return reversed;
        }
        if (input instanceof String) {
            return new StringBuilder((String) input).reverse().toString();
        }
        return input;
    }
}`;

export async function generateCode(prompt) {
  const { code: rawCode, provider, model, warning } = await generateCodeFromAI(prompt);
  let code = normalizeJavaCode(rawCode);

  if (!validateJavaSyntax(code)) {
    code = JAVA_FALLBACK;
  }

  return {
    code,
    language: 'java',
    provider,
    model,
    warning,
  };
}

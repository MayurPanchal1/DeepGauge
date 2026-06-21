import { v4 as uuidv4 } from 'uuid';
import { createSession, getSession, updateSession } from '../store/sessionStore.js';
import { generateCode } from '../services/codeGenerationService.js';

export async function handleGenerateCode(req, res) {
  try {
    const { prompt, sessionId } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'prompt is required' });
    }

    let session = sessionId ? getSession(sessionId) : null;
    const id = session?.id || uuidv4();

    const { code, language, provider, model, warning } = await generateCode(prompt);

    if (session) {
      session = updateSession(id, { prompt, code, language, provider, model, testCases: [], results: [], metrics: null });
    } else {
      session = createSession({ id, prompt, code, language, provider, model });
    }

    res.json({ sessionId: id, code, language, provider, model, warning });
  } catch (err) {
    console.error('generate-code error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate code' });
  }
}

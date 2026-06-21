import { getSession, updateSession } from '../store/sessionStore.js';
import { generateTests } from '../services/testGeneratorService.js';

export async function handleGenerateTests(req, res) {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });

    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (!session.code) return res.status(400).json({ error: 'Generate code first' });

    const { testCases, warning } = await generateTests(session.prompt, session.code);
    updateSession(sessionId, { testCases, results: [], metrics: null });

    res.json({ testCases, warning });
  } catch (err) {
    console.error('generate-tests error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate tests' });
  }
}

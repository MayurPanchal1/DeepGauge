import { getSession, updateSession } from '../store/sessionStore.js';
import { runTestSuite, runConsistencyCheck } from '../services/executionService.js';
import { runMutationTesting } from '../services/mutationService.js';
import { localizeFaults } from '../services/faultLocalizationService.js';
import { computeMetrics } from '../services/metricsService.js';

export async function handleRunTests(req, res) {
  try {
    const { sessionId, consistencyRuns = 3, runMutations = true } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });

    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (!session.code) return res.status(400).json({ error: 'Generate code first' });
    if (!session.testCases?.length) return res.status(400).json({ error: 'Generate tests first' });

    const results = await runTestSuite(session.code, session.testCases, session.language || 'javascript');
    const consistency = await runConsistencyCheck(
      session.code,
      session.testCases,
      consistencyRuns,
      session.language || 'javascript',
    );

    let mutations = null;
    if (runMutations) {
      mutations = await runMutationTesting(session.code, session.testCases, session.language || 'javascript');
    }

    const faultLines = await localizeFaults(session.code, results, mutations);

    updateSession(sessionId, { results, consistency, mutations, faultLines });

    const metrics = await computeMetrics(getSession(sessionId));
    updateSession(sessionId, { metrics });

    res.json({ results, consistency, mutations, faultLines, metrics });
  } catch (err) {
    console.error('run-tests error:', err);
    res.status(500).json({ error: err.message || 'Failed to run tests' });
  }
}

export async function handleGetMetrics(req, res) {
  try {
    const { sessionId } = req.params;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    let metrics = session.metrics;
    if (!metrics && session.results?.length) {
      metrics = await computeMetrics(session);
      updateSession(sessionId, { metrics });
    }

    if (!metrics) return res.status(400).json({ error: 'Run tests first to compute metrics' });

    res.json({
      sessionId,
      prompt: session.prompt,
      language: session.language,
      provider: session.provider,
      model: session.model,
      metrics,
      results: session.results,
      testCases: session.testCases,
      faultLines: session.faultLines,
      mutations: session.mutations,
    });
  } catch (err) {
    console.error('metrics error:', err);
    res.status(500).json({ error: err.message || 'Failed to get metrics' });
  }
}

export async function handleMutate(req, res) {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });

    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (!session.code || !session.testCases?.length) {
      return res.status(400).json({ error: 'Need code and test cases' });
    }

    const mutations = await runMutationTesting(session.code, session.testCases, session.language || 'javascript');
    const faultLines = await localizeFaults(session.code, session.results || [], mutations);
    updateSession(sessionId, { mutations, faultLines });

    res.json({ mutations, faultLines });
  } catch (err) {
    console.error('mutate error:', err);
    res.status(500).json({ error: err.message || 'Failed to run mutation testing' });
  }
}

if (!globalThis.__deepgaugeSessions) {
  globalThis.__deepgaugeSessions = new Map();
}

const sessions = globalThis.__deepgaugeSessions;

export function createSession(data = {}) {
  const session = {
    prompt: '',
    code: '',
    language: 'javascript',
    provider: '',
    model: '',
    testCases: [],
    results: [],
    consistency: null,
    mutations: null,
    metrics: null,
    confidence: null,
    faultLines: [],
    createdAt: Date.now(),
    ...data,
  };
  sessions.set(session.id, session);
  return session;
}

export function getSession(sessionId) {
  return sessions.get(sessionId) || null;
}

export function updateSession(sessionId, updates) {
  const session = sessions.get(sessionId);
  if (!session) return null;
  Object.assign(session, updates);
  return session;
}

export function deleteSession(sessionId) {
  return sessions.delete(sessionId);
}

import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export async function generateCode(prompt, sessionId) {
  const { data } = await api.post('/generate-code', { prompt, sessionId });
  return data;
}

export async function generateTests(sessionId) {
  const { data } = await api.post('/generate-tests', { sessionId });
  return data;
}

export async function runTests(sessionId, consistencyRuns = 3) {
  const { data } = await api.post('/run-tests', { sessionId, consistencyRuns });
  return data;
}

export async function getMetrics(sessionId) {
  const { data } = await api.get(`/metrics/${sessionId}`);
  return data;
}

export async function runMutations(sessionId) {
  const { data } = await api.post('/mutate', { sessionId });
  return data;
}

export async function healthCheck() {
  const { data } = await api.get('/health');
  return data;
}

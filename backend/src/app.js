import './config.js';
import express from 'express';
import cors from 'cors';
import generateCodeRouter from './routes/generateCode.js';
import generateTestsRouter from './routes/generateTests.js';
import runTestsRouter from './routes/runTests.js';
import metricsRouter from './routes/metrics.js';
import mutateRouter from './routes/mutate.js';
import { getProviderInfo } from './services/aiProvider.js';

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
].filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.some((o) => origin === o || origin.endsWith('.vercel.app'))) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
}));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', ...getProviderInfo(), runtime: process.env.VERCEL ? 'vercel' : 'node' });
});

app.use('/api/generate-code', generateCodeRouter);
app.use('/api/generate-tests', generateTestsRouter);
app.use('/api/run-tests', runTestsRouter);
app.use('/api/metrics', metricsRouter);
app.use('/api/mutate', mutateRouter);

export default app;

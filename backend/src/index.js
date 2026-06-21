import app from './app.js';
import { getActiveProvider, getProviderInfo } from './services/aiProvider.js';

const PORT = process.env.PORT || 4000;

const server = app.listen(PORT, () => {
  console.log(`DeepGauge backend running on http://localhost:${PORT}`);
  console.log(`AI provider: ${getActiveProvider()} | model: ${getProviderInfo().model || 'n/a'}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other backend process first:`);
    console.error(`  PowerShell: Get-NetTCPConnection -LocalPort ${PORT} | Select OwningProcess`);
    console.error(`  Or run only one dev server: npm run dev`);
    process.exit(1);
  }
  throw err;
});

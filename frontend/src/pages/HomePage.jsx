import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography, Alert, Box, Button, Stack, CircularProgress } from '@mui/material';
import ScienceIcon from '@mui/icons-material/Science';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PromptInput from '../components/PromptInput';
import CodeDisplay from '../components/CodeDisplay';
import TestCaseTable from '../components/TestCaseTable';
import TestCaseGenerating from '../components/TestCaseGenerating';
import { useSession } from '../context/SessionContext';
import { generateCode, generateTests, runTests } from '../services/api';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    sessionId, setSessionId,
    prompt, setPrompt,
    code, setCode,
    language, setLanguage,
    provider, setProvider,
    model, setModel,
    testCases, setTestCases,
    setResults, setMetrics, setConsistency, setMutations, setFaultLines,
    loading, setLoading,
    error, setError,
  } = useSession();

  const [step, setStep] = useState('idle');
  const [warning, setWarning] = useState(null);
  const [testsJustGenerated, setTestsJustGenerated] = useState(false);

  const handleGenerateCode = async () => {
    setLoading(true);
    setError(null);
    setWarning(null);
    setTestsJustGenerated(false);
    setTestCases([]);
    setStep('generating');
    try {
      const data = await generateCode(prompt, sessionId);
      setSessionId(data.sessionId);
      setCode(data.code);
      setLanguage(data.language || 'javascript');
      setProvider(data.provider);
      setModel(data.model || '');
      if (data.warning) setWarning(data.warning);
      setStep('code');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTests = async () => {
    if (!sessionId) return;
    setLoading(true);
    setError(null);
    setTestsJustGenerated(false);
    setTestCases([]);
    setStep('tests');
    try {
      const data = await generateTests(sessionId);
      setTestCases(data.testCases);
      if (data.warning) setWarning(data.warning);
      setTestsJustGenerated(true);
      setStep('tests-done');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      setStep('code');
    } finally {
      setLoading(false);
    }
  };

  const handleRunTests = async () => {
    if (!sessionId) return;
    setLoading(true);
    setError(null);
    setStep('running');
    try {
      const data = await runTests(sessionId);
      setResults(data.results);
      setConsistency(data.consistency);
      setMutations(data.mutations);
      setFaultLines(data.faultLines || []);
      setMetrics(data.metrics);
      navigate('/results');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const generatingTests = loading && step === 'tests';

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        AI Code Reliability Testing
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Generate code with AI, create test cases, and evaluate reliability using DeepGauge-inspired metrics.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {provider === 'mock' && model === 'offline-fallback' && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Running in offline mock mode — no live AI provider is configured. Add{' '}
          <code>OPENROUTER_API_KEY</code> and <code>AI_PROVIDER=openrouter</code> in your Vercel
          project settings, then redeploy.
        </Alert>
      )}
      {warning && <Alert severity="warning" sx={{ mb: 2 }}>{warning}</Alert>}

      <PromptInput
        prompt={prompt}
        onChange={setPrompt}
        onSubmit={handleGenerateCode}
        loading={loading && step === 'generating'}
      />

      <CodeDisplay code={code} language={language} provider={provider} model={model} />

      {generatingTests && <TestCaseGenerating />}

      {!generatingTests && testCases.length > 0 && (
        <TestCaseTable testCases={testCases} animated={testsJustGenerated} />
      )}

      {code && (
        <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
          <Button
            variant="contained"
            color="secondary"
            startIcon={generatingTests ? <CircularProgress size={18} color="inherit" /> : <ScienceIcon />}
            onClick={handleGenerateTests}
            disabled={loading}
          >
            {generatingTests ? 'Generating Tests…' : 'Generate Tests'}
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={loading && step === 'running' ? <CircularProgress size={18} color="inherit" /> : <PlayArrowIcon />}
            onClick={handleRunTests}
            disabled={loading || step !== 'tests-done'}
          >
            Run Tests & Analyze
          </Button>
        </Stack>
      )}
    </Box>
  );
}

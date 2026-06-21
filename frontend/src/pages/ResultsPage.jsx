import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography, Alert, Box, Button, Paper, Chip, Stack } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import BugReportIcon from '@mui/icons-material/BugReport';
import TestCaseTable from '../components/TestCaseTable';
import ExecutionResults from '../components/ExecutionResults';
import CodeDisplay from '../components/CodeDisplay';
import { useSession } from '../context/SessionContext';
import { runMutations } from '../services/api';

export default function ResultsPage() {
  const navigate = useNavigate();
  const {
    sessionId, code, language, provider, model, testCases, results, mutations, faultLines,
    loading, setLoading, setMutations, setFaultLines, error, setError,
  } = useSession();

  useEffect(() => {
    if (!sessionId) navigate('/');
  }, [sessionId, navigate]);

  const handleMutate = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await runMutations(sessionId);
      setMutations(data.mutations);
      setFaultLines(data.faultLines || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!sessionId) return null;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Test Results
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!results?.length ? (
        <Alert severity="info">No results yet. Go to Home and run tests first.</Alert>
      ) : (
        <>
          <ExecutionResults results={results} />
          <TestCaseTable testCases={testCases} />
          <CodeDisplay code={code} language={language} provider={provider} model={model} faultLines={faultLines} />

          {mutations && (
            <Paper sx={{ p: 2, mt: 2 }}>
              <Typography variant="h6" gutterBottom>
                Mutation Testing
              </Typography>
              <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
                <Chip label={`Score: ${(mutations.score * 100).toFixed(0)}%`} color={mutations.score >= 0.5 ? 'success' : 'error'} />
                <Chip label={`Killed: ${mutations.killed}`} color="success" variant="outlined" />
                <Chip label={`Survived: ${mutations.survived}`} color="warning" variant="outlined" />
              </Stack>
              {mutations.details?.map((m) => (
                <Box key={m.id} sx={{ mb: 1, p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                  <Typography variant="body2">
                    <strong>{m.name}</strong> — {m.killed ? 'KILLED' : 'SURVIVED'}
                  </Typography>
                </Box>
              ))}
            </Paper>
          )}

          <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
            <Button
              variant="outlined"
              startIcon={<BugReportIcon />}
              onClick={handleMutate}
              disabled={loading}
            >
              Re-run Mutation Testing
            </Button>
            <Button
              variant="contained"
              startIcon={<DashboardIcon />}
              onClick={() => navigate('/dashboard')}
            >
              View Dashboard
            </Button>
          </Stack>
        </>
      )}
    </Box>
  );
}

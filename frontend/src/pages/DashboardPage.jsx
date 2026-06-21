import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Typography, Alert, Box, Grid, Paper, Stack, Chip } from '@mui/material';
import CoverageBarChart from '../components/charts/CoverageBarChart';
import PassFailPieChart from '../components/charts/PassFailPieChart';
import ConsistencyChart from '../components/charts/ConsistencyChart';
import ConfidenceScatter from '../components/charts/ConfidenceScatter';
import { useSession } from '../context/SessionContext';
import { getMetrics } from '../services/api';

function MetricCard({ label, value, color = 'primary' }) {
  return (
    <Paper sx={{ p: 2, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h4" color={`${color}.main`} sx={{ fontWeight: 700 }}>
        {value}
      </Typography>
    </Paper>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId, metrics: ctxMetrics, setMetrics, setProvider, setModel } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const metrics = ctxMetrics;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname, location.key]);

  useEffect(() => {
    if (!sessionId) {
      navigate('/');
      return;
    }
    if (!ctxMetrics) {
      setLoading(true);
      getMetrics(sessionId)
        .then((data) => {
          setMetrics(data.metrics);
          if (data.provider) setProvider(data.provider);
          if (data.model) setModel(data.model);
        })
        .catch((err) => setError(err.response?.data?.error || err.message))
        .finally(() => setLoading(false));
    }
  }, [sessionId, ctxMetrics, navigate, setMetrics, setProvider, setModel]);

  if (!sessionId) return null;

  if (loading) return <Alert severity="info">Loading metrics...</Alert>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!metrics) return <Alert severity="info">No metrics available. Run tests first.</Alert>;

  const { inputCoverage, behavioralDiversity, consistency, confidence, passFail, insights, mutationScore } = metrics;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Reliability Dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        DeepGauge-inspired metrics reveal gaps that traditional pass/fail testing misses.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={2.4}>
          <MetricCard label="Pass Rate" value={`${(passFail.passRate * 100).toFixed(0)}%`} color={passFail.passRate >= 0.7 ? 'success' : 'error'} />
        </Grid>
        <Grid item xs={6} md={2.4}>
          <MetricCard label="Input Coverage" value={`${inputCoverage.score.toFixed(0)}%`} color="info" />
        </Grid>
        <Grid item xs={6} md={2.4}>
          <MetricCard label="Diversity" value={`${(behavioralDiversity.ratio * 100).toFixed(0)}%`} color={behavioralDiversity.lowDiversity ? 'warning' : 'success'} />
        </Grid>
        <Grid item xs={6} md={2.4}>
          <MetricCard label="Consistency" value={`${consistency.score.toFixed(0)}%`} color={consistency.score >= 80 ? 'success' : 'warning'} />
        </Grid>
        <Grid item xs={6} md={2.4}>
          <MetricCard label="Reliability Gap" value={`${(confidence.reliabilityGap * 100).toFixed(0)}%`} color={confidence.reliabilityGap > 0.15 ? 'error' : 'success'} />
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <CoverageBarChart data={inputCoverage} />
        </Grid>
        <Grid item xs={12} md={6}>
          <PassFailPieChart data={passFail} />
        </Grid>
        <Grid item xs={12} md={6}>
          <ConsistencyChart data={consistency} />
        </Grid>
        <Grid item xs={12} md={6}>
          <ConfidenceScatter data={confidence} />
        </Grid>
      </Grid>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Research Insights
        </Typography>
        <Stack spacing={1}>
          {insights?.map((insight, i) => (
            <Chip key={i} label={insight} variant="outlined" sx={{ justifyContent: 'flex-start', height: 'auto', py: 1, '& .MuiChip-label': { whiteSpace: 'normal' } }} />
          ))}
        </Stack>
        {mutationScore !== null && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Mutation score: {(mutationScore * 100).toFixed(0)}% — {mutationScore < 0.5 ? 'tests are insufficient to catch faults' : 'tests catch most injected faults'}
          </Typography>
        )}
        {confidence.reasoning && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            AI confidence reasoning: {confidence.reasoning}
          </Typography>
        )}
      </Paper>
    </Box>
  );
}

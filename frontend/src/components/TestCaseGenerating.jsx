import { useEffect, useState } from 'react';
import {
  Paper,
  Typography,
  Box,
  LinearProgress,
  Skeleton,
  Stack,
  Chip,
} from '@mui/material';
import ScienceIcon from '@mui/icons-material/Science';

const STEPS = [
  'Analyzing generated code…',
  'Creating normal & edge cases…',
  'Adding boundary values…',
  'Generating invalid inputs…',
  'Finalizing test suite…',
];

export default function TestCaseGenerating() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((i) => (i + 1) % STEPS.length);
    }, 1400);
    return () => clearInterval(interval);
  }, []);

  return (
    <Paper
      sx={{
        p: 3,
        mt: 2,
        border: '1px solid',
        borderColor: 'secondary.dark',
        background: 'linear-gradient(135deg, rgba(124,77,255,0.08) 0%, rgba(79,195,247,0.05) 100%)',
        animation: 'pulseGlow 2s ease-in-out infinite',
        '@keyframes pulseGlow': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(124, 77, 255, 0.15)' },
          '50%': { boxShadow: '0 0 24px 4px rgba(124, 77, 255, 0.12)' },
        },
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Box
          sx={{
            display: 'flex',
            animation: 'spin 2s linear infinite',
            '@keyframes spin': {
              from: { transform: 'rotate(0deg)' },
              to: { transform: 'rotate(360deg)' },
            },
          }}
        >
          <ScienceIcon color="secondary" />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6">Generating Test Cases</Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            key={stepIndex}
            sx={{
              animation: 'stepFade 0.5s ease',
              '@keyframes stepFade': {
                from: { opacity: 0, transform: 'translateY(4px)' },
                to: { opacity: 1, transform: 'translateY(0)' },
              },
            }}
          >
            {STEPS[stepIndex]}
          </Typography>
        </Box>
        <Chip label="AI" size="small" color="secondary" variant="outlined" />
      </Stack>

      <LinearProgress
        color="secondary"
        sx={{
          mb: 3,
          height: 6,
          borderRadius: 3,
          '& .MuiLinearProgress-bar': {
            borderRadius: 3,
            animation: 'barShimmer 1.5s ease-in-out infinite',
          },
          '@keyframes barShimmer': {
            '0%': { opacity: 0.6 },
            '50%': { opacity: 1 },
            '100%': { opacity: 0.6 },
          },
        }}
      />

      <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5, display: 'block' }}>
        Preview
      </Typography>
      {[0, 1, 2, 3, 4].map((i) => (
        <Stack
          key={i}
          direction="row"
          spacing={2}
          sx={{
            mb: 1.5,
            animation: 'skeletonPulse 1.2s ease-in-out infinite',
            animationDelay: `${i * 0.15}s`,
            '@keyframes skeletonPulse': {
              '0%, 100%': { opacity: 0.45 },
              '50%': { opacity: 1 },
            },
          }}
        >
          <Skeleton variant="rounded" width={56} height={24} />
          <Skeleton variant="rounded" width={72} height={24} />
          <Skeleton variant="text" sx={{ flex: 1 }} height={24} />
          <Skeleton variant="text" width="20%" height={24} />
        </Stack>
      ))}
    </Paper>
  );
}

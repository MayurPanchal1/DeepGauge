import { useEffect, useState } from 'react';
import {
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Collapse,
  Stack,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const CATEGORY_COLORS = {
  normal: 'primary',
  edge: 'warning',
  invalid: 'error',
  boundary: 'secondary',
  null_empty: 'info',
  large: 'default',
};

export default function TestCaseTable({ testCases, animated = false }) {
  const [visible, setVisible] = useState(!animated);

  useEffect(() => {
    if (animated && testCases?.length) {
      setVisible(false);
      const timer = setTimeout(() => setVisible(true), 80);
      return () => clearTimeout(timer);
    }
    setVisible(true);
  }, [testCases, animated]);

  if (!testCases?.length) return null;

  return (
    <Collapse in={visible} timeout={500}>
      <Paper
        sx={{
          p: 2,
          mt: 2,
          overflow: 'hidden',
          animation: animated ? 'tableReveal 0.5s ease' : 'none',
          '@keyframes tableReveal': {
            from: { opacity: 0, transform: 'translateY(16px)' },
            to: { opacity: 1, transform: 'translateY(0)' },
          },
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <CheckCircleIcon color="success" sx={{ animation: animated ? 'popIn 0.4s ease' : 'none' }} />
          <Typography variant="h6">
            Test Cases ({testCases.length})
          </Typography>
          {animated && (
            <Chip
              label="Ready"
              size="small"
              color="success"
              sx={{
                animation: 'popIn 0.5s ease 0.3s both',
                '@keyframes popIn': {
                  from: { opacity: 0, transform: 'scale(0.8)' },
                  to: { opacity: 1, transform: 'scale(1)' },
                },
              }}
            />
          )}
        </Stack>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Input</TableCell>
                <TableCell>Expected</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {testCases.map((tc, index) => (
                <TableRow
                  key={tc.id}
                  sx={
                    animated
                      ? {
                          opacity: 0,
                          animation: 'rowSlideIn 0.45s ease forwards',
                          animationDelay: `${0.08 + index * 0.06}s`,
                          '@keyframes rowSlideIn': {
                            from: { opacity: 0, transform: 'translateX(-12px)' },
                            to: { opacity: 1, transform: 'translateX(0)' },
                          },
                        }
                      : undefined
                  }
                >
                  <TableCell>{tc.id.slice(0, 8)}</TableCell>
                  <TableCell>
                    <Chip label={tc.category} size="small" color={CATEGORY_COLORS[tc.category] || 'default'} />
                  </TableCell>
                  <TableCell>{tc.description}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    {JSON.stringify(tc.input)}
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    {tc.expected !== undefined ? JSON.stringify(tc.expected) : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Collapse>
  );
}

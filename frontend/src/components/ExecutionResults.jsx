import { Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';

export default function ExecutionResults({ results }) {
  if (!results?.length) return null;

  const passed = results.filter((r) => r.passed).length;

  return (
    <Paper sx={{ p: 2, mt: 2 }}>
      <Typography variant="h6" gutterBottom>
        Execution Results ({passed}/{results.length} passed)
      </Typography>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Status</TableCell>
              <TableCell>Test</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Output</TableCell>
              <TableCell>Error</TableCell>
              <TableCell>Time</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {results.map((r) => (
              <TableRow key={r.testId} sx={{ bgcolor: r.passed ? 'transparent' : 'error.dark', opacity: r.passed ? 1 : 0.9 }}>
                <TableCell>
                  {r.passed ? (
                    <CheckCircleIcon color="success" fontSize="small" />
                  ) : (
                    <CancelIcon color="error" fontSize="small" />
                  )}
                </TableCell>
                <TableCell>{r.description}</TableCell>
                <TableCell>
                  <Chip label={r.category} size="small" />
                </TableCell>
                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {JSON.stringify(r.output)}
                </TableCell>
                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'error.light' }}>
                  {r.error || '—'}
                </TableCell>
                <TableCell>{r.durationMs}ms</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}

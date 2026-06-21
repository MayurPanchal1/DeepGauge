import { Paper, Typography, Box, Tooltip, Chip, Stack } from '@mui/material';

const SEVERITY_COLORS = {
  high: '#f85149',
  medium: '#d29922',
  low: '#58a6ff',
};

export default function FaultHighlight({ code, faultLines = [], language = 'javascript', provider, model }) {
  const lines = code.split('\n');
  const faultMap = {};
  faultLines.forEach((f) => {
    faultMap[f.line] = f;
  });

  return (
    <Paper sx={{ p: 2, mt: 2 }}>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 1 }}>
        <Typography variant="h6">Generated Code (Fault Localization)</Typography>
        <Chip label={language.toUpperCase()} size="small" color="primary" variant="outlined" />
        {provider && <Chip label={`Provider: ${provider}`} size="small" variant="outlined" />}
        {model && <Chip label={`Model: ${model}`} size="small" color="secondary" />}
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Highlighted lines are suspected fault locations based on failures and mutation analysis.
      </Typography>
      <Box
        sx={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '0.85rem',
          bgcolor: '#0d1117',
          borderRadius: 1,
          overflow: 'auto',
          border: '1px solid #30363d',
        }}
      >
        {lines.map((line, i) => {
          const lineNum = i + 1;
          const fault = faultMap[lineNum];
          const bgColor = fault ? `${SEVERITY_COLORS[fault.severity] || '#d29922'}22` : 'transparent';
          const borderLeft = fault ? `3px solid ${SEVERITY_COLORS[fault.severity]}` : '3px solid transparent';

          const content = (
            <Box
              key={lineNum}
              sx={{
                display: 'flex',
                bgcolor: bgColor,
                borderLeft,
                '&:hover': { bgcolor: fault ? bgColor : '#ffffff08' },
              }}
            >
              <Box sx={{ width: 48, color: 'text.secondary', textAlign: 'right', pr: 2, pl: 1, userSelect: 'none', flexShrink: 0 }}>
                {lineNum}
              </Box>
              <Box sx={{ flex: 1, whiteSpace: 'pre' }}>{line || ' '}</Box>
            </Box>
          );

          if (fault) {
            return (
              <Tooltip key={lineNum} title={`Score: ${fault.score} — ${fault.reasons?.join(', ')}`} placement="right">
                {content}
              </Tooltip>
            );
          }
          return content;
        })}
      </Box>
    </Paper>
  );
}

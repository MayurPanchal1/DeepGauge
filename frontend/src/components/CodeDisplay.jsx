import { Paper, Typography, Box, Chip, Stack } from '@mui/material';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import FaultHighlight from './FaultHighlight';

export default function CodeDisplay({ code, language = 'javascript', provider, model, faultLines = [] }) {
  if (!code) return null;

  if (faultLines.length > 0) {
    return (
      <FaultHighlight
        code={code}
        faultLines={faultLines}
        language={language}
        provider={provider}
        model={model}
      />
    );
  }

  return (
    <Paper sx={{ p: 2, mt: 2 }}>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 1 }}>
        <Typography variant="h6">Generated Code</Typography>
        <Chip label={language.toUpperCase()} size="small" color="primary" variant="outlined" />
        {provider && <Chip label={`Provider: ${provider}`} size="small" variant="outlined" />}
        {model && <Chip label={`Model: ${model}`} size="small" color="secondary" />}
      </Stack>
      <Box sx={{ borderRadius: 1, overflow: 'hidden' }}>
        <SyntaxHighlighter
          language="javascript"
          style={vscDarkPlus}
          customStyle={{ margin: 0, fontSize: '0.85rem', fontFamily: '"JetBrains Mono", monospace' }}
        >
          {code}
        </SyntaxHighlighter>
      </Box>
    </Paper>
  );
}

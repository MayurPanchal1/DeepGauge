import { TextField, Button, Box, Paper, Typography } from '@mui/material';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';

const EXAMPLES = [
  'Reverse a linked list represented as an array',
  'Sum all numbers in an array',
  'Find the maximum element in an array',
  'Check if a string is a palindrome',
];

export default function PromptInput({ prompt, onChange, onSubmit, loading }) {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        AI Code Generation
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Enter a programming task. The AI will generate JavaScript code that runs on Vercel and locally.
      </Typography>
      <TextField
        fullWidth
        multiline
        minRows={3}
        label="Prompt"
        placeholder="e.g., reverse a linked list"
        value={prompt}
        onChange={(e) => onChange(e.target.value)}
        disabled={loading}
        sx={{ mb: 2 }}
      />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        {EXAMPLES.map((ex) => (
          <Button key={ex} size="small" variant="outlined" onClick={() => onChange(ex)} disabled={loading}>
            {ex.length > 35 ? `${ex.slice(0, 35)}...` : ex}
          </Button>
        ))}
      </Box>
      <Button
        variant="contained"
        startIcon={<AutoFixHighIcon />}
        onClick={onSubmit}
        disabled={loading || !prompt.trim()}
        size="large"
      >
        {loading ? 'Generating...' : 'Generate Code'}
      </Button>
    </Paper>
  );
}

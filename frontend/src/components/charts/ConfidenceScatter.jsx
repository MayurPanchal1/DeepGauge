import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ZAxis, Legend } from 'recharts';
import { Paper, Typography } from '@mui/material';

export default function ConfidenceScatter({ data }) {
  if (!data?.scatter?.length) return null;

  const chartData = data.scatter.map((d) => ({
    category: d.category,
    confidence: +(d.confidence * 100).toFixed(1),
    accuracy: +(d.accuracy * 100).toFixed(1),
    gap: +(d.gap * 100).toFixed(1),
  }));

  return (
    <Paper sx={{ p: 2, height: 320 }}>
      <Typography variant="h6" gutterBottom>
        Confidence vs Accuracy
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Reliability gap: {(data.reliabilityGap * 100).toFixed(1)}%
      </Typography>
      <ResponsiveContainer width="100%" height="80%">
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
          <XAxis type="number" dataKey="confidence" name="Confidence" unit="%" domain={[0, 100]} tick={{ fill: '#8b949e' }} />
          <YAxis type="number" dataKey="accuracy" name="Accuracy" unit="%" domain={[0, 100]} tick={{ fill: '#8b949e' }} />
          <ZAxis range={[80, 200]} />
          <Tooltip
            contentStyle={{
              background: '#161b22',
              border: '1px solid #30363d',
              borderRadius: 6,
              color: '#e6edf3',
            }}
            labelStyle={{ color: '#e6edf3' }}
            itemStyle={{ color: '#c9d1d9' }}
            formatter={(value, name) => [`${value}%`, name]}
          />
          <Legend wrapperStyle={{ color: '#8b949e' }} />
          <Scatter name="Categories" data={chartData} fill="#58a6ff" />
        </ScatterChart>
      </ResponsiveContainer>
    </Paper>
  );
}

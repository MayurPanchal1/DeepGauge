import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { Paper, Typography } from '@mui/material';

export default function CoverageBarChart({ data }) {
  if (!data?.buckets) return null;

  const chartData = data.buckets.map((b) => ({
    name: b.name,
    count: b.count,
    covered: b.covered ? 1 : 0,
  }));

  return (
    <Paper sx={{ p: 2, height: 320 }}>
      <Typography variant="h6" gutterBottom>
        Input Coverage ({data.score?.toFixed(0)}%)
      </Typography>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
          <XAxis dataKey="name" tick={{ fill: '#8b949e', fontSize: 11 }} />
          <YAxis tick={{ fill: '#8b949e' }} />
          <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #30363d' }} />
          <Legend />
          <Bar dataKey="count" fill="#4fc3f7" name="Test Count" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Paper>
  );
}

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Paper, Typography } from '@mui/material';

export default function ConsistencyChart({ data }) {
  if (!data?.details?.length) return null;

  const chartData = data.details.map((d, i) => ({
    name: `T${i + 1}`,
    variance: d.variance,
    consistent: d.consistent ? 1 : 0,
    description: d.description,
  }));

  return (
    <Paper sx={{ p: 2, height: 320 }}>
      <Typography variant="h6" gutterBottom>
        Consistency Across Runs ({data.score?.toFixed(0)}%)
      </Typography>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
          <XAxis dataKey="name" tick={{ fill: '#8b949e' }} />
          <YAxis tick={{ fill: '#8b949e' }} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: '#161b22', border: '1px solid #30363d' }}
            formatter={(value, name) => [value, name === 'variance' ? 'Unique Outputs' : name]}
            labelFormatter={(label) => {
              const item = chartData.find((d) => d.name === label);
              return item?.description || label;
            }}
          />
          <Bar dataKey="variance" fill="#7c4dff" name="Unique Outputs" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Paper>
  );
}

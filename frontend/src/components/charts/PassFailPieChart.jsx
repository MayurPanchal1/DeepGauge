import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { Paper, Typography } from '@mui/material';

const COLORS = ['#3fb950', '#f85149'];

export default function PassFailPieChart({ data }) {
  if (!data) return null;

  const chartData = [
    { name: 'Passed', value: data.passed },
    { name: 'Failed', value: data.failed },
  ];

  return (
    <Paper sx={{ p: 2, height: 320 }}>
      <Typography variant="h6" gutterBottom>
        Pass / Fail ({((data.passRate || 0) * 100).toFixed(0)}% pass rate)
      </Typography>
      <ResponsiveContainer width="100%" height="85%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={4}
            dataKey="value"
            label={({ name, value }) => `${name}: ${value}`}
          >
            {chartData.map((_, i) => (
              <Cell key={i} fill={COLORS[i]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: '#161b22',
              border: '1px solid #30363d',
              borderRadius: 6,
              color: '#e6edf3',
            }}
            labelStyle={{ color: '#e6edf3' }}
            itemStyle={{ color: '#c9d1d9' }}
          />
          <Legend wrapperStyle={{ color: '#8b949e' }} />
        </PieChart>
      </ResponsiveContainer>
    </Paper>
  );
}

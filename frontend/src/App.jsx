import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Button, Box, Chip } from '@mui/material';
import HomePage from './pages/HomePage';
import ResultsPage from './pages/ResultsPage';
import DashboardPage from './pages/DashboardPage';
import { useSession } from './context/SessionContext';

function NavBar() {
  const location = useLocation();
  const { sessionId, provider, model } = useSession();

  const navItems = [
    { path: '/', label: 'Home' },
    { path: '/results', label: 'Results' },
    { path: '/dashboard', label: 'Dashboard' },
  ];

  return (
    <AppBar position="sticky" elevation={0} sx={{ borderBottom: '1px solid #30363d', bgcolor: 'background.paper' }}>
      <Toolbar>
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mr: 4 }}>
          DeepGauge
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexGrow: 1 }}>
          {navItems.map((item) => (
            <Button
              key={item.path}
              component={Link}
              to={item.path}
              onClick={() => {
                if (item.path === '/dashboard') {
                  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                }
              }}
              color={location.pathname === item.path ? 'primary' : 'inherit'}
              variant={location.pathname === item.path ? 'contained' : 'text'}
              size="small"
            >
              {item.label}
            </Button>
          ))}
        </Box>
        {model && (
          <Chip label={`Model: ${model}`} size="small" color="secondary" sx={{ mr: 1 }} />
        )}
        {provider && (
          <Chip label={`Provider: ${provider}`} size="small" variant="outlined" sx={{ mr: 1 }} />
        )}
        {sessionId && <Chip label={`Session: ${sessionId.slice(0, 8)}...`} size="small" variant="outlined" />}
      </Toolbar>
    </AppBar>
  );
}

export default function App() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <NavBar />
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </Box>
    </Box>
  );
}

import React from 'react';
import { Box, Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>Dashboard</Typography>
      <Typography variant="body1" sx={{ mb: 3 }}>Welcome back! Navigate to your chat or profile.</Typography>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button variant="contained" onClick={() => navigate('/chat')}>Go to Chat</Button>
        <Button variant="outlined" onClick={() => navigate('/')}>Home</Button>
      </Box>
    </Container>
  );
}



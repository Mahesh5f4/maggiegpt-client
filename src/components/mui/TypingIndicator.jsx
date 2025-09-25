import React from 'react';
import { Box, Paper } from '@mui/material';

export default function TypingIndicator() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-start', my: 1 }}>
      <Paper sx={{ px: 2, py: 1, borderRadius: 3, bgcolor: 'background.paper', border: '1px solid rgba(255,255,255,0.08)' }}>
        <Box sx={{ display: 'flex', gap: 0.75 }}>
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.secondary', animation: 'mui-bounce 1s infinite' }} />
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.secondary', animation: 'mui-bounce 1s infinite', animationDelay: '150ms' }} />
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.secondary', animation: 'mui-bounce 1s infinite', animationDelay: '300ms' }} />
        </Box>
      </Paper>
      <style>{`
        @keyframes mui-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: .6; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>
    </Box>
  );
}



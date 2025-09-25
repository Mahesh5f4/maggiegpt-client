import React from 'react';
import { Fab } from '@mui/material';
import { ArrowDownward as ArrowDownwardIcon } from '@mui/icons-material';

export default function FloatingScrollButton({ visible, onClick }) {
  if (!visible) return null;
  return (
    <Fab color="primary" size="small" onClick={onClick} sx={{ position: 'fixed', right: 20, bottom: 110, zIndex: 1200, background: 'linear-gradient(135deg, #00a3ff 0%, #00ffd5 100%)' }} aria-label="Scroll to latest">
      <ArrowDownwardIcon />
    </Fab>
  );
}



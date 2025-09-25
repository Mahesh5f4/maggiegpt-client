import React from 'react';
import { Box, Drawer, Typography, Paper, Button, List, ListItem, ListItemButton, ListItemText, IconButton } from '@mui/material';
import { Close as CloseIcon, ClearAll as ClearAllIcon, Delete as DeleteIcon } from '@mui/icons-material';

export default function Sidebar({ isMobile, open, onClose, token, sessions, currentSessionId, onSelectSession, onDeleteSession, onClearAll }) {
  if (isMobile) {
    return (
      <Drawer anchor="left" open={open} onClose={onClose} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: '100%' }, maxWidth: { xs: '100%', sm: 320 }, background: 'rgba(14,21,37,0.95)', backdropFilter: 'blur(10px)', border: 'none' } }}>
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ color: '#fff' }}>Chat History</Typography>
            <IconButton onClick={onClose} sx={{ color: '#fff' }}>
              <CloseIcon />
            </IconButton>
          </Box>
          {!token && (
            <Paper sx={{ p: 2, mb: 2, background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))', color: '#fff' }}>
              <Typography variant="body2" sx={{ mb: 1 }}>You're in guest mode. Log in to save chats.</Typography>
              <Button href="/login" variant="contained" size="small" fullWidth sx={{ color: '#fff' }}>Login</Button>
            </Paper>
          )}
          {token && (
            <Box sx={{ mb: 2 }}>
              <Button onClick={onClearAll} variant="outlined" color="error" size="small" fullWidth startIcon={<ClearAllIcon />} sx={{ mb: 1 }}>Clear All Chats</Button>
            </Box>
          )}
          {token && (
            <List sx={{ p: 0 }}>
              {sessions.map((s) => (
                <ListItem key={s.sessionId} sx={{ p: 0, mb: 1 }}>
                  <ListItemButton onClick={() => onSelectSession(s.sessionId)} selected={currentSessionId === s.sessionId} sx={{ borderRadius: 1, background: currentSessionId === s.sessionId ? 'linear-gradient(90deg, rgba(0,255,200,0.04), rgba(0,160,255,0.02))' : 'transparent', '&:hover': { background: 'rgba(255,255,255,0.02)' } }}>
                    <ListItemText primary={<Typography variant="body2" sx={{ color: '#fff', fontSize: '0.875rem' }}>{s.messages?.[0]?.content?.substring(0, 30) || 'New Chat'}...</Typography>} secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>{new Date(s.updatedAt).toLocaleDateString()}</Typography>} />
                    <IconButton onClick={(e) => { e.stopPropagation(); onDeleteSession(s.sessionId); }} size="small" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Drawer>
    );
  }

  return (
    <Box sx={{ width: open ? 300 : 0, display: open ? 'block' : 'none', border: '1px solid rgba(0,255,200,0.05)', borderRadius: 2, p: 2, background: 'linear-gradient(180deg, rgba(2,6,10,0.9), rgba(1,2,4,0.85))', backdropFilter: 'blur(6px)', height: '100%', overflowY: 'auto', transition: 'width 0.3s ease' }}>
      <Typography variant="subtitle1" sx={{ color: '#fff', mb: 2, fontWeight: 600 }}>Chat History</Typography>
      {!token && (
        <Paper sx={{ p: 2, mb: 2, background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))', color: '#fff' }}>
          <Typography variant="body2" sx={{ mb: 1 }}>You're in guest mode. Login to see the chats.</Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>You're in guest mode. Login to see the chats.</Typography>
          <Button href="/login" variant="contained" size="small" fullWidth sx={{ background: 'linear-gradient(90deg,#00ffd5,#00a3ff)', color: '#fff' }}>Login</Button>
        </Paper>
      )}
      {token && (
        <Box sx={{ mb: 2 }}>
          <Button onClick={onClearAll} variant="outlined" color="error" size="small" fullWidth startIcon={<ClearAllIcon />} sx={{ mb: 1 }}>Clear All Chats</Button>
        </Box>
      )}
      {token && (
        <List sx={{ p: 0 }}>
          {sessions.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).map((s) => (
            <ListItem key={s.sessionId} sx={{ p: 0, mb: 1 }}>
              <ListItemButton onClick={() => onSelectSession(s.sessionId)} selected={currentSessionId === s.sessionId} sx={{ borderRadius: 1, background: currentSessionId === s.sessionId ? 'linear-gradient(90deg, rgba(0,255,200,0.04), rgba(0,160,255,0.02))' : 'transparent', '&:hover': { background: 'rgba(255,255,255,0.02)' } }}>
                <ListItemText primary={<Typography variant="body2" sx={{ color: '#fff', fontSize: '0.875rem' }}>{s.messages?.[0]?.content?.substring(0, 30) || s.messages?.[0]?.content || 'New Chat'}</Typography>} secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>{new Date(s.updatedAt).toLocaleString()}</Typography>} />
                <IconButton onClick={(e) => { e.stopPropagation(); onDeleteSession(s.sessionId); }} size="small" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
}



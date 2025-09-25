import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Box, Paper, Typography, Grow } from '@mui/material';

export default function ChatHistory({ items }) {
  if (!items || items.length === 0) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">Welcome to MaggieGPT</Typography>
        <Typography variant="body2" color="text.disabled">Ask a question or upload a file to get started.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {items.map((msg, idx) => {
        const isUser = msg.role === 'user';
        return (
          <Grow in key={idx} timeout={180} style={{ transformOrigin: isUser ? 'right bottom' : 'left bottom' }}>
            <Box sx={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
              <Paper sx={{ px: 2, py: 1.5, maxWidth: { xs: '85%', sm: '75%' }, borderRadius: 3, bgcolor: isUser ? 'primary.main' : 'background.paper', color: isUser ? 'primary.contrastText' : 'text.primary', boxShadow: isUser ? 2 : 0 }}>
                <Box sx={{ lineHeight: 1.7, wordBreak: 'break-word' }}>
                  <ReactMarkdown>{String(msg.content || '')}</ReactMarkdown>
                </Box>
                {msg.file && (
                  <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }} color={isUser ? 'primary.contrastText' : 'text.secondary'}>
                    📎 {msg.file.name}
                  </Typography>
                )}
              </Paper>
            </Box>
          </Grow>
        );
      })}
    </Box>
  );
}



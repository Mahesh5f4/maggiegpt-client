import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import ReactMarkdown from 'react-markdown';

export default function MessageBubble({ role, content, timestamp }) {
  const isUser = role === 'user';
  return (
    <Box sx={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', my: 0.75 }}>
      <Paper elevation={isUser ? 3 : 0} sx={{
        px: 2, py: 1.5, maxWidth: { xs: '88%', sm: '75%' },
        borderRadius: 3,
        bgcolor: isUser ? 'primary.main' : 'background.paper',
        color: isUser ? 'primary.contrastText' : 'text.primary',
        border: isUser ? 'none' : '1px solid rgba(255,255,255,0.08)'
      }}>
        <Typography component="div" sx={{ lineHeight: 1.7, wordBreak: 'break-word' }}>
          <ReactMarkdown>{String(content || '')}</ReactMarkdown>
        </Typography>
        {timestamp && (
          <Typography variant="caption" sx={{ display: 'block', mt: 0.5, opacity: 0.7 }}>
            {new Date(timestamp).toLocaleTimeString()}
          </Typography>
        )}
      </Paper>
    </Box>
  );
}



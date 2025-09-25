import React from 'react';
import { Box, Paper, Typography, IconButton } from '@mui/material';
import { ContentCopy as ContentCopyIcon } from '@mui/icons-material';

export function renderMessageContent(content, onCopy) {
  if (!content) return null;
  const parts = [];
  let remaining = content;
  while (remaining.length > 0) {
    const start = remaining.indexOf('```');
    if (start === -1) {
      parts.push({ type: 'text', text: remaining });
      break;
    }
    const before = remaining.slice(0, start);
    if (before) parts.push({ type: 'text', text: before });
    remaining = remaining.slice(start + 3);
    const end = remaining.indexOf('```');
    let code = '';
    if (end === -1) {
      code = remaining;
      remaining = '';
    } else {
      code = remaining.slice(0, end);
      remaining = remaining.slice(end + 3);
    }
    parts.push({ type: 'code', text: code });
  }

  return parts.map((p, i) => {
    if (p.type === 'text') {
      return (
        <Typography key={`t-${i}`} component="span" sx={{ whiteSpace: 'pre-wrap' }}>
          {p.text}
        </Typography>
      );
    }
    return (
      <Box key={`c-${i}`} sx={{ mt: 1, mb: 1 }}>
        <Paper elevation={0} sx={{ background: 'rgba(0,0,0,0.45)', p: 1, position: 'relative' }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
            <Box sx={{ flex: 1, overflowX: 'auto' }}>
              <Typography component="pre" sx={{ m: 0, fontFamily: 'Monaco, Menlo, monospace', fontSize: '0.9rem', color: '#e6faff', whiteSpace: 'pre-wrap' }}>
                {p.text}
              </Typography>
            </Box>
            <Box>
              <IconButton size="small" onClick={() => onCopy && onCopy(p.text)} sx={{ color: '#00ffd5' }} aria-label="Copy code">
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
        </Paper>
      </Box>
    );
  });
}



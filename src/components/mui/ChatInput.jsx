import React, { useEffect, useRef, useState } from 'react';
import { Box, Paper, TextField, IconButton, Tooltip } from '@mui/material';
import { Send as SendIcon, AttachFile as AttachFileIcon } from '@mui/icons-material';

export default function ChatInput({ onSend, disabled, onSelectFile }) {
  const [value, setValue] = useState('');
  const ref = useRef(null);

  useEffect(() => { try { ref.current?.focus(); } catch {} }, []);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      doSend();
    }
  };

  const doSend = () => {
    const text = value.trim();
    if (!text) return;
    onSend?.(text);
    setValue('');
  };

  return (
    <Box sx={{ position: 'sticky', bottom: 0, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper', backdropFilter: 'blur(6px)' }}>
      <Paper elevation={0} sx={{ borderRadius: 0, px: 2, py: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
          <Tooltip title="Upload file">
            <span>
              <IconButton component="label" aria-label="Upload file">
                <AttachFileIcon />
                <input hidden type="file" onChange={(e) => onSelectFile?.(e.target.files?.[0] || null)} />
              </IconButton>
            </span>
          </Tooltip>
          <TextField
            inputRef={ref}
            multiline
            maxRows={8}
            minRows={1}
            fullWidth
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything…"
            variant="outlined"
            disabled={disabled}
          />
          <Tooltip title="Send">
            <span>
              <IconButton color="primary" onClick={doSend} aria-label="Send message" disabled={!value.trim() || disabled}>
                <SendIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Paper>
    </Box>
  );
}



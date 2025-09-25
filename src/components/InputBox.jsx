import React, { useRef, useState } from 'react';
import { Paper, TextField, Box, IconButton, Tooltip } from '@mui/material';
import { Send as SendIcon, Stop as StopIcon, Mic as MicIcon, AttachFile as AttachFileIcon } from '@mui/icons-material';
import FileUpload from './FileUpload';
import VoiceControls from './VoiceControls';

export default function InputBox({ onSend, onStop }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const areaRef = useRef(null);

  const send = () => {
    if (!text.trim() && !file) return;
    onSend && onSend({ text, file });
    setText('');
    setFile(null);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <Paper elevation={0} variant="outlined" sx={{ borderRadius: 3, p: 1.5, position: 'sticky', bottom: 0 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
        <FileUpload file={file} onChange={setFile} />
        <TextField
          inputRef={areaRef}
          multiline
          maxRows={8}
          minRows={1}
          fullWidth
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type your message here…"
          variant="outlined"
          autoFocus
        />
        <VoiceControls onStop={onStop} />
        <Tooltip title="Send">
          <span>
            <IconButton color="primary" onClick={send} aria-label="Send message" disabled={!text.trim() && !file}>
              <SendIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Box>
      {file && (
        <Box sx={{ px: 1, pt: 0.5, color: 'text.secondary', fontSize: 12 }}>Selected: {file.name}</Box>
      )}
    </Paper>
  );
}



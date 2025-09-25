import React, { useState } from 'react';
import { IconButton, Tooltip, Button } from '@mui/material';
import { Mic as MicIcon, Stop as StopIcon } from '@mui/icons-material';

export default function VoiceControls({ onStop }) {
  const [recording, setRecording] = useState(false);
  const toggle = () => setRecording(r => !r);
  return (
    <>
      <Tooltip title={recording ? 'Stop recording' : 'Start voice input'}>
        <IconButton aria-label="Toggle voice input" color={recording ? 'error' : 'default'} onClick={toggle}>
          {recording ? <StopIcon /> : <MicIcon />}
        </IconButton>
      </Tooltip>
      <Button variant="outlined" size="small" startIcon={<StopIcon />} onClick={onStop} aria-label="Stop streaming">
        Stop
      </Button>
    </>
  );
}



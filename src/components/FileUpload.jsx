import React, { useRef } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import { AttachFile as AttachFileIcon } from '@mui/icons-material';

export default function FileUpload({ file, onChange }) {
  const inputRef = useRef(null);
  return (
    <>
      <Tooltip title="Upload file">
        <IconButton aria-label="Upload file" onClick={() => inputRef.current?.click()}>
          <AttachFileIcon />
        </IconButton>
      </Tooltip>
      <input
        ref={inputRef}
        type="file"
        onChange={(e) => onChange && onChange(e.target.files?.[0] || null)}
        accept="image/*,.pdf,.doc,.docx,.txt"
        style={{ display: 'none' }}
      />
    </>
  );
}



import React from 'react';
import { Box, Paper, TextField, Typography, Chip, Button } from '@mui/material';
import { AttachFile as AttachFileIcon, Mic as MicIcon, Stop as StopIcon, Send as SendIcon } from '@mui/icons-material';

export default function MessageInput({
  isSmallMobile,
  token,
  GUEST_LIMIT,
  guestMessageCount,
  selectedFile,
  onSelectFile,
  onRemoveFile,
  message,
  setMessage,
  isRecording,
  onVoiceToggle,
  onStop,
  onSend,
  isLoading,
  fileInputRef
}) {
  return (
    <Box sx={{ maxWidth: { xs: '100%', sm: 800, md: 900 }, mx: 'auto', width: '100%', px: { xs: 0, sm: 1 } }}>
      <Paper sx={{ p: { xs: 1, sm: 1.5, md: 2 }, background: 'linear-gradient(180deg, rgba(2,6,10,0.7), rgba(1,2,4,0.6))', backdropFilter: 'blur(6px)', border: '1px solid rgba(0,255,200,0.04)', borderRadius: { xs: 2, sm: 3 } }}>
        {selectedFile && (
          <Box sx={{ mb: { xs: 1.5, sm: 2 }, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip label={selectedFile.name} onDelete={onRemoveFile} sx={{ background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))', color: '#fff', '& .MuiChip-deleteIcon': { color: '#00ffd5' } }} />
          </Box>
        )}

        {!token && (
          <Box sx={{ mb: 1, display: 'flex', justifyContent: 'flex-end' }}>
            <Typography variant="caption" sx={{ color: 'rgba(230,251,255,0.9)' }}>
              Messages remaining: {Math.max(0, GUEST_LIMIT - guestMessageCount)}
            </Typography>
          </Box>
        )}

        <TextField
          fullWidth
          multiline
          rows={isSmallMobile ? 2 : 3}
          placeholder="Message MaggieGPT..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); } }}
          sx={{ '& .MuiOutlinedInput-root': { color: '#fff', '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' }, '&.Mui-focused fieldset': { borderColor: '#fff' }, '& .MuiInputBase-input::placeholder': { color: 'rgba(255,255,255,0.65)' } } }}
        />

        <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 1 }, mt: { xs: 1.5, sm: 2 }, flexWrap: 'wrap', justifyContent: { xs: 'space-between', sm: 'flex-start' } }}>
          <input type="file" ref={fileInputRef} onChange={onSelectFile} style={{ display: 'none' }} accept="image/*,.pdf,.doc,.docx,.txt" />

          <Button variant="outlined" onClick={() => fileInputRef.current && fileInputRef.current.click()} startIcon={<AttachFileIcon />} size={isSmallMobile ? 'small' : 'medium'} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.08)', '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.02)' }, minWidth: { xs: 'auto', sm: 'auto' } }}>
            {isSmallMobile ? 'File' : 'Upload'}
          </Button>

          <Button variant="outlined" onClick={onVoiceToggle} startIcon={<MicIcon />} color={isRecording ? 'error' : 'inherit'} size={isSmallMobile ? 'small' : 'medium'} sx={{ color: isRecording ? '#ff6b6b' : '#fff', borderColor: isRecording ? 'rgba(255,107,107,0.6)' : 'rgba(255,255,255,0.08)', '&:hover': { borderColor: isRecording ? 'rgba(255,107,107,0.8)' : '#00ffd5', backgroundColor: 'rgba(0,255,200,0.02)' }, minWidth: { xs: 'auto', sm: 'auto' } }}>
            {isSmallMobile ? 'Voice' : 'Voice Input'}
          </Button>

          <Box sx={{ flex: 1 }} />

          <Button variant="outlined" onClick={onStop} disabled={!isLoading && !isRecording} startIcon={<StopIcon />} size={isSmallMobile ? 'small' : 'medium'} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.08)', '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.02)' }, '&:disabled': { color: 'rgba(255,255,255,0.35)', borderColor: 'rgba(255,255,255,0.04)' }, minWidth: { xs: 'auto', sm: 'auto' } }}>
            Stop
          </Button>

          <Button variant="contained" onClick={onSend} disabled={(!message.trim() && !selectedFile) || isLoading} startIcon={<SendIcon />} size={isSmallMobile ? 'small' : 'medium'} sx={{ background: 'linear-gradient(90deg,#00ffd5,#00a3ff)', color: '#fff', '&:hover': { background: 'linear-gradient(90deg,#00e6c9,#0088ff)' }, '&:disabled': { background: 'rgba(255,255,255,0.02)', color: 'rgba(255,255,255,0.4)' }, minWidth: { xs: 'auto', sm: 'auto' } }}>
            Send
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}



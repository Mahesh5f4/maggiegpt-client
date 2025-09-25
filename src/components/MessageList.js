import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { renderMessageContent } from '../utils/renderMessageContent';

export default function MessageList({ chatHistory, isLoading, onCopyCode, messagesContainerRef, onScroll, messagesEndRef }) {
  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: { xs: 1, sm: 2 } }}>
      <Box sx={{ flex: 1, overflowY: 'auto', mb: { xs: 1, sm: 2 }, px: { xs: 0, sm: 1 } }} ref={messagesContainerRef} onScroll={onScroll}>
        {chatHistory.length === 0 ? (
          <Box sx={{ textAlign: 'center', mt: 8, color: '#fff' }}>
            <Typography variant="h5" sx={{ mb: 2, fontWeight: 300 }}>Welcome to MaggieGPT</Typography>
            <Typography variant="body1" sx={{ opacity: 0.8 }}>Start a conversation by typing a message below</Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {chatHistory.map((msg, index) => (
              <Box key={index} sx={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', mb: { xs: 1, sm: 2 } }}>
                <Paper sx={{ p: { xs: 1, sm: 1.5, md: 2 }, maxWidth: { xs: '90%', sm: '85%', md: '70%' }, background: msg.role === 'user' ? 'linear-gradient(90deg,#00ffd5,#00a3ff)' : 'linear-gradient(90deg, rgba(0,255,200,0.02), rgba(0,160,255,0.02))', color: '#fff', borderRadius: 3, backdropFilter: 'blur(6px)', border: '1px solid rgba(0,255,200,0.06)', boxShadow: msg.role === 'user' ? '0 6px 24px rgba(0,160,255,0.08)' : 'none' }}>
                  <Box sx={{ lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#fff' }}>
                    {renderMessageContent(msg.content, onCopyCode)}
                  </Box>
                  {msg.file && (
                    <Box sx={{ mt: 1, p: 1, background: 'rgba(255,255,255,0.1)', borderRadius: 1 }}>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>📎 {msg.file.name}</Typography>
                    </Box>
                  )}
                </Paper>
              </Box>
            ))}
            {isLoading && (
              <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                <Paper sx={{ p: { xs: 1.5, sm: 2 }, background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))', color: '#fff', borderRadius: 3, backdropFilter: 'blur(6px)' }}>
                  <Typography variant="body1" sx={{ color: '#fff' }}>Thinking...</Typography>
                </Paper>
              </Box>
            )}
          </Box>
        )}
        <div ref={messagesEndRef} />
      </Box>
    </Box>
  );
}



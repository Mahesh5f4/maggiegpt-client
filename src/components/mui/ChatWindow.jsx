import React, { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

export default function ChatWindow({ messages, isLoading }) {
  const containerRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    try { endRef.current?.scrollIntoView({ behavior: 'smooth' }); } catch {}
  }, [messages, isLoading]);

  return (
    <Box ref={containerRef} sx={{ height: 'calc(100vh - 12rem)', overflowY: 'auto', py: 2 }}>
      {!messages || messages.length === 0 ? (
        <Box sx={{ textAlign: 'center', color: 'text.secondary', py: 8 }}>Start a conversation by typing below</Box>
      ) : (
        messages.map((m, i) => (
          <MessageBubble key={i} role={m.role} content={m.content} timestamp={m.timestamp} />
        ))
      )}
      {isLoading && <TypingIndicator />}
      <div ref={endRef} />
    </Box>
  );
}



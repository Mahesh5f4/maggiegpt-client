import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';

export default function ChatWindow({ messages, isLoading }) {
  const containerRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    try {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch {}
  }, [messages, isLoading]);

  return (
    <div ref={containerRef} className="h-[calc(100vh-12rem)] overflow-y-auto py-3 px-2 sm:px-4">
      {(!messages || messages.length === 0) && (
        <div className="w-full text-center text-white/70 py-16">Start a conversation by typing below</div>
      )}
      {messages?.map((m, i) => (
        <MessageBubble key={i} role={m.role} content={m.content} timestamp={m.timestamp} />
      ))}
      {isLoading && (
        <div className="flex justify-start my-1.5">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2 bg-white/10 text-white border border-white/10">
            <div className="flex gap-1.5 items-center">
              <span className="w-2 h-2 rounded-full bg-white/60 animate-bounce"></span>
              <span className="w-2 h-2 rounded-full bg-white/60 animate-bounce [animation-delay:150ms]"></span>
              <span className="w-2 h-2 rounded-full bg-white/60 animate-bounce [animation-delay:300ms]"></span>
            </div>
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}



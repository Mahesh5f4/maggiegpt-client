import React from 'react';
import ReactMarkdown from 'react-markdown';

export default function MessageBubble({ role, content, timestamp }) {
  const isUser = role === 'user';
  return (
    <div className={`w-full flex ${isUser ? 'justify-end' : 'justify-start'} my-1.5`}>
      <div
        className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2 shadow-sm transition-colors
          ${isUser ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-white' : 'bg-white/10 backdrop-blur text-white border border-white/10'}`}
      >
        <div className="leading-relaxed break-words">
          <ReactMarkdown>{String(content || '')}</ReactMarkdown>
        </div>
        {timestamp && (
          <div className={`text-[10px] mt-1 ${isUser ? 'text-white/80' : 'text-white/70'}`}>{new Date(timestamp).toLocaleTimeString()}</div>
        )}
      </div>
    </div>
  );
}



import React, { useEffect, useRef, useState } from 'react';

export default function ChatInput({ onSend, disabled }) {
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
    <div className="sticky bottom-0 w-full bg-black/30 backdrop-blur border-t border-white/10">
      <div className="max-w-4xl mx-auto p-2 sm:p-3">
        <div className="flex gap-2">
          <textarea
            ref={ref}
            className="flex-1 resize-none rounded-xl bg-white/10 text-white placeholder-white/60 p-3 outline-none focus:ring-2 focus:ring-cyan-400"
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message here…"
            disabled={disabled}
          />
          <button onClick={doSend} disabled={!value.trim() || disabled} className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-white disabled:opacity-50">Send</button>
        </div>
      </div>
    </div>
  );
}



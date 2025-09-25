import { useCallback, useRef, useState } from 'react';

export function useVoiceRecognition() {
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef(null);

  const start = useCallback(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';
      recognitionRef.current.onstart = () => setIsRecording(true);
      recognitionRef.current.onerror = () => setIsRecording(false);
      recognitionRef.current.onend = () => setIsRecording(false);
      recognitionRef.current.start();
    } else {
      alert('Speech recognition not supported in this browser');
    }
  }, []);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      setIsRecording(false);
    }
  }, []);

  return { isRecording, start, stop };
}



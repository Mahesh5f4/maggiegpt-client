import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';

const BACKEND_URL = 'http://localhost:5000';

export function useChat(token) {
  const [chatHistory, setChatHistory] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [guestMessageCount, setGuestMessageCount] = useState(() => {
    try { return parseInt(localStorage.getItem('guestMessageCount') || '0', 10) || 0; } catch { return 0; }
  });
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const streamerRef = useRef(null);

  const authHeaders = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

  const fetchChatHistory = useCallback(async () => {
    if (!token) return [];
    try {
      const res = await axios.get(`${BACKEND_URL}/api/chat/history`, { headers: authHeaders });
      setSessions(res.data.chatHistory);
      if (res.data.chatHistory.length > 0) {
        setCurrentSessionId(res.data.chatHistory[0].sessionId);
        setChatHistory(res.data.chatHistory[0].messages);
      } else {
        setCurrentSessionId(null);
        setChatHistory([]);
      }
      return res.data.chatHistory || [];
    } catch (e) {
      return [];
    }
  }, [token, authHeaders]);

  const startNewChat = useCallback(async () => {
    setChatHistory([]);
    setCurrentSessionId(null);
    try {
      if (!token) return;
      const res = await axios.post(`${BACKEND_URL}/api/chat/new`, {}, { headers: authHeaders });
      setCurrentSessionId(res.data.sessionId);
      fetchChatHistory();
    } catch {}
  }, [token, authHeaders, fetchChatHistory]);

  const deleteSession = useCallback(async (sessionId) => {
    try {
      await axios.delete(`${BACKEND_URL}/api/chat/session/${sessionId}`, { headers: authHeaders });
      if (currentSessionId === sessionId) await startNewChat();
      fetchChatHistory();
    } catch {}
  }, [authHeaders, currentSessionId, startNewChat, fetchChatHistory]);

  const clearAllChats = useCallback(async () => {
    try {
      await axios.delete(`${BACKEND_URL}/api/chat/all`, { headers: authHeaders });
      await startNewChat();
      setSessions([]);
    } catch {}
  }, [authHeaders, startNewChat]);

  const sendMessage = useCallback(async ({ message, selectedFile }) => {
    if (!message && !selectedFile) return;

    if (!token) {
      const newCount = guestMessageCount + 1;
      setGuestMessageCount(newCount);
      try { localStorage.setItem('guestMessageCount', String(newCount)); } catch {}
      if (newCount > 5) { setShowLoginAlert(true); return; }
      if (newCount === 5) setShowLoginAlert(true);
    }

    const userMessage = { role: 'user', content: message, timestamp: new Date().toISOString(), file: selectedFile };
    setChatHistory(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      let analysisText = null;
      if (selectedFile) {
        const fd = new FormData();
        fd.append('file', selectedFile);
        const headers = authHeaders;
        if (selectedFile.type.startsWith('image/')) {
          const r = await axios.post(`${BACKEND_URL}/api/analyze-image`, fd, { headers });
          analysisText = r?.data?.analysis || null;
        } else {
          const r = await axios.post(`${BACKEND_URL}/api/analyze-file`, fd, { headers });
          analysisText = r?.data?.summary || null;
        }
        if (analysisText) setChatHistory(prev => [...prev, { role: 'assistant', content: `File Analysis: ${analysisText}`, timestamp: new Date().toISOString() }]);
      }

      const assistantPlaceholder = { role: 'assistant', content: '', timestamp: new Date().toISOString() };
      setChatHistory(prev => [...prev, assistantPlaceholder]);

      // Try SSE streaming first
      let sseStarted = false;
      let didFallback = false;
      const startNonStreamingFallback = async () => {
        if (didFallback) return;
        didFallback = true;
        try {
          const chatResponse = await axios.post(`${BACKEND_URL}/api/chat`, { prompt: message, sessionId: currentSessionId }, { headers: authHeaders });
          if (chatResponse.status === 401 || chatResponse.status === 403 || chatResponse.data?.status === 'unauthenticated') {
            setChatHistory(prev => [...prev, { role: 'assistant', content: 'Unauthenticated: please log in to continue.', timestamp: new Date().toISOString() }]);
            setShowLoginAlert(true);
            setIsLoading(false);
            return;
          }
          const fullReply = chatResponse.data.reply || '';
          const CHUNK_SIZE = 24;
          const CHUNK_MS = 30;
          const idxRef = { idx: 0 };
          const stoppedRef = { stopped: false };
          function stopStream() { stoppedRef.stopped = true; if (streamerRef.current) streamerRef.current = null; }
          streamerRef.current = {
            stop: stopStream,
            fullReply,
            idxRef,
            stoppedRef,
            sessionIdFromResp: chatResponse.data.sessionId || null,
            intervalId: null,
            onEnd: () => { setIsLoading(false); if (chatResponse.data.sessionId) setCurrentSessionId(chatResponse.data.sessionId); fetchChatHistory(); }
          };
          const intervalId = setInterval(() => {
            if (stoppedRef.stopped) { clearInterval(intervalId); streamerRef.current = null; setIsLoading(false); return; }
            if (idxRef.idx >= fullReply.length) { clearInterval(intervalId); const s = streamerRef.current; if (s && typeof s.onEnd === 'function') s.onEnd(); streamerRef.current = null; return; }
            const nextChunk = fullReply.slice(idxRef.idx, idxRef.idx + CHUNK_SIZE);
            idxRef.idx += CHUNK_SIZE;
            setChatHistory(prev => {
              if (prev.length === 0) return prev;
              const copy = [...prev];
              const lastIdx = copy.length - 1;
              const last = { ...copy[lastIdx] };
              last.content = (last.content || '') + nextChunk;
              copy[lastIdx] = last;
              return copy;
            });
          }, CHUNK_MS);
          streamerRef.current.intervalId = intervalId;
        } catch (fallbackError) {
          setIsLoading(false);
        }
      };
      try {
        const params = new URLSearchParams();
        params.set('prompt', message);
        if (currentSessionId) params.set('sessionId', currentSessionId);
        if (token) params.set('token', token);
        const sseUrl = `${BACKEND_URL}/api/chat/stream?${params.toString()}`;

        const es = new EventSource(sseUrl);
        sseStarted = true;

        function endStream(sessionIdFromResp) {
          try { es.close(); } catch {}
          const s = streamerRef.current;
          if (s && typeof s.onEnd === 'function') s.onEnd(sessionIdFromResp);
          streamerRef.current = null;
        }

        streamerRef.current = {
          stop: () => { try { es.close(); } catch {}; setIsLoading(false); },
          onEnd: (sid) => { setIsLoading(false); if (sid) setCurrentSessionId(sid); fetchChatHistory(); }
        };

        es.onmessage = (e) => {
          try {
            const data = e.data;
            if (!data) return;
            if (data === '[DONE]') { endStream(); return; }

            let payload;
            try { payload = JSON.parse(data); } catch { payload = { chunk: data }; }

            if (payload.sessionId) {
              setCurrentSessionId(payload.sessionId);
            }

            const nextChunk = payload.chunk || payload.delta || payload.text || String(payload || '');
            if (!nextChunk) return;
            setChatHistory(prev => {
              if (prev.length === 0) return prev;
              const copy = [...prev];
              const lastIdx = copy.length - 1;
              const last = { ...copy[lastIdx] };
              last.content = (last.content || '') + nextChunk;
              copy[lastIdx] = last;
              return copy;
            });
          } catch {}
        };

        es.onerror = () => {
          try { es.close(); } catch {}
          // Fall back to non-streaming without crashing the app
          startNonStreamingFallback();
        };
      } catch (sseError) {
        // Synchronous creation failed; fall back
        if (!sseStarted) {
          await startNonStreamingFallback();
        }
      }
    } catch (error) {
      if (error?.response && (error.response.status === 401 || error.response.status === 403 || error.response.data?.status === 'unauthenticated')) {
        setChatHistory(prev => [...prev, { role: 'assistant', content: 'Unauthenticated: please log in to continue.', timestamp: new Date().toISOString() }]);
        setShowLoginAlert(true);
      } else {
        setChatHistory(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', timestamp: new Date().toISOString() }]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [token, guestMessageCount, authHeaders, currentSessionId, fetchChatHistory]);

  const stopStreaming = useCallback(() => {
    if (streamerRef.current) {
      try {
        if (streamerRef.current.intervalId) clearInterval(streamerRef.current.intervalId);
        if (typeof streamerRef.current.stop === 'function') streamerRef.current.stop();
      } catch {}
      streamerRef.current = null;
    }
    setIsLoading(false);
  }, []);

  useEffect(() => () => { // cleanup on unmount
    if (streamerRef.current) {
      try { streamerRef.current.stop(); } catch {}
      streamerRef.current = null;
    }
  }, []);

  return {
    state: { chatHistory, sessions, currentSessionId, isLoading, guestMessageCount, showLoginAlert },
    setState: { setChatHistory, setSessions, setCurrentSessionId, setShowLoginAlert },
    actions: { fetchChatHistory, startNewChat, deleteSession, clearAllChats, sendMessage, stopStreaming },
    BACKEND_URL
  };
}



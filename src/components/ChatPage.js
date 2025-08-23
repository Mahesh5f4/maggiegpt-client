import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Grid,
  TextField,
  Button,
  Typography,
  IconButton,
  Avatar,
  Tooltip,
  Chip,
  Paper,
  useTheme,
  useMediaQuery,
  Drawer,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  Divider,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
  , Snackbar, Alert
} from '@mui/material';
import {
  Send as SendIcon,
  Stop as StopIcon,
  AttachFile as AttachFileIcon,
  Mic as MicIcon,
  Menu as MenuIcon,
  Close as CloseIcon,
  Delete as DeleteIcon,
  ClearAll as ClearAllIcon,
  Add as AddIcon
  , ArrowDownward as ArrowDownwardIcon
  , ContentCopy as ContentCopyIcon
} from '@mui/icons-material';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';

const ChatPage = () => {
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [clearAllDialogOpen, setClearAllDialogOpen] = useState(false);
  
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const fileInputRef = useRef();
  const messagesEndRef = useRef();
  const streamerRef = useRef(null);
  const recognitionRef = useRef(null);

  const messagesContainerRef = useRef(null);

  // copy-to-clipboard snackbar
  const [copySnackbarOpen, setCopySnackbarOpen] = useState(false);
  const [isUserAtBottom, setIsUserAtBottom] = useState(true);

  const token = localStorage.getItem('token');
  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'https://maggiegpt-server-1.onrender.com';
  const navigate = useNavigate();
  const location = useLocation();

  // Guest message quota (like ChatGPT trial). Persist across refreshes in localStorage.
  const GUEST_LIMIT = 5;
  const [guestMessageCount, setGuestMessageCount] = useState(() => {
    try {
      return parseInt(localStorage.getItem('guestMessageCount') || '0', 10) || 0;
    } catch (e) {
      return 0;
    }
  });
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  
  console.log('Token:', token ? 'Present' : 'Missing');
  console.log('Backend URL:', BACKEND_URL);
  console.log('Token value:', token);

  useEffect(() => {
    // Auto-scroll only when user is at/near bottom. If user scrolled up, do not force scroll.
    try {
      const container = messagesContainerRef.current;
      if (!container) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      if (isUserAtBottom || distanceFromBottom < 200) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        setIsUserAtBottom(true);
      }
    } catch (e) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isUserAtBottom]);

  // If the tab was backgrounded and timers were throttled, when visibility returns, finish any active streamer quickly
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && streamerRef.current && streamerRef.current.fullReply) {
        const s = streamerRef.current;
        try {
          const remaining = s.fullReply.slice(s.idxRef.idx);
          if (remaining.length > 0) {
            // append remaining at once
            setChatHistory(prev => {
              if (prev.length === 0) return prev;
              const copy = [...prev];
              const lastIdx = copy.length - 1;
              const last = { ...copy[lastIdx] };
              last.content = (last.content || '') + remaining;
              copy[lastIdx] = last;
              return copy;
            });
          }
        } catch (e) {
          console.error('Visibility resume error', e);
        }
        // cleanup
        if (s.intervalId) clearInterval(s.intervalId);
        if (typeof s.onEnd === 'function') s.onEnd();
        streamerRef.current = null;
        setIsLoading(false);
        if (s.sessionIdFromResp) setCurrentSessionId(s.sessionIdFromResp);
        fetchChatHistory();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Helper to copy code and show feedback
  const copyCodeToClipboard = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopySnackbarOpen(true);
    } catch (e) {
      console.error('Copy failed', e);
    }
  };

  // Render message content with code block handling (```code```)
  const renderMessageContent = (content, keyPrefix = '') => {
    if (!content) return null;
    const parts = [];
    let remaining = content;
    while (remaining.length > 0) {
      const start = remaining.indexOf('```');
      if (start === -1) {
        parts.push({ type: 'text', text: remaining });
        break;
      }
      const before = remaining.slice(0, start);
      if (before) parts.push({ type: 'text', text: before });
      remaining = remaining.slice(start + 3);
      const end = remaining.indexOf('```');
      let code = '';
      if (end === -1) {
        code = remaining;
        remaining = '';
      } else {
        code = remaining.slice(0, end);
        remaining = remaining.slice(end + 3);
      }
      parts.push({ type: 'code', text: code });
    }

    return parts.map((p, i) => {
      if (p.type === 'text') {
        return (
          <Typography key={`${keyPrefix}-t-${i}`} component="span" sx={{ whiteSpace: 'pre-wrap' }}>
            {p.text}
          </Typography>
        );
      }

      // code block
      return (
        <Box key={`${keyPrefix}-c-${i}`} sx={{ mt: 1, mb: 1 }}>
          <Paper elevation={0} sx={{ background: 'rgba(0,0,0,0.45)', p: 1, position: 'relative' }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Box sx={{ flex: 1, overflowX: 'auto' }}>
                <Typography component="pre" sx={{ m: 0, fontFamily: 'Monaco, Menlo, monospace', fontSize: '0.9rem', color: '#e6faff', whiteSpace: 'pre-wrap' }}>
                  {p.text}
                </Typography>
              </Box>
              <Box>
                <IconButton size="small" onClick={() => copyCodeToClipboard(p.text)} sx={{ color: '#00ffd5' }} aria-label="Copy code">
                  <ContentCopyIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          </Paper>
        </Box>
      );
    });
  };

  // Open sidebar by default on desktop
  useEffect(() => {
    setSidebarOpen(!isMobile);
  }, [isMobile]);

  // Reset guest count when a user logs in
  useEffect(() => {
    if (token) {
      localStorage.removeItem('guestMessageCount');
      setGuestMessageCount(0);
      setShowLoginAlert(false);
    }
  }, [token]);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const res = await axios.get(`${BACKEND_URL}/api/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUserProfile(res.data);
      } catch (error) {
        console.error('Failed to fetch user profile', error);
        setUserProfile(null);
      }
    };

    if (token) fetchUserProfile();
  }, [token]);

  useEffect(() => {
    if (token) {
      console.log('Token found, fetching chat history...');
      console.log('Testing backend connectivity...');
      
      // First test if backend is reachable
      axios.get(`${BACKEND_URL}`).then(() => {
        console.log('Backend server is reachable');
        // Now test authenticated endpoint
        return axios.get(`${BACKEND_URL}/api/chat/history`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }).then(res => {
        console.log('Backend test successful:', res.status);
        console.log('Backend response:', res.data);
        fetchChatHistory();
      }).catch(err => {
        console.error('Backend test failed:', err);
        console.error('Error details:', err.response?.data || err.message);
        if (err.code === 'ECONNREFUSED') {
          console.error('Backend server is not reachable');
        }
      });
    } else {
      console.log('No token found, user not authenticated');
    }
  }, [token]);

  // Remove auto-greeting to keep sessions clean

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleNewChat = () => {
    // create new chat on backend if authenticated, otherwise just reset UI
    setChatHistory([]);
    setCurrentSessionId(null);
    setSelectedFile(null);
    setMessage('');
    if (isMobile) {
      setSidebarOpen(false);
    }
    if (token) {
      axios.post(`${BACKEND_URL}/api/chat/new`, {}, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          const sid = res.data.sessionId;
          setCurrentSessionId(sid);
          fetchChatHistory();
        })
        .catch(err => console.error('Failed to start new chat:', err));
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setMessage(prev => prev + ` [File: ${file.name}]`);
    }
  };

  const handleVoiceInput = () => {
    if (!isRecording) {
      startRecording();
    } else {
      stopRecording();
    }
  };

  const startRecording = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsRecording(true);
      };

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setMessage(prev => prev + transcript);
        setIsRecording(false);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current.start();
    } else {
      alert('Speech recognition not supported in this browser');
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim() && !selectedFile) return;

    // Guest message quota handling
    if (!token) {
      const newCount = guestMessageCount + 1;
      setGuestMessageCount(newCount);
      try { localStorage.setItem('guestMessageCount', String(newCount)); } catch (e) {}

      // If user already exceeded quota, block further sends and show prompt
      if (newCount > GUEST_LIMIT) {
        setShowLoginAlert(true);
        return;
      }

      // If this send reaches the quota, allow it but show prompt afterwards
      if (newCount === GUEST_LIMIT) {
        setShowLoginAlert(true);
      }
    }

    // Stop any active streamer from previous message
    if (streamerRef.current && typeof streamerRef.current.stop === 'function') {
      streamerRef.current.stop();
      streamerRef.current = null;
    }

    console.log('Sending message:', message);
    console.log('Current session ID:', currentSessionId);
    console.log('Token present:', !!token);

    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
      file: selectedFile
    };

    setChatHistory(prev => [...prev, userMessage]);
    setMessage('');
    setIsLoading(true);

    try {
      let response;
      
      if (selectedFile) {
        // Handle file analysis first
        const formData = new FormData();
        formData.append('file', selectedFile);
        // Let the browser set the multipart Content-Type (with boundary)
        const formHeaders = token ? { Authorization: `Bearer ${token}` } : {};
        if (selectedFile.type.startsWith('image/')) {
          response = await axios.post(`${BACKEND_URL}/api/analyze-image`, formData, {
            headers: formHeaders
          });
        } else {
          response = await axios.post(`${BACKEND_URL}/api/analyze-file`, formData, {
            headers: formHeaders
          });
        }

        const analysisText = response?.data?.analysis || response?.data?.summary || (response?.data && JSON.stringify(response.data)) || 'No analysis available.';
        const analysisMessage = {
          role: 'assistant',
          content: `File Analysis: ${analysisText}`,
          timestamp: new Date().toISOString()
        };
        setChatHistory(prev => [...prev, analysisMessage]);
        setSelectedFile(null);
      }

      // Send the actual message
      console.log('Sending message to chat API...');
      console.log('Request payload:', { prompt: userMessage.content, sessionId: currentSessionId });
      console.log('Request headers:', { Authorization: `Bearer ${token}` });
      
      const reqHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      // Client-side simulated moderate-speed streaming (tunable)
  // show an immediate small placeholder so the user sees activity right away
  const assistantPlaceholder = { role: 'assistant', content: '...', timestamp: new Date().toISOString() };
      setChatHistory(prev => [...prev, assistantPlaceholder]);

      // perform normal axios POST to get full reply
      const chatResponse = await axios.post(`${BACKEND_URL}/api/chat`, {
        prompt: userMessage.content,
        sessionId: currentSessionId
      }, {
        headers: reqHeaders
      });

      if (chatResponse.status === 401 || chatResponse.status === 403 || chatResponse.data?.status === 'unauthenticated') {
        const unauthMessage = { role: 'assistant', content: 'Unauthenticated: please log in to continue and access full features.', timestamp: new Date().toISOString() };
        setChatHistory(prev => [...prev, unauthMessage]);
        setShowLoginAlert(true);
        setIsLoading(false);
        return;
      }

      const fullReply = chatResponse.data.reply || '';
  // tuned for snappier feel: larger chunks and shorter interval
  const CHUNK_SIZE = 16; // chars per chunk
  const CHUNK_MS = 18; // ms between chunks
      // Robust streamer state so streaming can be resumed/cleaned up reliably
      let idx = 0;
      const idxRef = { idx: 0 };
      const stoppedRef = { stopped: false };

      function stopStream() { stoppedRef.stopped = true; if (streamerRef.current) streamerRef.current = null; }

      // store streamer state
      streamerRef.current = {
        stop: stopStream,
        fullReply: fullReply,
        idxRef,
        stoppedRef,
        sessionIdFromResp: chatResponse.data.sessionId || null,
        intervalId: null,
        onEnd: () => {
          setIsLoading(false);
          if (chatResponse.data.sessionId) setCurrentSessionId(chatResponse.data.sessionId);
          fetchChatHistory();
        }
      };

      const streamInterval = setInterval(() => {
        if (stoppedRef.stopped) {
          clearInterval(streamInterval);
          streamerRef.current = null;
          setIsLoading(false);
          return;
        }
        if (idxRef.idx >= fullReply.length) {
          clearInterval(streamInterval);
          const s = streamerRef.current;
          if (s) {
            if (s.intervalId) clearInterval(s.intervalId);
            if (typeof s.onEnd === 'function') s.onEnd();
            streamerRef.current = null;
          }
          return;
        }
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
      if (streamerRef.current) streamerRef.current.intervalId = streamInterval;
    } catch (error) {
      console.error('Chat error:', error);
      // If backend returned 401/403, show unauthenticated message and prompt login
      if (error.response && (error.response.status === 401 || error.response.status === 403 || error.response.data?.status === 'unauthenticated')) {
        const unauthMessage = {
          role: 'assistant',
          content: 'Unauthenticated: please log in to continue and access full features.',
          timestamp: new Date().toISOString()
        };
        setChatHistory(prev => [...prev, unauthMessage]);
        setShowLoginAlert(true);
      } else {
        const errorMessage = {
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date().toISOString()
        };
        setChatHistory(prev => [...prev, errorMessage]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleStopChat = () => {
    setIsLoading(false);
    // stop simulated streamer if active
    if (streamerRef.current) {
      try {
        if (streamerRef.current.intervalId) clearInterval(streamerRef.current.intervalId);
        if (typeof streamerRef.current.stop === 'function') streamerRef.current.stop();
      } catch (e) { /* ignore */ }
      streamerRef.current = null;
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
    setIsUserAtBottom(true);
  };

  // cleanup on unmount: stop any active streamer or recognition
  useEffect(() => {
    return () => {
      if (streamerRef.current && typeof streamerRef.current.stop === 'function') {
        try { streamerRef.current.stop(); } catch (e) { /* ignore */ }
        streamerRef.current = null;
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) { /* ignore */ }
        recognitionRef.current = null;
      }
    };
  }, []);

  const handleDeleteSession = (sessionId) => {
    console.log('Deleting session:', sessionId);
    setSessionToDelete(sessionId);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteSession = async () => {
    if (!sessionToDelete) return;
    
    try {
      await axios.delete(`${BACKEND_URL}/api/chat/session/${sessionToDelete}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (currentSessionId === sessionToDelete) {
        handleNewChat();
      }
      
      fetchChatHistory();
      setDeleteDialogOpen(false);
      setSessionToDelete(null);
    } catch (error) {
      console.error('Error deleting session:', error);
    }
  };

  const handleClearAllChats = () => {
    setClearAllDialogOpen(true);
  };

  const confirmClearAllChats = async () => {
    try {
      await axios.delete(`${BACKEND_URL}/api/chat/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      handleNewChat();
      setSessions([]);
      setClearAllDialogOpen(false);
    } catch (error) {
      console.error('Error clearing all chats:', error);
    }
  };

  const loadSession = (sessionId) => {
    const session = sessions.find(s => s.sessionId === sessionId);
    if (session) {
      setChatHistory(session.messages || []);
      setCurrentSessionId(sessionId);
      if (isMobile) {
        setSidebarOpen(false);
      }
      // update URL with sessionId
      try {
        const params = new URLSearchParams(location.search);
        params.set('sessionId', sessionId);
        navigate({ pathname: location.pathname, search: params.toString() }, { replace: false });
      } catch (e) {
        // fallback
        navigate(`/chat?sessionId=${sessionId}`);
      }
    }
  };

  const fetchChatHistory = async () => {
    if (!token) return [];

    try {
      console.log('Fetching chat history...');
      const res = await axios.get(`${BACKEND_URL}/api/chat/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Chat history response:', res.data);
      console.log('Sessions data:', res.data.chatHistory);
      setSessions(res.data.chatHistory);
      if (res.data.chatHistory.length > 0) {
        console.log('First session:', res.data.chatHistory[0]);
        setCurrentSessionId(res.data.chatHistory[0].sessionId);
        setChatHistory(res.data.chatHistory[0].messages);
      } else {
        console.log('No chat history found, starting fresh');
        setCurrentSessionId(null);
        setChatHistory([]);
      }
      return res.data.chatHistory || [];
    } catch (error) {
      console.error('Failed to fetch chat history:', error);
      return [];
    }
  };

  // On mount / when token changes, if URL has sessionId, try to load that session after fetching history
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sessionIdFromUrl = params.get('sessionId');
    if (token) {
      (async () => {
        const sessions = await fetchChatHistory();
        if (sessionIdFromUrl && sessions && sessions.length > 0) {
          const found = sessions.find(s => s.sessionId === sessionIdFromUrl);
          if (found) loadSession(sessionIdFromUrl);
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, location.search]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const existing = params.get('sessionId');
      if (currentSessionId && existing !== currentSessionId) {
        params.set('sessionId', currentSessionId);
        navigate({ pathname: location.pathname, search: params.toString() }, { replace: false });
      }
      if (!currentSessionId && existing) {
        params.delete('sessionId');
        navigate({ pathname: location.pathname, search: params.toString() }, { replace: false });
      }
    } catch (e) {
      if (currentSessionId) navigate(`/chat?sessionId=${currentSessionId}`);
    }
  }, [currentSessionId, location.pathname, location.search, navigate]);

  return (
    <Box sx={{ 
      minHeight: '100vh',
      background: 'radial-gradient(circle at 10% 10%, #01060a 0%, #000000 30%, #000000 100%)',
      position: 'relative',
      overflow: 'hidden',
      color: '#ffffff'
    }}>
      {/* Background Pattern */}
      <Box sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundImage: 'radial-gradient(circle at 25% 25%, rgba(255,255,255,0.1) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(255,255,255,0.1) 0%, transparent 50%)',
        pointerEvents: 'none'
      }} />

      {/* Header */}
  <Box sx={{
    position: 'sticky',
    top: 0,
    zIndex: 1100,
  background: 'linear-gradient(90deg, rgba(0,20,30,0.6), rgba(0,10,20,0.6))',
  backdropFilter: 'blur(6px)',
  borderBottom: '1px solid rgba(0,255,200,0.06)',
  p: { xs: 1, sm: 2 },
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  minHeight: { xs: 64, sm: 72 }
  }}>
        <Grid container alignItems="center" spacing={2}>
          <Grid item>
            <IconButton 
              onClick={toggleSidebar} 
              sx={{ 
                color: '#fff',
                display: { xs: 'flex', md: 'none' }
              }}
            >
              <MenuIcon />
            </IconButton>
          </Grid>
          <Grid item xs>
              <Typography 
              variant={isMobile ? "h5" : "h4"} 
      sx={{
                fontWeight: 700, 
                color: '#ffffff',
                textShadow: '0 0 12px rgba(0,255,200,0.08), 0 0 20px rgba(0,160,255,0.04)',
                textAlign: { xs: 'center', sm: 'left' }
              }}
            >
              MaggieGPT
            </Typography>
          </Grid>
          <Grid item>
            {token ? (
              <Tooltip title={userProfile?.name || 'Profile'}>
                <IconButton onClick={() => setProfileDialogOpen(true)} sx={{ p: 0 }}>
                    <Avatar sx={{ bgcolor: '#00ffd5', color: '#fff', boxShadow: '0 0 12px rgba(0,255,200,0.25)' }}>{(userProfile?.name || 'U')[0]}</Avatar>
                </IconButton>
              </Tooltip>
            ) : (
                <Button
                variant="contained"
                onClick={() => navigate('/login')}
                sx={{
                  bgcolor: 'linear-gradient(90deg,#00ffd5,#00a3ff)',
                  ':hover': { bgcolor: 'linear-gradient(90deg,#00e6c9,#0088ff)' },
                  color: '#fff',
                  boxShadow: '0 6px 20px rgba(0,160,255,0.08)'
                }}
              >
                Login
              </Button>
            )}
          </Grid>
          <Grid item>
              <Button
                onClick={toggleSidebar}
                variant="outlined"
                sx={{
                  color: '#fff',
                  borderColor: 'rgba(0,255,200,0.14)',
                  '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.03)' },
                  display: { xs: 'none', md: 'inline-flex' }
                }}
              >
                History
              </Button>
          </Grid>
          <Grid item>
                <Button 
              onClick={handleNewChat} 
              variant="outlined" 
              sx={{ 
                  color: '#fff', 
                  borderColor: 'rgba(0,255,200,0.12)',
                  '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.03)' },
                display: { xs: 'none', sm: 'flex' }
              }}
            >
              New Chat
            </Button>
          </Grid>
        </Grid>
        </Box>

  <Box sx={{ display: 'flex', height: { xs: 'calc(100vh - 64px)', sm: 'calc(100vh - 72px)' } }}>
        {/* Sidebar - Mobile Drawer, Desktop Sidebar */}
        {isMobile ? (
          <Drawer
            anchor="left"
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            sx={{
              '& .MuiDrawer-paper': {
                width: { xs: '100%', sm: '100%' },
                maxWidth: { xs: '100%', sm: 320 },
                background: 'rgba(14,21,37,0.95)',
                backdropFilter: 'blur(10px)',
                border: 'none'
              }
            }}
          >
                         <Box sx={{ p: 2 }}>
               <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                 <Typography variant="h6" sx={{ color: '#fff' }}>Chat History</Typography>
                 <IconButton onClick={() => setSidebarOpen(false)} sx={{ color: '#fff' }}>
                   <CloseIcon />
          </IconButton>
        </Box>

               {/* Profile / logout removed from sidebar - accessible via header avatar */}
               
               {!token && (
                 <Paper sx={{ p: 2, mb: 2, background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))', color: '#fff' }}>
                   <Typography variant="body2" sx={{ mb: 1 }}>You're in guest mode. Log in to save chats.</Typography>
                   <Button href="/login" variant="contained" size="small" fullWidth sx={{ color: '#fff' }}>Login</Button>
                 </Paper>
               )}

               {token && (
                 <Box sx={{ mb: 2 }}>
                   <Button
                     onClick={handleClearAllChats}
                     variant="outlined"
                     color="error"
                     size="small"
                     fullWidth
                     startIcon={<ClearAllIcon />}
                     sx={{ mb: 1 }}
                   >
                     Clear All Chats
                   </Button>
                 </Box>
               )}

                <List sx={{ p: 0 }}>
                {sessions.map((session) => (
                  <ListItem key={session.sessionId} sx={{ p: 0, mb: 1 }}>
          <ListItemButton
                      onClick={() => loadSession(session.sessionId)}
                      selected={currentSessionId === session.sessionId}
          sx={{
            borderRadius: 1,
                background: currentSessionId === session.sessionId ? 'linear-gradient(90deg, rgba(0,255,200,0.04), rgba(0,160,255,0.02))' : 'transparent',
                '&:hover': { background: 'rgba(255,255,255,0.02)' }
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography variant="body2" sx={{ color: '#fff', fontSize: '0.875rem' }}>
                            {session.messages?.[0]?.content?.substring(0, 30) || 'New Chat'}...
                          </Typography>
                        }
                        secondary={
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                                {new Date(session.updatedAt).toLocaleDateString()}
                              </Typography>
                        }
                      />
                      <IconButton
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(session.sessionId);
                        }}
                        size="small"
                            sx={{ color: 'rgba(255,255,255,0.9)' }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </Box>
          </Drawer>
        ) : (
                     <Box sx={{ 
                     width: sidebarOpen ? 300 : 0, 
                     display: sidebarOpen ? 'block' : 'none',
                     border: '1px solid rgba(0,255,200,0.05)',
                    borderRadius: 2,
                    p: 2,
                     background: 'linear-gradient(180deg, rgba(2,6,10,0.9), rgba(1,2,4,0.85))',
                     backdropFilter: 'blur(6px)',
                     height: '100%',
                     overflowY: 'auto',
                     transition: 'width 0.3s ease'
                   }}>
            {/* Profile / logout removed from sidebar - accessible via header avatar */}

             <Typography variant="subtitle1" sx={{ color: '#fff', mb: 2, fontWeight: 600 }}>
               Chat History
             </Typography>
             
             {!token && (
               <Paper sx={{ p: 2, mb: 2, background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))', color: '#fff' }}>
                 <Typography variant="body2" sx={{ mb: 1 }}>You're in guest mode. Log in to save chats.</Typography>
                 <Button href="/login" variant="contained" size="small" fullWidth sx={{ background: 'linear-gradient(90deg,#00ffd5,#00a3ff)', color: '#fff' }}>Login</Button>
               </Paper>
             )}

             {token && (
               <Box sx={{ mb: 2 }}>
                 <Button
                   onClick={handleClearAllChats}
                   variant="outlined"
                   color="error"
                   size="small"
                   fullWidth
                   startIcon={<ClearAllIcon />}
                   sx={{ mb: 1 }}
                 >
                   Clear All Chats
                 </Button>
               </Box>
             )}

            <List sx={{ p: 0 }}>
              {sessions.sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt)).map((session) => (
                <ListItem key={session.sessionId} sx={{ p: 0, mb: 1 }}>
                  <ListItemButton
                    onClick={() => loadSession(session.sessionId)}
                    selected={currentSessionId === session.sessionId}
                    sx={{
                      borderRadius: 1,
                      background: currentSessionId === session.sessionId ? 'linear-gradient(90deg, rgba(0,255,200,0.04), rgba(0,160,255,0.02))' : 'transparent',
                      '&:hover': { background: 'rgba(255,255,255,0.02)' }
                    }}
                  >
                    <ListItemText
                        primary={
                          <Typography variant="body2" sx={{ color: '#fff', fontSize: '0.875rem' }}>
                            {session.messages?.[0]?.content?.substring(0, 30) || session.messages?.[0]?.content || 'New Chat'}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                            {new Date(session.updatedAt).toLocaleString()}
                          </Typography>
                        }
                    />
                    <IconButton
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSession(session.sessionId);
                      }}
                      size="small"
                      sx={{ color: 'rgba(255,255,255,0.9)' }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {/* Main Chat Area */}
        <Box sx={{ 
          flex: 1, 
          display: 'flex', 
          flexDirection: 'column',
          p: { xs: 1, sm: 2 }
        }}>
          {/* Chat Messages */}
            <Box sx={{ 
            flex: 1, 
            overflowY: 'auto', 
            mb: { xs: 1, sm: 2 },
            px: { xs: 0, sm: 1 }
          }} ref={messagesContainerRef} onScroll={() => {
              try {
                const c = messagesContainerRef.current;
                if (!c) return;
                const distanceFromBottom = c.scrollHeight - c.scrollTop - c.clientHeight;
                setIsUserAtBottom(distanceFromBottom < 150);
              } catch (e) {}
            }}>
            {chatHistory.length === 0 ? (
              <Box sx={{ 
                textAlign: 'center', 
                mt: 8,
                color: '#fff'
              }}>
                <Typography variant="h5" sx={{ mb: 2, fontWeight: 300 }}>
                  Welcome to MaggieGPT
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.8 }}>
                  Start a conversation by typing a message below
                </Typography>
            </Box>
          ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {chatHistory.map((msg, index) => (
                  <Box
                    key={index}
                    sx={{
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      mb: { xs: 1, sm: 2 }
                    }}
                  >
                    <Paper
                      sx={{
                        p: { xs: 1, sm: 1.5, md: 2 },
                        maxWidth: { xs: '90%', sm: '85%', md: '70%' },
                        background: msg.role === 'user' 
                          ? 'linear-gradient(90deg,#00ffd5,#00a3ff)'
                          : 'linear-gradient(90deg, rgba(0,255,200,0.02), rgba(0,160,255,0.02))',
                        color: '#fff',
                        borderRadius: 3,
                        backdropFilter: 'blur(6px)',
                        border: '1px solid rgba(0,255,200,0.06)',
                        boxShadow: msg.role === 'user' ? '0 6px 24px rgba(0,160,255,0.08)' : 'none'
                      }}
                    >
                      <Box sx={{
                        lineHeight: 1.6,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        color: '#fff'
                      }}>
                        {renderMessageContent(msg.content, `msg-${index}`)}
                      </Box>
                      {msg.file && (
                        <Box sx={{ mt: 1, p: 1, background: 'rgba(255,255,255,0.1)', borderRadius: 1 }}>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                            📎 {msg.file.name}
                  </Typography>
                        </Box>
                      )}
                    </Paper>
                </Box>
              ))}
                {isLoading && (
                  <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <Paper sx={{
                      p: { xs: 1.5, sm: 2 },
                      background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))',
                      color: '#fff',
                      borderRadius: 3,
                      backdropFilter: 'blur(6px)'
                    }}>
                      <Typography variant="body1" sx={{ color: '#fff' }}>Thinking...</Typography>
                    </Paper>
                </Box>
              )}
              </Box>
          )}
            <div ref={messagesEndRef} />
        </Box>

          {/* Message Input */}
          <Box sx={{ 
            maxWidth: { xs: '100%', sm: 800, md: 900 },
            mx: 'auto',
            width: '100%',
            px: { xs: 0, sm: 1 }
          }}>
            <Paper sx={{
              p: { xs: 1, sm: 1.5, md: 2 },
              background: 'linear-gradient(180deg, rgba(2,6,10,0.7), rgba(1,2,4,0.6))',
              backdropFilter: 'blur(6px)',
              border: '1px solid rgba(0,255,200,0.04)',
              borderRadius: { xs: 2, sm: 3 }
            }}>
              {/* File Display */}
      {selectedFile && (
                <Box sx={{ mb: { xs: 1.5, sm: 2 }, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Chip
                      label={selectedFile.name}
                      onDelete={() => setSelectedFile(null)}
                      sx={{
          background: 'linear-gradient(90deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))',
          color: '#fff',
          '& .MuiChip-deleteIcon': { color: '#00ffd5' }
                      }}
                    />
                </Box>
              )}

              {/* Input Field */}
              {/* Remaining guest messages indicator */}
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
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
              sx={{
                  '& .MuiOutlinedInput-root': {
        color: '#fff',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                    '&.Mui-focused fieldset': { borderColor: '#fff' },
          '& .MuiInputBase-input::placeholder': { color: 'rgba(255,255,255,0.65)' }
                  }
                }}
              />

              {/* Action Buttons */}
              <Box sx={{ 
                display: 'flex', 
                gap: { xs: 0.5, sm: 1 }, 
                mt: { xs: 1.5, sm: 2 },
                flexWrap: 'wrap',
                justifyContent: { xs: 'space-between', sm: 'flex-start' }
              }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                  accept="image/*,.pdf,.doc,.docx,.txt"
                />
                
          <Button
                  variant="outlined"
                  onClick={() => fileInputRef.current.click()}
                  startIcon={<AttachFileIcon />}
                  size={isSmallMobile ? "small" : "medium"}
                  sx={{
            color: '#fff',
            borderColor: 'rgba(255,255,255,0.08)',
            '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.02)' },
                    minWidth: { xs: 'auto', sm: 'auto' }
                  }}
                >
                  {isSmallMobile ? 'File' : 'Upload'}
                </Button>

                <Button
                  variant="outlined"
                  onClick={handleVoiceInput}
                  startIcon={<MicIcon />}
                  color={isRecording ? 'error' : 'inherit'}
                  size={isSmallMobile ? "small" : "medium"}
                  sx={{
                      color: isRecording ? '#ff6b6b' : '#fff',
                      borderColor: isRecording ? 'rgba(255,107,107,0.6)' : 'rgba(255,255,255,0.08)',
                      '&:hover': { 
                        borderColor: isRecording ? 'rgba(255,107,107,0.8)' : '#00ffd5', 
                        backgroundColor: 'rgba(0,255,200,0.02)' 
                      },
                      minWidth: { xs: 'auto', sm: 'auto' }
                    }}
                >
                  {isSmallMobile ? 'Voice' : 'Voice Input'}
                </Button>

                <Box sx={{ flex: 1 }} />

                <Button
                  variant="outlined"
                  onClick={handleStopChat}
                  disabled={!isLoading && !isRecording}
                  startIcon={<StopIcon />}
                  size={isSmallMobile ? "small" : "medium"}
                  sx={{
                      color: '#fff',
                      borderColor: 'rgba(255,255,255,0.08)',
                      '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.02)' },
                      '&:disabled': { color: 'rgba(255,255,255,0.35)', borderColor: 'rgba(255,255,255,0.04)' },
                      minWidth: { xs: 'auto', sm: 'auto' }
                    }}
                >
                  Stop
                </Button>

                                <Button
                  variant="contained"
                  onClick={handleSendMessage}
                  disabled={(!message.trim() && !selectedFile) || isLoading}
                  startIcon={<SendIcon />}
                  size={isSmallMobile ? "small" : "medium"}
                  sx={{
                                    background: 'linear-gradient(90deg,#00ffd5,#00a3ff)',
                                    color: '#fff',
                                    '&:hover': { 
                                      background: 'linear-gradient(90deg,#00e6c9,#0088ff)' 
                                    },
                                    '&:disabled': { 
                                      background: 'rgba(255,255,255,0.02)',
                                      color: 'rgba(255,255,255,0.4)' 
                                    },
                    minWidth: { xs: 'auto', sm: 'auto' }
                  }}
                >
                  Send
                </Button>
              </Box>
            </Paper>
          </Box>
      {/* Scroll to latest FAB when user scrolled up */}
      {!isUserAtBottom && (
        <Fab
          color="primary"
          size="small"
          onClick={() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); setIsUserAtBottom(true); }}
          sx={{ position: 'fixed', right: 20, bottom: 110, zIndex: 1200, background: 'linear-gradient(135deg, #00a3ff 0%, #00ffd5 100%)' }}
          aria-label="Scroll to latest"
        >
          <ArrowDownwardIcon />
        </Fab>
      )}
      
      {/* Login prompt snackbar for guest limit */}
      <Snackbar open={showLoginAlert} autoHideDuration={8000} onClose={() => setShowLoginAlert(false)}>
        <Alert onClose={() => setShowLoginAlert(false)} severity="info" sx={{ width: '100%', color: '#fff', background: 'linear-gradient(90deg,#00a3ff,#00ffd5)' }}>
          {guestMessageCount > GUEST_LIMIT ? (
            <span style={{ color: '#001' }}>You have reached the message limit for guests. Please log in to continue.</span>
          ) : (
            <span style={{ color: '#001' }}>You are using guest mode. Login to continue after {GUEST_LIMIT} messages.</span>
          )}
        </Alert>
      </Snackbar>
      <Snackbar open={copySnackbarOpen} autoHideDuration={2000} onClose={() => setCopySnackbarOpen(false)}>
        <Alert onClose={() => setCopySnackbarOpen(false)} severity="success" sx={{ width: '100%', color: '#001' }}>
          Copied to clipboard
        </Alert>
      </Snackbar>
        </Box>
      </Box>

      {/* Mobile FAB for New Chat */}
      {isMobile && (
        <Fab
          color="primary"
          aria-label="new chat"
          onClick={handleNewChat}
          size={isSmallMobile ? "medium" : "large"}
          sx={{
            position: 'fixed',
            bottom: { xs: 20, sm: 16 },
            right: { xs: 20, sm: 16 },
            background: 'linear-gradient(135deg, #00a3ff 0%, #00ffd5 100%)',
            color: '#001',
            '&:hover': { background: 'linear-gradient(135deg, #00e6c9 0%, #0088ff 100%)' },
            zIndex: 1000,
            boxShadow: '0 8px 28px rgba(0,160,255,0.12)'
          }}
        >
          <AddIcon />
        </Fab>
      )}

      {/* Delete Session Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
            <DialogTitle sx={{ color: '#000' }}>Delete Chat Session</DialogTitle>
            <DialogContent>
              <Typography sx={{ color: '#000' }}>Are you sure you want to delete this chat session? This action cannot be undone.</Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDeleteDialogOpen(false)} sx={{ color: '#000' }}>Cancel</Button>
              <Button onClick={confirmDeleteSession} sx={{ color: '#000' }} variant="contained">Delete</Button>
            </DialogActions>
      </Dialog>

      {/* Clear All Chats Dialog */}
      <Dialog open={clearAllDialogOpen} onClose={() => setClearAllDialogOpen(false)}>
        <DialogTitle sx={{ color: '#fff' }}>Clear All Chats</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: '#fff' }}>Are you sure you want to clear all chat sessions? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setClearAllDialogOpen(false)} sx={{ color: '#fff' }}>Cancel</Button>
          <Button onClick={confirmClearAllChats} color="error" variant="contained">Clear All</Button>
        </DialogActions>
      </Dialog>

      {/* Profile Dialog */}
      <Dialog open={profileDialogOpen} onClose={() => setProfileDialogOpen(false)}>
            <DialogTitle sx={{ color: '#000' }}>Profile</DialogTitle>
            <DialogContent>
              {userProfile ? (
                <Box sx={{ minWidth: 300 }}>
                  <Typography variant="h6" sx={{ color: '#000' }}>{userProfile.name}</Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(0,0,0,0.7)' }}>{userProfile.email}</Typography>
                </Box>
              ) : (
                <Typography sx={{ color: '#000' }}>Unable to load profile.</Typography>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setProfileDialogOpen(false)} sx={{ color: '#000' }}>Close</Button>
              <Button onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('guestMessageCount'); window.location.href = '/'; }} color="error" sx={{ color: '#000' }}>Logout</Button>
            </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ChatPage;

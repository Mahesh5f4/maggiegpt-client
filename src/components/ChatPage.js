import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppBar, Toolbar, Container, Box, Paper, Snackbar, Alert, Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, IconButton, Drawer } from '@mui/material';
import { Login as LoginIcon, Logout as LogoutIcon, Menu as MenuIcon, Add as AddIcon, AccountCircle as AccountCircleIcon } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

import ChatHistory from './ChatHistory';
import InputBox from './InputBox';
import MUIChatWindow from './mui/ChatWindow';
import MUIChatInput from './mui/ChatInput';
import { useChat } from '../hooks/useChat';
import { AuthContext } from '../context/AuthContext';
import Sidebar from './Sidebar';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';

const BACKEND_URL = 'http://localhost:5000';

const ChatPage = () => {
  const navigate = useNavigate();
  const { token: ctxToken, isAuthenticated, logout } = useContext(AuthContext);
  const location = useLocation();

  const token = useMemo(() => ctxToken || localStorage.getItem('token'), [ctxToken]);
  const { state, setState, actions } = useChat(token);
  const { chatHistory, sessions, currentSessionId, isLoading, guestMessageCount, showLoginAlert } = state;
  const { setChatHistory, setCurrentSessionId, setShowLoginAlert } = setState;
  const { fetchChatHistory, startNewChat, deleteSession, clearAllChats, sendMessage, stopStreaming } = actions;

  const { isRecording, start: startVoice, stop: stopVoice } = useVoiceRecognition();

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('sidebarOpen');
      if (saved !== null) return JSON.parse(saved);
    } catch {}
    try {
      return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(min-width: 960px)').matches;
    } catch {}
    return false;
  });
  const [isUserAtBottom, setIsUserAtBottom] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState('');
  const [userProfile, setUserProfile] = useState(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [clearAllDialogOpen, setClearAllDialogOpen] = useState(false);
  
  const fileInputRef = useRef();
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const isSmallMobile = false; // simplified for layout demo
  const GUEST_LIMIT = 5;

  useEffect(() => {
    try { localStorage.setItem('sidebarOpen', JSON.stringify(sidebarOpen)); } catch {}
  }, [sidebarOpen]);

  useEffect(() => {
    async function fetchProfile() {
      try {
        if (!token) return;
        const res = await axios.get(`${BACKEND_URL}/api/profile`, { headers: { Authorization: `Bearer ${token}` } });
        setUserProfile(res.data);
      } catch {
        setUserProfile(null);
      }
    }
    fetchProfile();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    axios.get(`${BACKEND_URL}/api/health`).then(() => fetchChatHistory()).catch(() => {});
  }, [token, fetchChatHistory]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sessionIdFromUrl = params.get('sessionId');
      (async () => {
      if (!token) return;
      const list = await fetchChatHistory();
      if (sessionIdFromUrl && list && list.length > 0) {
        const found = list.find(s => s.sessionId === sessionIdFromUrl);
        if (found) {
          setChatHistory(found.messages || []);
          setCurrentSessionId(found.sessionId);
        }
        }
      })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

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
    } catch {
      if (currentSessionId) navigate(`/chat?sessionId=${currentSessionId}`);
    }
  }, [currentSessionId, location.pathname, location.search, navigate]);

  useEffect(() => {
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
    } catch {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isUserAtBottom]);

  const handleToggleSidebar = () => setSidebarOpen(prev => !prev);
  const handleOpenProfile = () => setProfileDialogOpen(true);
  const handleLogin = () => navigate('/login');
  const handleNewChat = () => { startNewChat(); setMessage(''); setSelectedFile(null); if (sidebarOpen) setSidebarOpen(false); };
  const handleLogout = () => { logout(); navigate('/'); };
  const handleSelectSession = (sid) => { const s = sessions.find(x => x.sessionId === sid); if (!s) return; setChatHistory(s.messages || []); setCurrentSessionId(sid); if (sidebarOpen) setSidebarOpen(false); };
  const handleDeleteSession = (sid) => { setSessionToDelete(sid); setDeleteDialogOpen(true); };
  const confirmDeleteSession = async () => { if (!sessionToDelete) return; await deleteSession(sessionToDelete); setDeleteDialogOpen(false); setSessionToDelete(null); };
  const handleClearAllChats = () => setClearAllDialogOpen(true);
  const confirmClearAllChats = async () => { await clearAllChats(); setClearAllDialogOpen(false); };

  const handleSelectFile = (e) => { const file = e.target.files?.[0]; if (file) { setSelectedFile(file); setMessage(prev => prev + ` [File: ${file.name}]`); } };
  const handleRemoveFile = () => setSelectedFile(null);

  const onScroll = () => {
    try { const c = messagesContainerRef.current; if (!c) return; const d = c.scrollHeight - c.scrollTop - c.clientHeight; setIsUserAtBottom(d < 150); } catch {}
  };

  const onCopyCode = async (code) => { try { await navigator.clipboard.writeText(code); } catch {} };

  const handleVoiceToggle = () => { if (isRecording) { stopVoice(); } else { startVoice(); } };
  const handleStopChat = () => { stopStreaming(); if (isRecording) stopVoice(); setIsUserAtBottom(true); };
  const handleSendMessage = ({ text, file }) => { sendMessage({ message: text, selectedFile: file }); setMessage(''); setSelectedFile(null); };

  return (
    <>
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', color: 'text.primary' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar sx={{ mx: 'auto', width: '100%', maxWidth: 1200 }}>
          <IconButton onClick={handleToggleSidebar} sx={{ mr: 1, display: { xs: 'inline-flex', md: 'none' } }} aria-label="Open menu">
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>MaggieGPT</Typography>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button onClick={handleNewChat} startIcon={<AddIcon />} variant="outlined" size="small" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>New Chat</Button>
            {isAuthenticated ? (
              <>
                <IconButton onClick={() => setProfileDialogOpen(true)} aria-label="Profile">
                  <AccountCircleIcon />
                </IconButton>
                <Button onClick={handleLogout} startIcon={<LogoutIcon />} variant="contained" size="small">Logout</Button>
              </>
            ) : (
              <Button onClick={handleLogin} startIcon={<LoginIcon />} variant="contained" size="small">Login</Button>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {!token && (
        <Paper square elevation={0} sx={{ position: 'sticky', top: 64, zIndex: (t) => t.zIndex.appBar - 1, borderBottom: 1, borderColor: 'divider' }}>
          <Container maxWidth="md" sx={{ py: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="primary.main">
                Guest mode: {Math.max(0, GUEST_LIMIT - guestMessageCount)} messages left. Log in for unlimited chat and history.
              </Typography>
              <Button onClick={handleLogin} variant="contained" size="small" startIcon={<LoginIcon />}>Login</Button>
            </Box>
          </Container>
        </Paper>
      )}

      <Container maxWidth="lg" sx={{ px: { xs: 1, sm: 2 } }}>
        <Box sx={{ display: 'flex', gap: 2, py: 2 }}>
          <Drawer
            variant="permanent"
            open
            sx={{
              display: { xs: 'none', md: 'block' },
              '& .MuiDrawer-paper': {
                position: 'relative',
                width: 300,
                boxSizing: 'border-box',
                background: 'linear-gradient(180deg, rgba(2,6,10,0.9), rgba(1,2,4,0.85))',
                borderRight: '1px solid rgba(0,255,200,0.05)'
              }
            }}
          >
            <Box sx={{ p: 2, height: '100%' }}>
              <Sidebar isMobile={false} open token={token} sessions={sessions} currentSessionId={currentSessionId} onSelectSession={handleSelectSession} onDeleteSession={handleDeleteSession} onClearAll={confirmClearAllChats} />
            </Box>
          </Drawer>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <MUIChatWindow messages={chatHistory} isLoading={isLoading} />
          </Box>
        </Box>
      </Container>

      <Sidebar isMobile open={sidebarOpen} onClose={() => setSidebarOpen(false)} token={token} sessions={sessions} currentSessionId={currentSessionId} onSelectSession={(sid) => { handleSelectSession(sid); setSidebarOpen(false); }} onDeleteSession={handleDeleteSession} onClearAll={confirmClearAllChats} />

      <MUIChatInput onSend={(text) => handleSendMessage({ text, file: selectedFile })} disabled={isLoading} onSelectFile={(file) => setSelectedFile(file)} />
    </Box>

      <Snackbar open={showLoginAlert} autoHideDuration={8000} onClose={() => setShowLoginAlert(false)}>
        <Alert onClose={() => setShowLoginAlert(false)} severity="info" sx={{ width: '100%', color: '#fff', background: 'linear-gradient(90deg,#00a3ff,#00ffd5)' }}>
          {guestMessageCount > 5 ? (
            <span style={{ color: '#001' }}>You have reached the message limit for guests. Please log in to continue.</span>
          ) : (
            <span style={{ color: '#001' }}>You are using guest mode. Login to continue after 5 messages.</span>
          )}
        </Alert>
      </Snackbar>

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
    </>
  );
};

export default ChatPage;



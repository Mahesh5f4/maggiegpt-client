import React from 'react';
import { Box, Grid, IconButton, Typography, Tooltip, Avatar, Button } from '@mui/material';
import { Menu as MenuIcon } from '@mui/icons-material';

export default function ChatHeader({ isMobile, onToggleSidebar, token, userProfile, onOpenProfile, onLogin, onNewChat }) {
  return (
    <Box sx={{
      position: 'sticky', top: 0, zIndex: 1100,
      background: 'linear-gradient(90deg, rgba(0,20,30,0.6), rgba(0,10,20,0.6))',
      backdropFilter: 'blur(6px)', borderBottom: '1px solid rgba(0,255,200,0.06)',
      p: { xs: 1, sm: 2 }, boxSizing: 'border-box', display: 'flex', alignItems: 'center', minHeight: { xs: 64, sm: 72 }
    }}>
      <Grid container alignItems="center" spacing={2}>
        <Grid item>
          <IconButton onClick={onToggleSidebar} sx={{ color: '#fff', display: { xs: 'flex', md: 'none' } }}>
            <MenuIcon />
          </IconButton>
        </Grid>
        <Grid item xs>
          <Typography variant={isMobile ? 'h5' : 'h4'} sx={{ fontWeight: 700, color: '#ffffff', textShadow: '0 0 12px rgba(0,255,200,0.08), 0 0 20px rgba(0,160,255,0.04)', textAlign: { xs: 'center', sm: 'left' } }}>
            MaggieGPT
          </Typography>
        </Grid>
        <Grid item>
          {token ? (
            <Tooltip title={userProfile?.name || 'Profile'}>
              <IconButton onClick={onOpenProfile} sx={{ p: 0 }}>
                <Avatar sx={{ bgcolor: '#00ffd5', color: '#fff', boxShadow: '0 0 12px rgba(0,255,200,0.25)' }}>{(userProfile?.name || 'U')[0]}</Avatar>
              </IconButton>
            </Tooltip>
          ) : (
            <Button variant="contained" onClick={onLogin} sx={{ bgcolor: 'linear-gradient(90deg,#00ffd5,#00a3ff)', ':hover': { bgcolor: 'linear-gradient(90deg,#00e6c9,#0088ff)' }, color: '#fff', boxShadow: '0 6px 20px rgba(0,160,255,0.08)' }}>
              Login
            </Button>
          )}
        </Grid>
        <Grid item>
          <Button onClick={onToggleSidebar} variant="outlined" sx={{ color: '#fff', borderColor: 'rgba(0,255,200,0.14)', '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.03)' }, display: { xs: 'none', md: 'inline-flex' } }}>
            History
          </Button>
        </Grid>
        <Grid item>
          <Button onClick={onNewChat} variant="outlined" sx={{ color: '#fff', borderColor: 'rgba(0,255,200,0.12)', '&:hover': { borderColor: '#00ffd5', backgroundColor: 'rgba(0,255,200,0.03)' }, display: { xs: 'none', sm: 'flex' } }}>
            New Chat
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
}



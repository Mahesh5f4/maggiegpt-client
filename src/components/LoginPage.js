import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import {
  TextField,
  Button,
  Grid,
  Typography,
  Container,
  CircularProgress,
  Paper,
  Box,
  InputAdornment,
  IconButton
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';

  const BACKEND_URL = 'http://localhost:5000';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [is2FA, setIs2FA] = useState(false);  // To track if 2FA is required
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  
  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email || (!is2FA && !password)) {
      setError("Email and password are required.");
      return;
    }

    try {
      setLoading(true);
      if (!is2FA) {
        const response = await axios.post(`${BACKEND_URL}/api/login`, { email, password }, { withCredentials: true });
        if (response.data?.is2FA) {
          setIs2FA(true);
          setError('A 2FA code was sent to your email. Enter it below.');
          setLoading(false);
          return;
        } else if (response.data?.accessToken) {
          login(response.data.accessToken);
          if (response.data?.refreshToken) localStorage.setItem('refreshToken', response.data.refreshToken);
          setLoading(false);
          navigate('/chat');
        } else if (response.data?.token) {
          login(response.data.token);
          setLoading(false);
          navigate('/chat');
        } else {
          setError('Unexpected response from server.');
          setLoading(false);
        }
      } else {
        const response = await axios.post(`${BACKEND_URL}/api/verify-2fa`, { email, code: twoFactorCode }, { withCredentials: true });
        const token = response.data?.accessToken || response.data?.token;
        if (token) {
          login(token);
          if (response.data?.refreshToken) localStorage.setItem('refreshToken', response.data.refreshToken);
          setLoading(false);
          navigate('/chat');
        } else {
          setError('Invalid server response.');
          setLoading(false);
        }
      }
    } catch (error) {
      setError(error?.response?.data?.message || 'Login failed. Please try again.');
      console.error('Login failed:', error);
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${BACKEND_URL}/api/auth/google`;
  };

  
  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#121212',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #0f0f0f, #1f1f1f)',
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={10}
          sx={{
            p: 4,
            backdropFilter: 'blur(12px)',
            backgroundColor: 'rgba(30, 30, 30, 0.75)',
            borderRadius: 4,
            boxShadow: '0 0 25px rgba(0, 173, 181, 0.3)',
            color: '#E0E0E0'
          }}
        >
          <Typography variant="h4" gutterBottom align="center" sx={{ color: '#00ADB5' }}>
            {is2FA ? 'Verify 2FA Code' : 'Login'}
          </Typography>
          
          <form onSubmit={handleLogin}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  label="Email"
                  variant="outlined"
                  fullWidth
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  sx={{ input: { color: '#E0E0E0' }, label: { color: '#9e9e9e' } }}
                />
              </Grid>
              {!is2FA && (
              <Grid item xs={12}>
                <TextField
                  label="Password"
                  variant="outlined"
                  fullWidth
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  InputProps={{
                    style: { backgroundColor: '#333', color: '#E0E0E0' },
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          edge="end"
                          onClick={() => setShowPassword(!showPassword)}
                          sx={{ color: '#E0E0E0' }}
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              )}

              {/* Display 2FA input if required */}
              {is2FA && (
                <Grid item xs={12}>
                  <TextField
                    label="2FA Code"
                    variant="outlined"
                    fullWidth
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value)}
                    required
                    sx={{ input: { color: '#E0E0E0' }, label: { color: '#9e9e9e' } }}
                  />
                </Grid>
              )}

              {error && (
                <Grid item xs={12}>
                  <Typography color="error" align="center" sx={{ color: '#ff4081' }}>
                    {error}
                  </Typography>
                </Grid>
              )}

              <Grid item xs={12}>
                <Button
                  variant="contained"
                  fullWidth
                  type="submit"
                  disabled={loading}
                  sx={{
                    bgcolor: '#00ADB5',
                    ':hover': { bgcolor: '#00cfd6' },
                    fontWeight: 'bold',
                    color: '#fff',
                  }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : is2FA ? 'Verify 2FA' : 'Login'}
                </Button>
              </Grid>
              {!is2FA && (
              <Grid item xs={12}>
                <Button variant="outlined" fullWidth onClick={handleGoogleLogin} sx={{ color: '#E0E0E0', borderColor: '#00ADB5' }}>Continue with Google</Button>
              </Grid>
              )}
            </Grid>
          </form>
          
          <Box mt={3} textAlign="center">
            <Typography variant="body2" sx={{ color: '#aaa' }}>
              Don't have an account?{' '}
              <a href="/register" style={{ color: '#00ADB5', textDecoration: 'none' }}>
                Register here
              </a>
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default LoginPage;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  Card,
  CardContent,
  IconButton,
  Snackbar,
  Alert,
  Divider,
} from '@mui/material';
import {
  VideoCall,
  ScreenShare,
  Chat,
  People,
  Settings,
  GitHub,
} from '@mui/icons-material';
import { useSocket } from '../contexts/SocketContext';
import { useMedia } from '../contexts/MediaContext';

const Home = () => {
  const [roomId, setRoomId] = useState('');
  const [userName, setUserName] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { connected, error: socketError } = useSocket();
  const { getDevices, mediaError } = useMedia();

  useEffect(() => {
    // Get available devices on component mount
    getDevices();
    
    // Generate random room ID if none provided
    if (!roomId) {
      setRoomId(generateRoomId());
    }
    
    // Get user name from localStorage if available
    const savedUserName = localStorage.getItem('userName');
    if (savedUserName) {
      setUserName(savedUserName);
    }
  }, [getDevices, roomId]);

  const generateRoomId = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  const handleJoinRoom = async () => {
    if (!roomId.trim()) {
      setError('Please enter a room ID');
      return;
    }
    
    if (!userName.trim()) {
      setError('Please enter your name');
      return;
    }
    
    if (!connected) {
      setError('Not connected to server. Please try again.');
      return;
    }

    setIsJoining(true);
    setError('');
    
    try {
      // Save user name to localStorage
      localStorage.setItem('userName', userName.trim());
      
      // Navigate to room
      navigate(`/room/${roomId.trim()}`, {
        state: { userName: userName.trim() }
      });
    } catch (err) {
      console.error('Error joining room:', err);
      setError('Failed to join room. Please try again.');
      setIsJoining(false);
    }
  };

  const handleCreateNewRoom = () => {
    setRoomId(generateRoomId());
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter') {
      handleJoinRoom();
    }
  };

  const features = [
    {
      icon: <VideoCall sx={{ fontSize: 40 }} />,
      title: 'HD Video Calling',
      description: 'Crystal clear video calls with multiple participants'
    },
    {
      icon: <ScreenShare sx={{ fontSize: 40 }} />,
      title: 'Screen Sharing',
      description: 'Share your screen with all participants instantly'
    },
    {
      icon: <Chat sx={{ fontSize: 40 }} />,
      title: 'Real-time Chat',
      description: 'Send messages during your video calls'
    },
    {
      icon: <People sx={{ fontSize: 40 }} />,
      title: 'Multiple Participants',
      description: 'Connect with multiple people simultaneously'
    }
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box textAlign="center" mb={6}>
        <Typography variant="h2" component="h1" gutterBottom sx={{ fontWeight: 'bold', color: 'white' }}>
          Video Meeting App
        </Typography>
        <Typography variant="h5" color="text.secondary" sx={{ mb: 4 }}>
          Connect, collaborate, and communicate with ease
        </Typography>
      </Box>

      <Grid container spacing={4} justifyContent="center">
        <Grid item xs={12} md={6}>
          <Paper elevation={3} sx={{ p: 4, backgroundColor: 'background.paper' }}>
            <Typography variant="h4" gutterBottom textAlign="center">
              Join a Meeting
            </Typography>
            
            <Box sx={{ mt: 3 }}>
              <TextField
                fullWidth
                label="Your Name"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                onKeyPress={handleKeyPress}
                margin="normal"
                variant="outlined"
                required
                disabled={isJoining}
              />
              
              <TextField
                fullWidth
                label="Room ID"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                onKeyPress={handleKeyPress}
                margin="normal"
                variant="outlined"
                required
                disabled={isJoining}
                helperText="Enter an existing room ID or use the generated one"
              />
              
              <Box sx={{ mt: 3, display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleJoinRoom}
                  disabled={isJoining || !connected}
                  sx={{ flex: 1 }}
                  startIcon={<VideoCall />}
                >
                  {isJoining ? 'Joining...' : 'Join Room'}
                </Button>
                
                <Button
                  variant="outlined"
                  size="large"
                  onClick={handleCreateNewRoom}
                  disabled={isJoining}
                  sx={{ flex: 1 }}
                >
                  New Room
                </Button>
              </Box>
              
              {!connected && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  Connecting to server...
                </Alert>
              )}
              
              {socketError && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  Connection error: {socketError}
                </Alert>
              )}
              
              {mediaError && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  Media access: {mediaError}
                </Alert>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Divider sx={{ my: 6, backgroundColor: 'rgba(255,255,255,0.1)' }} />

      <Box textAlign="center" mb={4}>
        <Typography variant="h4" gutterBottom sx={{ color: 'white' }}>
          Features
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {features.map((feature, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card 
              sx={{ 
                height: '100%', 
                textAlign: 'center',
                backgroundColor: 'background.paper',
                transition: 'transform 0.3s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-5px)'
                }
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ color: 'primary.main', mb: 2 }}>
                  {feature.icon}
                </Box>
                <Typography variant="h6" gutterBottom>
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {feature.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Box textAlign="center" mt={6}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Built with React, Node.js, and WebRTC
        </Typography>
        <IconButton 
          color="primary" 
          href="https://github.com" 
          target="_blank"
          sx={{ 
            '&:hover': {
              transform: 'scale(1.1)'
            }
          }}
        >
          <GitHub />
        </IconButton>
      </Box>

      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={() => setError('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={() => setError('')} severity="error" sx={{ width: '100%' }}>
          {error}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Home;
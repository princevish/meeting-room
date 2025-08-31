import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  IconButton,
  Typography,
  Paper,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  Chip,
} from '@mui/material';
import {
  Mic,
  MicOff,
  Videocam,
  VideocamOff,
  ScreenShare,
  StopScreenShare,
  CallEnd,
  Chat as ChatIcon,
  People,
  Settings as SettingsIcon,
  Upload,
} from '@mui/icons-material';
import { useSocket } from '../contexts/SocketContext';
import { useMedia } from '../contexts/MediaContext';
import { useWebRTC } from '../contexts/WebRTCContext';
import VideoGrid from '../components/VideoGrid';
import Chat from '../components/Chat';
import ParticipantsList from '../components/ParticipantsList';
import Settings from '../components/Settings';
import VideoShare from '../components/VideoShare';

const Room = () => {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    socket,
    connected,
    joinRoom,
    leaveRoom,
    startScreenShare,
    stopScreenShare,
    onUserJoined,
    onUserLeft,
    onRoomUsers,
    onUserStartedScreenShare,
    onUserStoppedScreenShare,
  } = useSocket();
  const {
    localStream,
    screenStream,
    isVideoEnabled,
    isAudioEnabled,
    isScreenSharing,
    toggleVideo,
    toggleAudio,
    getUserMedia,
    getScreenShare,
    stopScreenShare: stopScreenShareMedia,
    stopAllMedia,
    mediaError,
  } = useMedia();
  const {
    peers,
    remoteStreams,
    connectionStates,
    isConnecting,
    error: webrtcError,
    joinRoom: webrtcJoinRoom,
    leaveRoom: webrtcLeaveRoom,
  } = useWebRTC();

  const [participants, setParticipants] = useState([]);
  const [allStreams, setAllStreams] = useState([]);
  const [userName] = useState(location.state?.userName || 'Anonymous');
  const [userId] = useState(`user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [showChat, setShowChat] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showVideoUpload, setShowVideoUpload] = useState(false);
  const [error, setError] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  const initializationRef = useRef(false);

  // Initialize room and media
  const initializeRoom = useCallback(async () => {
    if (initializationRef.current || !connected || !socket) {
      return;
    }

    initializationRef.current = true;
    setConnectionStatus('initializing');

    try {
      // Get user media first
      await getUserMedia();
      
      // Join the room via socket and WebRTC
      joinRoom(roomId, userId, userName);
      webrtcJoinRoom(roomId, userName);
      
      setIsInitialized(true);
      setConnectionStatus('connected');
      console.log('Room initialized successfully');
    } catch (error) {
      console.error('Failed to initialize room:', error);
      setError('Failed to access camera/microphone. Please check permissions.');
      setConnectionStatus('error');
      initializationRef.current = false;
    }
  }, [connected, socket, getUserMedia, joinRoom, webrtcJoinRoom, roomId, userId, userName]);

  // Handle screen sharing
  const handleScreenShare = useCallback(async () => {
    try {
      if (isScreenSharing) {
        stopScreenShareMedia();
        stopScreenShare(roomId);
      } else {
        await getScreenShare();
        startScreenShare(roomId);
      }
    } catch (error) {
      console.error('Screen share error:', error);
      setError('Failed to start screen sharing');
    }
  }, [isScreenSharing, stopScreenShareMedia, stopScreenShare, getScreenShare, startScreenShare, roomId]);

  // Handle leaving room
  const handleLeaveRoom = useCallback(() => {
    setLeaveDialogOpen(true);
  }, []);

  const confirmLeaveRoom = useCallback(() => {
    try {
      // Stop all media
      stopAllMedia();
      
      // Leave socket room and WebRTC
      leaveRoom(roomId);
      webrtcLeaveRoom();
      
      // Navigate back to home
      navigate('/');
    } catch (error) {
      console.error('Error leaving room:', error);
    }
  }, [stopAllMedia, leaveRoom, webrtcLeaveRoom, roomId, navigate]);

  // Socket event handlers
  useEffect(() => {
    if (!socket || !isInitialized) return;

    const cleanupFunctions = [];

    // Handle user joined
    const handleUserJoined = (user) => {
      console.log('User joined:', user);
      setParticipants(prev => {
        const exists = prev.find(p => p.userId === user.userId);
        if (!exists) {
          return [...prev, user];
        }
        return prev;
      });
    };

    // Handle user left
    const handleUserLeft = (user) => {
      console.log('User left:', user);
      setParticipants(prev => prev.filter(p => p.userId !== user.userId));
    };

    // Handle room users
    const handleRoomUsers = (users) => {
      console.log('Room users:', users);
      setParticipants(users);
    };

    // Handle screen share events
    const handleUserStartedScreenShare = (user) => {
      console.log('User started screen share:', user);
      setParticipants(prev => 
        prev.map(p => 
          p.userId === user.userId 
            ? { ...p, isScreenSharing: true }
            : p
        )
      );
    };

    const handleUserStoppedScreenShare = (user) => {
      console.log('User stopped screen share:', user);
      setParticipants(prev => 
        prev.map(p => 
          p.userId === user.userId 
            ? { ...p, isScreenSharing: false }
            : p
        )
      );
    };

    // Register event listeners
    cleanupFunctions.push(onUserJoined(handleUserJoined));
    cleanupFunctions.push(onUserLeft(handleUserLeft));
    cleanupFunctions.push(onRoomUsers(handleRoomUsers));
    cleanupFunctions.push(onUserStartedScreenShare(handleUserStartedScreenShare));
    cleanupFunctions.push(onUserStoppedScreenShare(handleUserStoppedScreenShare));

    return () => {
      cleanupFunctions.forEach(cleanup => cleanup && cleanup());
    };
  }, [socket, isInitialized, onUserJoined, onUserLeft, onRoomUsers, onUserStartedScreenShare, onUserStoppedScreenShare]);

  // Update all streams when local or remote streams change
  useEffect(() => {
    const streams = [];
    
    // Add local stream
    if (localStream || screenStream) {
      streams.push({
        id: 'local',
        stream: screenStream || localStream,
        userId: userName,
        userName: userName,
        isLocal: true,
        isScreenShare: !!screenStream,
        isAudioEnabled,
        isVideoEnabled: screenStream ? true : isVideoEnabled,
      });
    }
    
    // Add remote streams
    remoteStreams.forEach((stream, userId) => {
      const participant = participants.find(p => p.userId === userId);
      streams.push({
        id: userId,
        stream,
        userId,
        userName: participant?.userName || `User ${userId}`,
        isLocal: false,
        isScreenShare: false, // TODO: detect screen share from remote
        isAudioEnabled: participant?.isAudioEnabled ?? true,
        isVideoEnabled: participant?.isVideoEnabled ?? true,
      });
    });
    
    setAllStreams(streams);
  }, [localStream, screenStream, remoteStreams, participants, userName, isAudioEnabled, isVideoEnabled]);

  // Initialize room when component mounts
  useEffect(() => {
    if (connected && !isInitialized) {
      initializeRoom();
    }
  }, [connected, isInitialized, initializeRoom]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isInitialized) {
        stopAllMedia();
        leaveRoom(roomId);
      }
    };
  }, [isInitialized, stopAllMedia, leaveRoom, roomId]);

  // Handle browser back button and page refresh
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      stopAllMedia();
      leaveRoom(roomId);
    };

    const handlePopState = () => {
      stopAllMedia();
      leaveRoom(roomId);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [stopAllMedia, leaveRoom, roomId]);

  if (!connected) {
    return (
      <Box 
        display="flex" 
        justifyContent="center" 
        alignItems="center" 
        minHeight="100vh"
        flexDirection="column"
      >
        <Typography variant="h5" gutterBottom>
          Connecting to server...
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Please wait while we establish connection
        </Typography>
      </Box>
    );
  }

  if (connectionStatus === 'error') {
    return (
      <Box 
        display="flex" 
        justifyContent="center" 
        alignItems="center" 
        minHeight="100vh"
        flexDirection="column"
      >
        <Typography variant="h5" gutterBottom color="error">
          Failed to join room
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          {error || 'Please check your camera/microphone permissions'}
        </Typography>
        <Button variant="contained" onClick={() => navigate('/')} sx={{ mt: 2 }}>
          Go Back
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      {/* Header */}
      <Paper 
        elevation={2} 
        sx={{ 
          p: 2, 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          bgcolor: 'background.paper'
        }}
      >
        <Box>
          <Typography variant="h6">
            Room: {roomId}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {participants.length + 1} participant{participants.length !== 0 ? 's' : ''}
          </Typography>
        </Box>
        
        <Box display="flex" alignItems="center" gap={1}>
          <Chip 
            label={connectionStatus === 'connected' ? 'Connected' : 'Connecting...'} 
            color={connectionStatus === 'connected' ? 'success' : 'warning'}
            size="small"
          />
          
          <IconButton onClick={() => setShowParticipants(true)}>
            <People />
          </IconButton>
          
          <IconButton onClick={() => setShowChat(true)}>
            <ChatIcon />
          </IconButton>
          
          <IconButton onClick={() => setShowVideoUpload(true)}>
            <Upload />
          </IconButton>
          
          <IconButton onClick={() => setShowSettings(true)}>
            <SettingsIcon />
          </IconButton>
        </Box>
      </Paper>

      {/* Video Grid */}
      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <VideoGrid 
          streams={allStreams}
          isScreenSharing={isScreenSharing}
        />
      </Box>

      {/* Control Bar */}
      <Paper 
        elevation={3}
        sx={{
          p: 2,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 2,
          bgcolor: 'background.paper'
        }}
      >
        <IconButton
          onClick={toggleAudio}
          color={isAudioEnabled ? 'primary' : 'error'}
          size="large"
          sx={{
            bgcolor: isAudioEnabled ? 'primary.main' : 'error.main',
            color: 'white',
            '&:hover': {
              bgcolor: isAudioEnabled ? 'primary.dark' : 'error.dark',
            }
          }}
        >
          {isAudioEnabled ? <Mic /> : <MicOff />}
        </IconButton>

        <IconButton
          onClick={toggleVideo}
          color={isVideoEnabled ? 'primary' : 'error'}
          size="large"
          sx={{
            bgcolor: isVideoEnabled ? 'primary.main' : 'error.main',
            color: 'white',
            '&:hover': {
              bgcolor: isVideoEnabled ? 'primary.dark' : 'error.dark',
            }
          }}
        >
          {isVideoEnabled ? <Videocam /> : <VideocamOff />}
        </IconButton>

        <IconButton
          onClick={handleScreenShare}
          color={isScreenSharing ? 'success' : 'default'}
          size="large"
          sx={{
            bgcolor: isScreenSharing ? 'success.main' : 'grey.700',
            color: 'white',
            '&:hover': {
              bgcolor: isScreenSharing ? 'success.dark' : 'grey.600',
            }
          }}
        >
          {isScreenSharing ? <StopScreenShare /> : <ScreenShare />}
        </IconButton>

        <IconButton
          onClick={handleLeaveRoom}
          color="error"
          size="large"
          sx={{
            bgcolor: 'error.main',
            color: 'white',
            '&:hover': {
              bgcolor: 'error.dark',
            }
          }}
        >
          <CallEnd />
        </IconButton>
      </Paper>

      {/* Chat Panel */}
      <Chat 
        open={showChat}
        onClose={() => setShowChat(false)}
        roomId={roomId}
        userName={userName}
      />

      {/* Participants List */}
      <ParticipantsList 
        open={showParticipants}
        onClose={() => setShowParticipants(false)}
        participants={participants}
        currentUser={{ userId, userName }}
      />

      {/* Settings Panel */}
      <Settings 
        open={showSettings}
        onClose={() => setShowSettings(false)}
      />

      {/* Video Upload */}
      <VideoShare 
        open={showVideoUpload}
        onClose={() => setShowVideoUpload(false)}
        roomId={roomId}
      />

      {/* Leave Room Confirmation Dialog */}
      <Dialog open={leaveDialogOpen} onClose={() => setLeaveDialogOpen(false)}>
        <DialogTitle>Leave Room</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to leave the room? This will end your participation in the meeting.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLeaveDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmLeaveRoom} color="error" variant="contained">
            Leave Room
          </Button>
        </DialogActions>
      </Dialog>

      {/* Error Snackbar */}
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

      {/* Media Error Snackbar */}
      <Snackbar
        open={!!(mediaError || webrtcError)}
        autoHideDuration={8000}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert severity="warning" sx={{ width: '100%' }}>
          {mediaError || webrtcError}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Room;
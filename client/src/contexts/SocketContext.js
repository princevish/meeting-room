import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(process.env.REACT_APP_SERVER_URL || 'http://localhost:3001', {
      transports: ['websocket', 'polling'],
      upgrade: true,
      rememberUpgrade: true,
    });

    // Connection event handlers
    newSocket.on('connect', () => {
      console.log('Connected to server:', newSocket.id);
      setConnected(true);
      setError(null);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Disconnected from server:', reason);
      setConnected(false);
      
      if (reason === 'io server disconnect') {
        // Server disconnected, try to reconnect
        newSocket.connect();
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      setError(error.message);
      setConnected(false);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log('Reconnected after', attemptNumber, 'attempts');
      setConnected(true);
      setError(null);
    });

    newSocket.on('reconnect_error', (error) => {
      console.error('Reconnection error:', error);
      setError(error.message);
    });

    newSocket.on('reconnect_failed', () => {
      console.error('Failed to reconnect');
      setError('Failed to reconnect to server');
    });

    setSocket(newSocket);

    // Cleanup on unmount
    return () => {
      newSocket.close();
    };
  }, []);

  // Socket utility functions
  const joinRoom = (roomId, userId, userName) => {
    if (socket && connected) {
      socket.emit('join-room', roomId, userId, userName);
    }
  };

  const leaveRoom = (roomId) => {
    if (socket && connected) {
      socket.emit('leave-room', roomId);
    }
  };

  const sendOffer = (offer, target) => {
    if (socket && connected) {
      socket.emit('offer', { offer, target });
    }
  };

  const sendAnswer = (answer, target) => {
    if (socket && connected) {
      socket.emit('answer', { answer, target });
    }
  };

  const sendIceCandidate = (candidate, target) => {
    if (socket && connected) {
      socket.emit('ice-candidate', { candidate, target });
    }
  };

  const startScreenShare = (roomId) => {
    if (socket && connected) {
      socket.emit('start-screen-share', roomId);
    }
  };

  const stopScreenShare = (roomId) => {
    if (socket && connected) {
      socket.emit('stop-screen-share', roomId);
    }
  };

  const shareVideo = (roomId, videoData) => {
    if (socket && connected) {
      socket.emit('share-video', { roomId, ...videoData });
    }
  };

  const sendChatMessage = (roomId, message) => {
    if (socket && connected) {
      socket.emit('chat-message', { roomId, message });
    }
  };

  // Event listener helpers
  const onUserJoined = (callback) => {
    if (socket) {
      socket.on('user-joined', callback);
      return () => socket.off('user-joined', callback);
    }
  };

  const onUserLeft = (callback) => {
    if (socket) {
      socket.on('user-left', callback);
      return () => socket.off('user-left', callback);
    }
  };

  const onRoomUsers = (callback) => {
    if (socket) {
      socket.on('room-users', callback);
      return () => socket.off('room-users', callback);
    }
  };

  const onOffer = (callback) => {
    if (socket) {
      socket.on('offer', callback);
      return () => socket.off('offer', callback);
    }
  };

  const onAnswer = (callback) => {
    if (socket) {
      socket.on('answer', callback);
      return () => socket.off('answer', callback);
    }
  };

  const onIceCandidate = (callback) => {
    if (socket) {
      socket.on('ice-candidate', callback);
      return () => socket.off('ice-candidate', callback);
    }
  };

  const onUserStartedScreenShare = (callback) => {
    if (socket) {
      socket.on('user-started-screen-share', callback);
      return () => socket.off('user-started-screen-share', callback);
    }
  };

  const onUserStoppedScreenShare = (callback) => {
    if (socket) {
      socket.on('user-stopped-screen-share', callback);
      return () => socket.off('user-stopped-screen-share', callback);
    }
  };

  const onVideoShared = (callback) => {
    if (socket) {
      socket.on('video-shared', callback);
      return () => socket.off('video-shared', callback);
    }
  };

  const onChatMessage = (callback) => {
    if (socket) {
      socket.on('chat-message', callback);
      return () => socket.off('chat-message', callback);
    }
  };

  const value = {
    socket,
    connected,
    error,
    // Utility functions
    joinRoom,
    leaveRoom,
    sendOffer,
    sendAnswer,
    sendIceCandidate,
    startScreenShare,
    stopScreenShare,
    shareVideo,
    sendChatMessage,
    // Event listeners
    onUserJoined,
    onUserLeft,
    onRoomUsers,
    onOffer,
    onAnswer,
    onIceCandidate,
    onUserStartedScreenShare,
    onUserStoppedScreenShare,
    onVideoShared,
    onChatMessage,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
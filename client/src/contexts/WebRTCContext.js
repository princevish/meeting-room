import React, { createContext, useContext, useRef, useEffect, useState } from 'react';
import { useSocket } from './SocketContext';
import { useMedia } from './MediaContext';

const WebRTCContext = createContext();

export const useWebRTC = () => {
  const context = useContext(WebRTCContext);
  if (!context) {
    throw new Error('useWebRTC must be used within a WebRTCProvider');
  }
  return context;
};

export const WebRTCProvider = ({ children }) => {
  const { socket } = useSocket();
  const { localStream, screenStream } = useMedia();
  
  const [peers, setPeers] = useState(new Map());
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [connectionStates, setConnectionStates] = useState(new Map());
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  
  const peersRef = useRef(new Map());
  const roomIdRef = useRef(null);
  const userIdRef = useRef(null);
  
  // ICE servers configuration
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ];
  
  const pcConfig = {
    iceServers,
    iceCandidatePoolSize: 10,
  };

  // Create peer connection
  const createPeerConnection = (userId, isInitiator = false) => {
    try {
      const pc = new RTCPeerConnection(pcConfig);
      
      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('ice-candidate', {
            roomId: roomIdRef.current,
            targetUserId: userId,
            candidate: event.candidate,
          });
        }
      };
      
      // Handle remote stream
      pc.ontrack = (event) => {
        console.log('Received remote track:', event.track.kind);
        const [remoteStream] = event.streams;
        
        setRemoteStreams(prev => {
          const newStreams = new Map(prev);
          newStreams.set(userId, remoteStream);
          return newStreams;
        });
      };
      
      // Handle connection state changes
      pc.onconnectionstatechange = () => {
        console.log(`Connection state with ${userId}:`, pc.connectionState);
        
        setConnectionStates(prev => {
          const newStates = new Map(prev);
          newStates.set(userId, pc.connectionState);
          return newStates;
        });
        
        if (pc.connectionState === 'failed') {
          console.log(`Connection failed with ${userId}, attempting restart`);
          restartIce(userId);
        }
      };
      
      // Handle ICE connection state changes
      pc.oniceconnectionstatechange = () => {
        console.log(`ICE connection state with ${userId}:`, pc.iceConnectionState);
        
        if (pc.iceConnectionState === 'failed') {
          console.log(`ICE connection failed with ${userId}`);
          setError(`Connection failed with user ${userId}`);
        }
      };
      
      // Add local stream tracks
      if (localStream) {
        localStream.getTracks().forEach(track => {
          pc.addTrack(track, localStream);
        });
      }
      
      // Add screen share stream tracks if available
      if (screenStream) {
        screenStream.getTracks().forEach(track => {
          pc.addTrack(track, screenStream);
        });
      }
      
      peersRef.current.set(userId, pc);
      setPeers(new Map(peersRef.current));
      
      return pc;
    } catch (error) {
      console.error('Error creating peer connection:', error);
      setError('Failed to create peer connection');
      return null;
    }
  };
  
  // Create and send offer
  const createOffer = async (userId) => {
    try {
      const pc = peersRef.current.get(userId) || createPeerConnection(userId, true);
      if (!pc) return;
      
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      
      await pc.setLocalDescription(offer);
      
      if (socket) {
        socket.emit('offer', {
          roomId: roomIdRef.current,
          targetUserId: userId,
          offer: offer,
        });
      }
    } catch (error) {
      console.error('Error creating offer:', error);
      setError('Failed to create offer');
    }
  };
  
  // Handle received offer
  const handleOffer = async (fromUserId, offer) => {
    try {
      const pc = peersRef.current.get(fromUserId) || createPeerConnection(fromUserId, false);
      if (!pc) return;
      
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      
      if (socket) {
        socket.emit('answer', {
          roomId: roomIdRef.current,
          targetUserId: fromUserId,
          answer: answer,
        });
      }
    } catch (error) {
      console.error('Error handling offer:', error);
      setError('Failed to handle offer');
    }
  };
  
  // Handle received answer
  const handleAnswer = async (fromUserId, answer) => {
    try {
      const pc = peersRef.current.get(fromUserId);
      if (!pc) return;
      
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (error) {
      console.error('Error handling answer:', error);
      setError('Failed to handle answer');
    }
  };
  
  // Handle received ICE candidate
  const handleIceCandidate = async (fromUserId, candidate) => {
    try {
      const pc = peersRef.current.get(fromUserId);
      if (!pc) return;
      
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('Error handling ICE candidate:', error);
      // Don't set error for ICE candidate failures as they're common
    }
  };
  
  // Restart ICE connection
  const restartIce = async (userId) => {
    try {
      const pc = peersRef.current.get(userId);
      if (!pc) return;
      
      const offer = await pc.createOffer({ iceRestart: true });
      await pc.setLocalDescription(offer);
      
      if (socket) {
        socket.emit('offer', {
          roomId: roomIdRef.current,
          targetUserId: userId,
          offer: offer,
        });
      }
    } catch (error) {
      console.error('Error restarting ICE:', error);
    }
  };
  
  // Join room and initialize connections
  const joinRoom = (roomId, userId) => {
    roomIdRef.current = roomId;
    userIdRef.current = userId;
    setIsConnecting(true);
    setError(null);
  };
  
  // Leave room and cleanup connections
  const leaveRoom = () => {
    // Close all peer connections
    peersRef.current.forEach((pc, userId) => {
      pc.close();
    });
    
    // Clear state
    peersRef.current.clear();
    setPeers(new Map());
    setRemoteStreams(new Map());
    setConnectionStates(new Map());
    setIsConnecting(false);
    setError(null);
    
    roomIdRef.current = null;
    userIdRef.current = null;
  };
  
  // Remove peer connection
  const removePeer = (userId) => {
    const pc = peersRef.current.get(userId);
    if (pc) {
      pc.close();
      peersRef.current.delete(userId);
    }
    
    setPeers(new Map(peersRef.current));
    
    setRemoteStreams(prev => {
      const newStreams = new Map(prev);
      newStreams.delete(userId);
      return newStreams;
    });
    
    setConnectionStates(prev => {
      const newStates = new Map(prev);
      newStates.delete(userId);
      return newStates;
    });
  };
  
  // Update local stream in all peer connections
  const updateLocalStream = (newStream) => {
    peersRef.current.forEach(async (pc, userId) => {
      try {
        // Remove old tracks
        const senders = pc.getSenders();
        senders.forEach(sender => {
          if (sender.track) {
            pc.removeTrack(sender);
          }
        });
        
        // Add new tracks
        if (newStream) {
          newStream.getTracks().forEach(track => {
            pc.addTrack(track, newStream);
          });
        }
        
        // Renegotiate
        if (pc.signalingState === 'stable') {
          await createOffer(userId);
        }
      } catch (error) {
        console.error(`Error updating stream for peer ${userId}:`, error);
      }
    });
  };
  
  // Get connection statistics
  const getConnectionStats = async (userId) => {
    const pc = peersRef.current.get(userId);
    if (!pc) return null;
    
    try {
      const stats = await pc.getStats();
      const result = {
        audio: { inbound: null, outbound: null },
        video: { inbound: null, outbound: null },
        connection: null,
      };
      
      stats.forEach(report => {
        if (report.type === 'inbound-rtp') {
          if (report.kind === 'audio') {
            result.audio.inbound = report;
          } else if (report.kind === 'video') {
            result.video.inbound = report;
          }
        } else if (report.type === 'outbound-rtp') {
          if (report.kind === 'audio') {
            result.audio.outbound = report;
          } else if (report.kind === 'video') {
            result.video.outbound = report;
          }
        } else if (report.type === 'candidate-pair' && report.state === 'succeeded') {
          result.connection = report;
        }
      });
      
      return result;
    } catch (error) {
      console.error('Error getting connection stats:', error);
      return null;
    }
  };
  
  // Socket event handlers
  useEffect(() => {
    if (!socket) return;
    
    const handleUserJoined = ({ userId }) => {
      console.log('User joined:', userId);
      if (userId !== userIdRef.current) {
        createOffer(userId);
      }
    };
    
    const handleUserLeft = ({ userId }) => {
      console.log('User left:', userId);
      removePeer(userId);
    };
    
    const handleOfferReceived = ({ fromUserId, offer }) => {
      console.log('Offer received from:', fromUserId);
      handleOffer(fromUserId, offer);
    };
    
    const handleAnswerReceived = ({ fromUserId, answer }) => {
      console.log('Answer received from:', fromUserId);
      handleAnswer(fromUserId, answer);
    };
    
    const handleIceCandidateReceived = ({ fromUserId, candidate }) => {
      console.log('ICE candidate received from:', fromUserId);
      handleIceCandidate(fromUserId, candidate);
    };
    
    socket.on('user-joined', handleUserJoined);
    socket.on('user-left', handleUserLeft);
    socket.on('offer', handleOfferReceived);
    socket.on('answer', handleAnswerReceived);
    socket.on('ice-candidate', handleIceCandidateReceived);
    
    return () => {
      socket.off('user-joined', handleUserJoined);
      socket.off('user-left', handleUserLeft);
      socket.off('offer', handleOfferReceived);
      socket.off('answer', handleAnswerReceived);
      socket.off('ice-candidate', handleIceCandidateReceived);
    };
  }, [socket]);
  
  // Update peer connections when local stream changes
  useEffect(() => {
    if (peersRef.current.size > 0) {
      updateLocalStream(localStream);
    }
  }, [localStream]);
  
  // Update peer connections when screen stream changes
  useEffect(() => {
    if (peersRef.current.size > 0) {
      updateLocalStream(screenStream || localStream);
    }
  }, [screenStream, localStream]);
  
  const value = {
    peers,
    remoteStreams,
    connectionStates,
    isConnecting,
    error,
    joinRoom,
    leaveRoom,
    removePeer,
    getConnectionStats,
    createOffer,
  };
  
  return (
    <WebRTCContext.Provider value={value}>
      {children}
    </WebRTCContext.Provider>
  );
};

export default WebRTCContext;
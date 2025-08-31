import React, { createContext, useContext, useState, useRef, useCallback } from 'react';

const MediaContext = createContext();

export const useMedia = () => {
  const context = useContext(MediaContext);
  if (!context) {
    throw new Error('useMedia must be used within a MediaProvider');
  }
  return context;
};

export const MediaProvider = ({ children }) => {
  const [localStream, setLocalStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [devices, setDevices] = useState({
    cameras: [],
    microphones: [],
    speakers: []
  });
  const [selectedDevices, setSelectedDevices] = useState({
    camera: null,
    microphone: null,
    speaker: null
  });
  const [mediaError, setMediaError] = useState(null);

  const localVideoRef = useRef(null);
  const screenVideoRef = useRef(null);

  // Get available media devices
  const getDevices = useCallback(async () => {
    try {
      const deviceList = await navigator.mediaDevices.enumerateDevices();
      
      const cameras = deviceList.filter(device => device.kind === 'videoinput');
      const microphones = deviceList.filter(device => device.kind === 'audioinput');
      const speakers = deviceList.filter(device => device.kind === 'audiooutput');
      
      setDevices({ cameras, microphones, speakers });
      
      // Set default devices if not already selected
      if (!selectedDevices.camera && cameras.length > 0) {
        setSelectedDevices(prev => ({ ...prev, camera: cameras[0].deviceId }));
      }
      if (!selectedDevices.microphone && microphones.length > 0) {
        setSelectedDevices(prev => ({ ...prev, microphone: microphones[0].deviceId }));
      }
      if (!selectedDevices.speaker && speakers.length > 0) {
        setSelectedDevices(prev => ({ ...prev, speaker: speakers[0].deviceId }));
      }
      
      return { cameras, microphones, speakers };
    } catch (error) {
      console.error('Error getting devices:', error);
      setMediaError('Failed to get media devices');
      return { cameras: [], microphones: [], speakers: [] };
    }
  }, [selectedDevices]);

  // Get user media (camera and microphone)
  const getUserMedia = useCallback(async (constraints = {}) => {
    try {
      const defaultConstraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
          deviceId: selectedDevices.camera ? { exact: selectedDevices.camera } : undefined
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          deviceId: selectedDevices.microphone ? { exact: selectedDevices.microphone } : undefined
        }
      };

      const finalConstraints = { ...defaultConstraints, ...constraints };
      const stream = await navigator.mediaDevices.getUserMedia(finalConstraints);
      
      setLocalStream(stream);
      setMediaError(null);
      
      // Set video element source
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      
      return stream;
    } catch (error) {
      console.error('Error getting user media:', error);
      let errorMessage = 'Failed to access camera/microphone';
      
      if (error.name === 'NotAllowedError') {
        errorMessage = 'Camera/microphone access denied. Please allow permissions.';
      } else if (error.name === 'NotFoundError') {
        errorMessage = 'No camera/microphone found.';
      } else if (error.name === 'NotReadableError') {
        errorMessage = 'Camera/microphone is already in use.';
      }
      
      setMediaError(errorMessage);
      throw error;
    }
  }, [selectedDevices.camera, selectedDevices.microphone]);

  // Get screen sharing stream
  const getScreenShare = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 }
        },
        audio: true
      });
      
      setScreenStream(stream);
      setIsScreenSharing(true);
      setMediaError(null);
      
      // Set screen video element source
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
      }
      
      // Handle screen share end
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        stopScreenShare();
      });
      
      return stream;
    } catch (error) {
      console.error('Error getting screen share:', error);
      setMediaError('Failed to start screen sharing');
      throw error;
    }
  }, []);

  // Stop screen sharing
  const stopScreenShare = useCallback(() => {
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
      setScreenStream(null);
      setIsScreenSharing(false);
      
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = null;
      }
    }
  }, [screenStream]);

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  }, [localStream]);

  // Toggle audio
  const toggleAudio = useCallback(() => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  }, [localStream]);

  // Switch camera
  const switchCamera = useCallback(async (deviceId) => {
    try {
      if (localStream) {
        // Stop current video track
        localStream.getVideoTracks().forEach(track => track.stop());
        
        // Get new video stream
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: deviceId } },
          audio: false
        });
        
        // Replace video track
        const newVideoTrack = newStream.getVideoTracks()[0];
        const sender = localStream.getVideoTracks()[0];
        
        // Update local stream
        localStream.removeTrack(sender);
        localStream.addTrack(newVideoTrack);
        
        setSelectedDevices(prev => ({ ...prev, camera: deviceId }));
        
        // Update video element
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = localStream;
        }
      }
    } catch (error) {
      console.error('Error switching camera:', error);
      setMediaError('Failed to switch camera');
    }
  }, [localStream]);

  // Switch microphone
  const switchMicrophone = useCallback(async (deviceId) => {
    try {
      if (localStream) {
        // Stop current audio track
        localStream.getAudioTracks().forEach(track => track.stop());
        
        // Get new audio stream
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: {
            deviceId: { exact: deviceId },
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
        
        // Replace audio track
        const newAudioTrack = newStream.getAudioTracks()[0];
        const sender = localStream.getAudioTracks()[0];
        
        // Update local stream
        localStream.removeTrack(sender);
        localStream.addTrack(newAudioTrack);
        
        setSelectedDevices(prev => ({ ...prev, microphone: deviceId }));
      }
    } catch (error) {
      console.error('Error switching microphone:', error);
      setMediaError('Failed to switch microphone');
    }
  }, [localStream]);

  // Stop all media
  const stopAllMedia = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }
    
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
      setScreenStream(null);
      setIsScreenSharing(false);
    }
    
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null;
    }
  }, [localStream, screenStream]);

  const value = {
    // State
    localStream,
    screenStream,
    isVideoEnabled,
    isAudioEnabled,
    isScreenSharing,
    devices,
    selectedDevices,
    mediaError,
    localVideoRef,
    screenVideoRef,
    
    // Functions
    getDevices,
    getUserMedia,
    getScreenShare,
    stopScreenShare,
    toggleVideo,
    toggleAudio,
    switchCamera,
    switchMicrophone,
    stopAllMedia,
  };

  return (
    <MediaContext.Provider value={value}>
      {children}
    </MediaContext.Provider>
  );
};
import React, { useRef, useEffect, useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Avatar,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  Mic,
  MicOff,
  Videocam,
  VideocamOff,
  ScreenShare,
  VolumeUp,
  VolumeOff,
  SignalWifi4Bar,
  SignalWifi3Bar,
  SignalWifi2Bar,
  SignalWifi1Bar,
  SignalWifiOff,
} from '@mui/icons-material';

const VideoTile = ({
  stream,
  userName,
  isLocal = false,
  isScreenShare = false,
  isAudioEnabled = true,
  isVideoEnabled = true,
  isMainView = false,
}) => {
  const videoRef = useRef(null);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState('excellent');
  const [volume, setVolume] = useState(0);

  // Set up video stream
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.onloadedmetadata = () => {
        setIsVideoLoaded(true);
      };
    }
  }, [stream]);

  // Monitor audio levels (simplified)
  useEffect(() => {
    if (!stream || !isAudioEnabled) {
      setVolume(0);
      return;
    }

    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      source.connect(analyser);
      
      const checkVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setVolume(average);
      };
      
      const interval = setInterval(checkVolume, 100);
      
      return () => {
        clearInterval(interval);
        audioContext.close();
      };
    } catch (error) {
      console.warn('Audio monitoring not available:', error);
    }
  }, [stream, isAudioEnabled]);

  const getConnectionIcon = () => {
    switch (connectionQuality) {
      case 'excellent': return <SignalWifi4Bar />;
      case 'good': return <SignalWifi3Bar />;
      case 'fair': return <SignalWifi2Bar />;
      case 'poor': return <SignalWifi1Bar />;
      default: return <SignalWifiOff />;
    }
  };

  const getConnectionColor = () => {
    switch (connectionQuality) {
      case 'excellent': return 'success.main';
      case 'good': return 'info.main';
      case 'fair': return 'warning.main';
      case 'poor': return 'error.main';
      default: return 'error.main';
    }
  };

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: '#1a1a1a',
        borderRadius: 2,
        overflow: 'hidden',
        border: isLocal ? '2px solid #1976d2' : '1px solid #333',
        boxShadow: isMainView ? '0 8px 32px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.2)',
      }}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal} // Prevent echo for local video
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: isVideoEnabled && isVideoLoaded ? 'block' : 'none',
          transform: isLocal && !isScreenShare ? 'scaleX(-1)' : 'none', // Mirror local video
        }}
      />

      {/* Avatar fallback when video is disabled */}
      {(!isVideoEnabled || !isVideoLoaded) && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#2a2a2a',
          }}
        >
          <Avatar
            sx={{
              width: isMainView ? 120 : 60,
              height: isMainView ? 120 : 60,
              fontSize: isMainView ? '3rem' : '1.5rem',
              backgroundColor: '#1976d2',
            }}
          >
            {userName?.charAt(0)?.toUpperCase() || 'U'}
          </Avatar>
        </Box>
      )}

      {/* User info overlay */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 8,
          left: 8,
          right: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: 'rgba(0,0,0,0.7)',
          borderRadius: 1,
          padding: '4px 8px',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography
            variant="caption"
            sx={{
              color: 'white',
              fontWeight: 500,
              maxWidth: '120px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {userName} {isLocal && '(You)'}
          </Typography>
          
          {isScreenShare && (
            <Chip
              icon={<ScreenShare />}
              label="Screen"
              size="small"
              sx={{
                height: 20,
                fontSize: '0.7rem',
                backgroundColor: 'primary.main',
                color: 'white',
              }}
            />
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {/* Audio indicator */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {isAudioEnabled ? (
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Mic sx={{ fontSize: 16, color: 'white' }} />
                {/* Volume indicator */}
                <Box
                  sx={{
                    width: 3,
                    height: Math.max(4, volume / 10),
                    backgroundColor: volume > 30 ? 'success.main' : 'grey.500',
                    marginLeft: 0.5,
                    borderRadius: 0.5,
                  }}
                />
              </Box>
            ) : (
              <MicOff sx={{ fontSize: 16, color: 'error.main' }} />
            )}
          </Box>

          {/* Video indicator */}
          {isVideoEnabled ? (
            <Videocam sx={{ fontSize: 16, color: 'white' }} />
          ) : (
            <VideocamOff sx={{ fontSize: 16, color: 'error.main' }} />
          )}

          {/* Connection quality indicator */}
          {!isLocal && (
            <Tooltip title={`Connection: ${connectionQuality}`}>
              <Box sx={{ color: getConnectionColor(), display: 'flex', alignItems: 'center' }}>
                {getConnectionIcon()}
              </Box>
            </Tooltip>
          )}
        </Box>
      </Box>

      {/* Local indicator */}
      {isLocal && (
        <Chip
          label="You"
          size="small"
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            backgroundColor: 'primary.main',
            color: 'white',
            fontSize: '0.7rem',
          }}
        />
      )}
    </Box>
  );
};

const VideoGrid = ({ streams = [], isScreenSharing }) => {
  // Filter streams for display
  const displayStreams = streams.filter(stream => stream && stream.stream);
  const screenShareStream = displayStreams.find(stream => stream.isScreenShare);
  const videoStreams = displayStreams.filter(stream => !stream.isScreenShare);
  
  const participantCount = displayStreams.length;

  // Calculate grid layout
  const getGridLayout = (count) => {
    if (count <= 1) return { cols: 1, rows: 1 };
    if (count <= 2) return { cols: 2, rows: 1 };
    if (count <= 4) return { cols: 2, rows: 2 };
    if (count <= 6) return { cols: 3, rows: 2 };
    if (count <= 9) return { cols: 3, rows: 3 };
    return { cols: 4, rows: Math.ceil(count / 4) };
  };

  const layout = getGridLayout(isScreenSharing ? videoStreams.length : participantCount);

  if (participantCount === 0) {
    return (
      <Box
        sx={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#1a1a1a',
          borderRadius: 2,
        }}
      >
        <Typography variant="h6" color="text.secondary">
          Waiting for participants...
        </Typography>
      </Box>
    );
  }

  if (isScreenSharing && screenShareStream) {
    return (
      <Box
        sx={{
          width: '100%',
          height: '100%',
          display: 'flex',
          gap: 2,
        }}
      >
        {/* Main screen share view */}
        <Box
          sx={{
            flex: 1,
            height: '100%',
          }}
        >
          <VideoTile
            key={screenShareStream.id}
            stream={screenShareStream.stream}
            userName={screenShareStream.userName}
            isLocal={screenShareStream.isLocal}
            isScreenShare={true}
            isAudioEnabled={screenShareStream.isAudioEnabled}
            isVideoEnabled={true}
            isMainView={true}
          />
        </Box>

        {/* Sidebar with other participants */}
        {videoStreams.length > 0 && (
          <Box
            sx={{
              width: 200,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              overflowY: 'auto',
            }}
          >
            {videoStreams.map((streamData) => (
              <Box
                key={streamData.id}
                sx={{
                  height: 150,
                  minHeight: 150,
                }}
              >
                <VideoTile
                  stream={streamData.stream}
                  userName={streamData.userName}
                  isLocal={streamData.isLocal}
                  isScreenShare={false}
                  isAudioEnabled={streamData.isAudioEnabled}
                  isVideoEnabled={streamData.isVideoEnabled}
                />
              </Box>
            ))}
          </Box>
        )}
      </Box>
    );
  }

  // Regular grid layout
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'grid',
        gridTemplateColumns: `repeat(${layout.cols}, 1fr)`,
        gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
        gap: 2,
        padding: 2,
      }}
    >
      {displayStreams.map((streamData) => (
        <VideoTile
          key={streamData.id || streamData.userId}
          stream={streamData.stream}
          userName={streamData.userName}
          isLocal={streamData.isLocal}
          isScreenShare={streamData.isScreenShare}
          isAudioEnabled={streamData.isAudioEnabled}
          isVideoEnabled={streamData.isVideoEnabled}
          isMainView={false}
        />
      ))}
    </Box>
  );
};

export default VideoGrid;
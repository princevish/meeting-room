import React, { useState } from 'react';
import {
  Box,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Badge,
  Button,
} from '@mui/material';
import {
  Mic,
  MicOff,
  Videocam,
  VideocamOff,
  ScreenShare,
  StopScreenShare,
  CallEnd,
  Settings,
  Chat,
  People,
  VideoLibrary,
  MoreVert,
  VolumeUp,
  VolumeOff,
} from '@mui/icons-material';

const ControlBar = ({
  isAudioEnabled,
  isVideoEnabled,
  isScreenSharing,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onLeaveRoom,
  onOpenChat,
  onOpenParticipants,
  onOpenSettings,
  onOpenVideoShare,
  unreadMessages = 0,
  participantCount = 1,
  isRecording = false,
  onToggleRecording,
}) => {
  const [moreMenuAnchor, setMoreMenuAnchor] = useState(null);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);

  const handleMoreMenuOpen = (event) => {
    setMoreMenuAnchor(event.currentTarget);
  };

  const handleMoreMenuClose = () => {
    setMoreMenuAnchor(null);
  };

  const handleToggleSpeaker = () => {
    setIsSpeakerOn(!isSpeakerOn);
    // In a real implementation, you would control audio output here
  };

  const ControlButton = ({ 
    icon, 
    onClick, 
    isActive = true, 
    activeColor = 'primary.main', 
    inactiveColor = 'error.main',
    tooltip,
    badge,
    ...props 
  }) => (
    <Tooltip title={tooltip} arrow>
      <IconButton
        onClick={onClick}
        sx={{
          backgroundColor: isActive ? 'rgba(255, 255, 255, 0.1)' : 'rgba(244, 67, 54, 0.1)',
          color: isActive ? activeColor : inactiveColor,
          border: `1px solid ${isActive ? activeColor : inactiveColor}`,
          width: 48,
          height: 48,
          '&:hover': {
            backgroundColor: isActive ? 'rgba(255, 255, 255, 0.2)' : 'rgba(244, 67, 54, 0.2)',
            transform: 'scale(1.05)',
          },
          transition: 'all 0.2s ease-in-out',
        }}
        {...props}
      >
        {badge ? (
          <Badge badgeContent={badge} color="error">
            {icon}
          </Badge>
        ) : (
          icon
        )}
      </IconButton>
    </Tooltip>
  );

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(10px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        padding: 2,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 2,
        zIndex: 1000,
      }}
    >
      {/* Left side controls */}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        {/* Audio control */}
        <ControlButton
          icon={isAudioEnabled ? <Mic /> : <MicOff />}
          onClick={onToggleAudio}
          isActive={isAudioEnabled}
          tooltip={isAudioEnabled ? 'Mute microphone' : 'Unmute microphone'}
        />

        {/* Video control */}
        <ControlButton
          icon={isVideoEnabled ? <Videocam /> : <VideocamOff />}
          onClick={onToggleVideo}
          isActive={isVideoEnabled}
          tooltip={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
        />

        {/* Screen share control */}
        <ControlButton
          icon={isScreenSharing ? <StopScreenShare /> : <ScreenShare />}
          onClick={onToggleScreenShare}
          isActive={!isScreenSharing}
          activeColor={isScreenSharing ? 'success.main' : 'primary.main'}
          tooltip={isScreenSharing ? 'Stop screen sharing' : 'Share screen'}
        />
      </Box>

      {/* Center - Leave room button */}
      <Box sx={{ mx: 2 }}>
        <Tooltip title="Leave room" arrow>
          <IconButton
            onClick={onLeaveRoom}
            sx={{
              backgroundColor: 'error.main',
              color: 'white',
              width: 56,
              height: 56,
              '&:hover': {
                backgroundColor: 'error.dark',
                transform: 'scale(1.05)',
              },
              transition: 'all 0.2s ease-in-out',
            }}
          >
            <CallEnd />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Right side controls */}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        {/* Participants */}
        <ControlButton
          icon={<People />}
          onClick={onOpenParticipants}
          tooltip={`Participants (${participantCount})`}
          badge={participantCount > 1 ? participantCount : null}
        />

        {/* Chat */}
        <ControlButton
          icon={<Chat />}
          onClick={onOpenChat}
          tooltip="Chat"
          badge={unreadMessages > 0 ? unreadMessages : null}
        />

        {/* Video share */}
        <ControlButton
          icon={<VideoLibrary />}
          onClick={onOpenVideoShare}
          tooltip="Share video"
        />

        {/* More options */}
        <ControlButton
          icon={<MoreVert />}
          onClick={handleMoreMenuOpen}
          tooltip="More options"
        />
      </Box>

      {/* More options menu */}
      <Menu
        anchorEl={moreMenuAnchor}
        open={Boolean(moreMenuAnchor)}
        onClose={handleMoreMenuClose}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'center',
        }}
        transformOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
        PaperProps={{
          sx: {
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            minWidth: 200,
          },
        }}
      >
        <MenuItem onClick={() => { handleToggleSpeaker(); handleMoreMenuClose(); }}>
          <ListItemIcon>
            {isSpeakerOn ? <VolumeUp /> : <VolumeOff />}
          </ListItemIcon>
          <ListItemText primary={isSpeakerOn ? 'Mute Speaker' : 'Unmute Speaker'} />
        </MenuItem>
        
        <Divider sx={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }} />
        
        <MenuItem onClick={() => { onOpenSettings(); handleMoreMenuClose(); }}>
          <ListItemIcon>
            <Settings />
          </ListItemIcon>
          <ListItemText primary="Settings" />
        </MenuItem>
        
        {onToggleRecording && (
          <>
            <Divider sx={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }} />
            <MenuItem onClick={() => { onToggleRecording(); handleMoreMenuClose(); }}>
              <ListItemIcon>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundColor: isRecording ? 'error.main' : 'grey.500',
                    animation: isRecording ? 'pulse 2s infinite' : 'none',
                    '@keyframes pulse': {
                      '0%': {
                        transform: 'scale(1)',
                        opacity: 1,
                      },
                      '50%': {
                        transform: 'scale(1.2)',
                        opacity: 0.7,
                      },
                      '100%': {
                        transform: 'scale(1)',
                        opacity: 1,
                      },
                    },
                  }}
                />
              </ListItemIcon>
              <ListItemText primary={isRecording ? 'Stop Recording' : 'Start Recording'} />
            </MenuItem>
          </>
        )}
      </Menu>

      {/* Recording indicator */}
      {isRecording && (
        <Box
          sx={{
            position: 'absolute',
            top: -40,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'error.main',
            color: 'white',
            px: 2,
            py: 0.5,
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: 'white',
              animation: 'pulse 2s infinite',
            }}
          />
          Recording
        </Box>
      )}
    </Box>
  );
};

export default ControlBar;
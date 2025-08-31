import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  IconButton,
  Chip,
  Menu,
  MenuItem,
  ListItemIcon,
  Divider,
  Fade,
  Tooltip,
} from '@mui/material';
import {
  Close,
  Mic,
  MicOff,
  Videocam,
  VideocamOff,
  ScreenShare,
  MoreVert,
  PersonAdd,
  VolumeUp,
  VolumeOff,
  Block,
  AdminPanelSettings,
  Person,
} from '@mui/icons-material';

const ParticipantsList = ({
  isOpen,
  onClose,
  participants = [],
  currentUser,
  isHost = false,
  onMuteParticipant,
  onRemoveParticipant,
  onMakeHost,
  onInviteParticipant,
}) => {
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const handleMenuOpen = (event, participant) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setSelectedParticipant(participant);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedParticipant(null);
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getConnectionQuality = (participant) => {
    // In a real implementation, this would be based on actual connection stats
    const qualities = ['excellent', 'good', 'fair', 'poor'];
    return qualities[Math.floor(Math.random() * qualities.length)];
  };

  const getQualityColor = (quality) => {
    switch (quality) {
      case 'excellent': return 'success.main';
      case 'good': return 'info.main';
      case 'fair': return 'warning.main';
      case 'poor': return 'error.main';
      default: return 'grey.500';
    }
  };

  const ParticipantItem = ({ participant, isCurrentUser = false }) => {
    const quality = getConnectionQuality(participant);
    
    return (
      <ListItem
        sx={{
          py: 1.5,
          px: 2,
          borderRadius: 1,
          mb: 0.5,
          backgroundColor: isCurrentUser ? 'rgba(25, 118, 210, 0.1)' : 'transparent',
          border: isCurrentUser ? '1px solid rgba(25, 118, 210, 0.3)' : '1px solid transparent',
          '&:hover': {
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
          },
        }}
      >
        <ListItemAvatar>
          <Avatar
            sx={{
              bgcolor: isCurrentUser ? 'primary.main' : 'secondary.main',
              width: 40,
              height: 40,
            }}
          >
            {getInitials(participant.userName)}
          </Avatar>
        </ListItemAvatar>
        
        <ListItemText
          primary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography
                variant="body1"
                sx={{
                  color: 'white',
                  fontWeight: isCurrentUser ? 600 : 400,
                  maxWidth: '120px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {participant.userName}
                {isCurrentUser && ' (You)'}
              </Typography>
              
              {participant.isHost && (
                <Chip
                  icon={<AdminPanelSettings />}
                  label="Host"
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.7rem',
                    backgroundColor: 'warning.main',
                    color: 'white',
                  }}
                />
              )}
            </Box>
          }
          secondary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
              {/* Connection quality */}
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: getQualityColor(quality),
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', textTransform: 'capitalize' }}
              >
                {quality}
              </Typography>
              
              {participant.isScreenSharing && (
                <Chip
                  icon={<ScreenShare />}
                  label="Sharing"
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: '0.65rem',
                    backgroundColor: 'success.main',
                    color: 'white',
                  }}
                />
              )}
            </Box>
          }
        />
        
        {/* Media status icons */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mr: 1 }}>
          <Tooltip title={participant.isAudioEnabled ? 'Microphone on' : 'Microphone off'}>
            <Box
              sx={{
                p: 0.5,
                borderRadius: '50%',
                backgroundColor: participant.isAudioEnabled ? 'success.main' : 'error.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {participant.isAudioEnabled ? (
                <Mic sx={{ fontSize: 14, color: 'white' }} />
              ) : (
                <MicOff sx={{ fontSize: 14, color: 'white' }} />
              )}
            </Box>
          </Tooltip>
          
          <Tooltip title={participant.isVideoEnabled ? 'Camera on' : 'Camera off'}>
            <Box
              sx={{
                p: 0.5,
                borderRadius: '50%',
                backgroundColor: participant.isVideoEnabled ? 'success.main' : 'error.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {participant.isVideoEnabled ? (
                <Videocam sx={{ fontSize: 14, color: 'white' }} />
              ) : (
                <VideocamOff sx={{ fontSize: 14, color: 'white' }} />
              )}
            </Box>
          </Tooltip>
        </Box>
        
        {/* More options (only for host and not current user) */}
        {isHost && !isCurrentUser && (
          <IconButton
            size="small"
            onClick={(e) => handleMenuOpen(e, participant)}
            sx={{ color: 'white' }}
          >
            <MoreVert />
          </IconButton>
        )}
      </ListItem>
    );
  };

  if (!isOpen) return null;

  const allParticipants = currentUser ? [currentUser, ...participants] : participants;

  return (
    <Fade in={isOpen}>
      <Paper
        elevation={8}
        sx={{
          position: 'fixed',
          right: 16,
          top: 16,
          bottom: 100, // Leave space for control bar
          width: 320,
          maxWidth: 'calc(100vw - 32px)',
          backgroundColor: 'rgba(0, 0, 0, 0.95)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 2,
          display: 'flex',
          flexDirection: 'column',
          zIndex: 1200,
        }}
      >
        {/* Header */}
        <Box
          sx={{
            p: 2,
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h6" color="white">
              Participants
            </Typography>
            <Chip
              label={allParticipants.length}
              size="small"
              sx={{
                backgroundColor: 'primary.main',
                color: 'white',
                fontWeight: 600,
              }}
            />
          </Box>
          
          <Box sx={{ display: 'flex', gap: 1 }}>
            {isHost && onInviteParticipant && (
              <Tooltip title="Invite participants">
                <IconButton
                  size="small"
                  onClick={onInviteParticipant}
                  sx={{ color: 'primary.main' }}
                >
                  <PersonAdd />
                </IconButton>
              </Tooltip>
            )}
            
            <IconButton
              size="small"
              onClick={onClose}
              sx={{ color: 'white' }}
            >
              <Close />
            </IconButton>
          </Box>
        </Box>

        {/* Participants list */}
        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            '&::-webkit-scrollbar': {
              width: '6px',
            },
            '&::-webkit-scrollbar-track': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            },
            '&::-webkit-scrollbar-thumb': {
              backgroundColor: 'rgba(255, 255, 255, 0.3)',
              borderRadius: '3px',
            },
          }}
        >
          <List sx={{ p: 1 }}>
            {allParticipants.map((participant, index) => (
              <ParticipantItem
                key={participant.userId || index}
                participant={participant}
                isCurrentUser={participant.userId === currentUser?.userId}
              />
            ))}
          </List>
        </Box>

        {/* Participant actions menu */}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={handleMenuClose}
          anchorOrigin={{
            vertical: 'top',
            horizontal: 'left',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
          PaperProps={{
            sx: {
              backgroundColor: 'rgba(0, 0, 0, 0.9)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              minWidth: 180,
            },
          }}
        >
          {selectedParticipant && (
            <>
              <MenuItem
                onClick={() => {
                  onMuteParticipant?.(selectedParticipant.userId);
                  handleMenuClose();
                }}
              >
                <ListItemIcon>
                  {selectedParticipant.isAudioEnabled ? <VolumeOff /> : <VolumeUp />}
                </ListItemIcon>
                <ListItemText
                  primary={selectedParticipant.isAudioEnabled ? 'Mute participant' : 'Unmute participant'}
                />
              </MenuItem>
              
              {!selectedParticipant.isHost && onMakeHost && (
                <MenuItem
                  onClick={() => {
                    onMakeHost(selectedParticipant.userId);
                    handleMenuClose();
                  }}
                >
                  <ListItemIcon>
                    <AdminPanelSettings />
                  </ListItemIcon>
                  <ListItemText primary="Make host" />
                </MenuItem>
              )}
              
              <Divider sx={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }} />
              
              <MenuItem
                onClick={() => {
                  onRemoveParticipant?.(selectedParticipant.userId);
                  handleMenuClose();
                }}
                sx={{ color: 'error.main' }}
              >
                <ListItemIcon>
                  <Block sx={{ color: 'error.main' }} />
                </ListItemIcon>
                <ListItemText primary="Remove participant" />
              </MenuItem>
            </>
          )}
        </Menu>
      </Paper>
    </Fade>
  );
};

export default ParticipantsList;
import React, { useState, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Chip,
  Alert,
  Fade,
  Divider,
} from '@mui/material';
import {
  Close,
  CloudUpload,
  VideoLibrary,
  PlayArrow,
  Pause,
  Stop,
  Delete,
  Download,
  Share,
  CheckCircle,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { useSocket } from '../contexts/SocketContext';

const VideoShare = ({
  isOpen,
  onClose,
  roomId,
  userId,
  userName,
  onVideoShare,
  sharedVideos = [],
}) => {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const { socket } = useSocket();

  const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
  const ALLOWED_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/mov'];

  const handleFileSelect = (files) => {
    const file = files[0];
    if (!file) return;

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError('Please select a valid video file (MP4, WebM, OGG, AVI, MOV)');
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      setUploadError('File size must be less than 100MB');
      return;
    }

    setUploadError('');
    uploadVideo(file);
  };

  const uploadVideo = async (file) => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('video', file);
      formData.append('roomId', roomId);
      formData.append('userId', userId);
      formData.append('userName', userName);

      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(progress);
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          const response = JSON.parse(xhr.responseText);
          
          // Notify other participants about the new video
          if (socket && onVideoShare) {
            onVideoShare({
              id: response.videoId,
              fileName: file.name,
              fileSize: file.size,
              uploadedBy: userName,
              uploadedAt: new Date().toISOString(),
              url: response.url,
            });
          }
          
          setIsUploading(false);
          setUploadProgress(0);
        } else {
          throw new Error('Upload failed');
        }
      });

      xhr.addEventListener('error', () => {
        setUploadError('Upload failed. Please try again.');
        setIsUploading(false);
        setUploadProgress(0);
      });

      xhr.open('POST', '/api/upload-video');
      xhr.send(formData);
    } catch (error) {
      setUploadError('Upload failed. Please try again.');
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    handleFileSelect(files);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const handlePlayVideo = (video) => {
    // In a real implementation, this would open a video player modal
    // or integrate with the main video display
    if (socket) {
      socket.emit('play-shared-video', {
        roomId,
        videoId: video.id,
        userId,
        userName,
      });
    }
  };

  const handleDeleteVideo = (videoId) => {
    if (socket) {
      socket.emit('delete-shared-video', {
        roomId,
        videoId,
        userId,
      });
    }
  };

  if (!isOpen) return null;

  return (
    <Fade in={isOpen}>
      <Paper
        elevation={8}
        sx={{
          position: 'fixed',
          right: 16,
          top: 16,
          bottom: 100, // Leave space for control bar
          width: 400,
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
            <VideoLibrary sx={{ color: 'primary.main' }} />
            <Typography variant="h6" color="white">
              Video Share
            </Typography>
          </Box>
          
          <IconButton
            size="small"
            onClick={onClose}
            sx={{ color: 'white' }}
          >
            <Close />
          </IconButton>
        </Box>

        {/* Upload area */}
        <Box sx={{ p: 2 }}>
          <Box
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            sx={{
              border: `2px dashed ${dragOver ? 'primary.main' : 'rgba(255, 255, 255, 0.3)'}`,
              borderRadius: 2,
              p: 3,
              textAlign: 'center',
              backgroundColor: dragOver ? 'rgba(25, 118, 210, 0.1)' : 'rgba(255, 255, 255, 0.05)',
              cursor: 'pointer',
              transition: 'all 0.2s ease-in-out',
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <CloudUpload
              sx={{
                fontSize: 48,
                color: dragOver ? 'primary.main' : 'rgba(255, 255, 255, 0.5)',
                mb: 1,
              }}
            />
            
            <Typography variant="body1" color="white" gutterBottom>
              {dragOver ? 'Drop video here' : 'Click or drag video to upload'}
            </Typography>
            
            <Typography variant="body2" color="text.secondary">
              Supports MP4, WebM, OGG, AVI, MOV (max 100MB)
            </Typography>
            
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelect(e.target.files)}
            />
          </Box>

          {/* Upload progress */}
          {isUploading && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="white">
                  Uploading...
                </Typography>
                <Typography variant="body2" color="white">
                  {uploadProgress}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={uploadProgress}
                sx={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  '& .MuiLinearProgress-bar': {
                    backgroundColor: 'primary.main',
                  },
                }}
              />
            </Box>
          )}

          {/* Upload error */}
          {uploadError && (
            <Alert
              severity="error"
              sx={{ mt: 2 }}
              onClose={() => setUploadError('')}
            >
              {uploadError}
            </Alert>
          )}
        </Box>

        <Divider sx={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }} />

        {/* Shared videos list */}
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
          {sharedVideos.length === 0 ? (
            <Box
              sx={{
                p: 3,
                textAlign: 'center',
              }}
            >
              <VideoLibrary
                sx={{
                  fontSize: 48,
                  color: 'rgba(255, 255, 255, 0.3)',
                  mb: 1,
                }}
              />
              <Typography variant="body2" color="text.secondary">
                No videos shared yet
              </Typography>
            </Box>
          ) : (
            <List sx={{ p: 1 }}>
              {sharedVideos.map((video) => (
                <ListItem
                  key={video.id}
                  sx={{
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: 1,
                    mb: 1,
                    '&:hover': {
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    },
                  }}
                >
                  <ListItemIcon>
                    <VideoLibrary sx={{ color: 'primary.main' }} />
                  </ListItemIcon>
                  
                  <ListItemText
                    primary={
                      <Typography
                        variant="body2"
                        color="white"
                        sx={{
                          maxWidth: '200px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {video.fileName}
                      </Typography>
                    }
                    secondary={
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          {formatFileSize(video.fileSize)} • {video.uploadedBy}
                        </Typography>
                        <br />
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(video.uploadedAt)}
                        </Typography>
                      </Box>
                    }
                  />
                  
                  <ListItemSecondaryAction>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <IconButton
                        size="small"
                        onClick={() => handlePlayVideo(video)}
                        sx={{ color: 'success.main' }}
                      >
                        <PlayArrow />
                      </IconButton>
                      
                      {video.uploadedBy === userName && (
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteVideo(video.id)}
                          sx={{ color: 'error.main' }}
                        >
                          <Delete />
                        </IconButton>
                      )}
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Paper>
    </Fade>
  );
};

export default VideoShare;
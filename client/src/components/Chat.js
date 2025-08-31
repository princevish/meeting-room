import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  IconButton,
  List,
  ListItem,
  Avatar,
  Chip,
  Divider,
  Fade,
  Badge,
} from '@mui/material';
import {
  Send,
  Close,
  EmojiEmotions,
  AttachFile,
  MoreVert,
} from '@mui/icons-material';
import { useSocket } from '../contexts/SocketContext';

const Chat = ({ 
  isOpen, 
  onClose, 
  roomId, 
  userName, 
  userId,
  messages = [],
  onSendMessage,
  unreadCount = 0
}) => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const { socket } = useSocket();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Handle typing indicators
  useEffect(() => {
    if (!socket) return;

    const handleUserTyping = ({ userId: typingUserId, userName: typingUserName, isTyping: typing }) => {
      if (typingUserId === userId) return; // Don't show own typing
      
      setTypingUsers(prev => {
        if (typing) {
          return prev.find(u => u.userId === typingUserId) 
            ? prev 
            : [...prev, { userId: typingUserId, userName: typingUserName }];
        } else {
          return prev.filter(u => u.userId !== typingUserId);
        }
      });
    };

    socket.on('user-typing', handleUserTyping);

    return () => {
      socket.off('user-typing', handleUserTyping);
    };
  }, [socket, userId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = () => {
    if (message.trim() && onSendMessage) {
      onSendMessage(message.trim());
      setMessage('');
      
      // Stop typing indicator
      if (socket && isTyping) {
        socket.emit('typing', { roomId, userId, userName, isTyping: false });
        setIsTyping(false);
      }
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = (e) => {
    setMessage(e.target.value);
    
    // Handle typing indicator
    if (socket) {
      if (e.target.value.trim() && !isTyping) {
        socket.emit('typing', { roomId, userId, userName, isTyping: true });
        setIsTyping(true);
      } else if (!e.target.value.trim() && isTyping) {
        socket.emit('typing', { roomId, userId, userName, isTyping: false });
        setIsTyping(false);
      }
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const MessageItem = ({ msg, isOwn }) => (
    <ListItem
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isOwn ? 'flex-end' : 'flex-start',
        py: 1,
        px: 2,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 1,
          maxWidth: '80%',
          flexDirection: isOwn ? 'row-reverse' : 'row',
        }}
      >
        {!isOwn && (
          <Avatar
            sx={{
              width: 32,
              height: 32,
              fontSize: '0.875rem',
              bgcolor: 'primary.main',
            }}
          >
            {getInitials(msg.userName)}
          </Avatar>
        )}
        
        <Box
          sx={{
            backgroundColor: isOwn ? 'primary.main' : 'grey.800',
            color: 'white',
            borderRadius: 2,
            px: 2,
            py: 1,
            maxWidth: '100%',
            wordBreak: 'break-word',
          }}
        >
          {!isOwn && (
            <Typography
              variant="caption"
              sx={{
                color: 'primary.light',
                fontWeight: 500,
                display: 'block',
                mb: 0.5,
              }}
            >
              {msg.userName}
            </Typography>
          )}
          
          <Typography variant="body2">
            {msg.message}
          </Typography>
          
          <Typography
            variant="caption"
            sx={{
              color: 'rgba(255, 255, 255, 0.7)',
              fontSize: '0.75rem',
              display: 'block',
              mt: 0.5,
              textAlign: isOwn ? 'right' : 'left',
            }}
          >
            {formatTime(msg.timestamp)}
          </Typography>
        </Box>
      </Box>
    </ListItem>
  );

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
          width: 350,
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
              Chat
            </Typography>
            {unreadCount > 0 && (
              <Badge badgeContent={unreadCount} color="error" />
            )}
          </Box>
          
          <Box>
            <IconButton
              size="small"
              onClick={onClose}
              sx={{ color: 'white' }}
            >
              <Close />
            </IconButton>
          </Box>
        </Box>

        {/* Messages */}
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
          <List sx={{ py: 0 }}>
            {messages.length === 0 ? (
              <ListItem>
                <Box
                  sx={{
                    width: '100%',
                    textAlign: 'center',
                    py: 4,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No messages yet. Start the conversation!
                  </Typography>
                </Box>
              </ListItem>
            ) : (
              messages.map((msg, index) => (
                <MessageItem
                  key={index}
                  msg={msg}
                  isOwn={msg.userId === userId}
                />
              ))
            )}
            
            {/* Typing indicator */}
            {typingUsers.length > 0 && (
              <ListItem sx={{ py: 1, px: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar
                    sx={{
                      width: 24,
                      height: 24,
                      fontSize: '0.75rem',
                      bgcolor: 'grey.600',
                    }}
                  >
                    {getInitials(typingUsers[0].userName)}
                  </Avatar>
                  <Typography variant="caption" color="text.secondary">
                    {typingUsers.length === 1
                      ? `${typingUsers[0].userName} is typing...`
                      : `${typingUsers.length} people are typing...`}
                  </Typography>
                </Box>
              </ListItem>
            )}
            
            <div ref={messagesEndRef} />
          </List>
        </Box>

        {/* Input */}
        <Box
          sx={{
            p: 2,
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
            <TextField
              ref={inputRef}
              fullWidth
              multiline
              maxRows={3}
              value={message}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              variant="outlined"
              size="small"
              sx={{
                '& .MuiOutlinedInput-root': {
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  color: 'white',
                  '& fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                  },
                  '&:hover fieldset': {
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'primary.main',
                  },
                },
                '& .MuiInputBase-input::placeholder': {
                  color: 'rgba(255, 255, 255, 0.5)',
                },
              }}
            />
            
            <IconButton
              onClick={handleSendMessage}
              disabled={!message.trim()}
              sx={{
                backgroundColor: message.trim() ? 'primary.main' : 'rgba(255, 255, 255, 0.1)',
                color: 'white',
                '&:hover': {
                  backgroundColor: message.trim() ? 'primary.dark' : 'rgba(255, 255, 255, 0.2)',
                },
                '&.Mui-disabled': {
                  color: 'rgba(255, 255, 255, 0.3)',
                },
              }}
            >
              <Send />
            </IconButton>
          </Box>
        </Box>
      </Paper>
    </Fade>
  );
};

export default Chat;
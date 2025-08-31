const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { initializeWorkers } = require('./config/mediasoup');
const roomManager = require('./utils/roomManager');
const sfuRoutes = require('./routes/sfu');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('uploads'));

// Serve React app
app.use(express.static(path.join(__dirname, 'client/build')));

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// Store rooms and users
const rooms = new Map();
const users = new Map();

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// SFU routes
app.use('/api/sfu', sfuRoutes);

// File upload endpoint
app.post('/api/upload', upload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const fileUrl = `${req.protocol}://${req.get('host')}/${req.file.filename}`;
    res.json({ 
      message: 'File uploaded successfully', 
      fileUrl: fileUrl,
      filename: req.file.filename 
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Catch-all handler: send back React's index.html file for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // Join room
  socket.on('join-room', async (roomId, userId, userName) => {
    console.log(`User ${userName} (${userId}) joining room ${roomId}`);
    
    socket.join(roomId);
    
    // Store user info
    users.set(socket.id, {
      userId,
      userName,
      roomId,
      socketId: socket.id
    });
    
    // Initialize room if it doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        id: roomId,
        users: new Map(),
        createdAt: new Date()
      });
    }
    
    const room = rooms.get(roomId);
    room.users.set(userId, {
      userId,
      userName,
      socketId: socket.id,
      joinedAt: new Date()
    });
    
    // Create or get SFU room
    try {
      let sfuRoom = roomManager.getRoom(roomId);
      if (!sfuRoom) {
        sfuRoom = await roomManager.createRoom(roomId);
      }
      
      // Add peer to SFU room
      roomManager.addPeer(roomId, userId, {
        socketId: socket.id,
        userName
      });
    } catch (error) {
      console.error('Error setting up SFU room:', error);
    }
    
    // Notify existing users in the room
    socket.to(roomId).emit('user-joined', {
      userId,
      userName,
      socketId: socket.id
    });
    
    // Send current room users to the new user
    const roomUsers = Array.from(room.users.values()).filter(user => user.socketId !== socket.id);
    socket.emit('room-users', roomUsers);
    
    console.log(`Room ${roomId} now has ${room.users.size} users`);
  });
  
  // Handle WebRTC signaling
  socket.on('offer', (data) => {
    console.log('Offer from', socket.id, 'to', data.target);
    socket.to(data.target).emit('offer', {
      offer: data.offer,
      sender: socket.id
    });
  });
  
  socket.on('answer', (data) => {
    console.log('Answer from', socket.id, 'to', data.target);
    socket.to(data.target).emit('answer', {
      answer: data.answer,
      sender: socket.id
    });
  });
  
  socket.on('ice-candidate', (data) => {
    console.log('ICE candidate from', socket.id, 'to', data.target);
    socket.to(data.target).emit('ice-candidate', {
      candidate: data.candidate,
      sender: socket.id
    });
  });
  
  // Handle screen sharing
  socket.on('start-screen-share', (roomId) => {
    const user = users.get(socket.id);
    if (user) {
      socket.to(roomId).emit('user-started-screen-share', {
        userId: user.userId,
        userName: user.userName,
        socketId: socket.id
      });
    }
  });
  
  socket.on('stop-screen-share', (roomId) => {
    const user = users.get(socket.id);
    if (user) {
      socket.to(roomId).emit('user-stopped-screen-share', {
        userId: user.userId,
        userName: user.userName,
        socketId: socket.id
      });
    }
  });
  
  // Handle video sharing
  socket.on('share-video', (data) => {
    const user = users.get(socket.id);
    if (user) {
      socket.to(data.roomId).emit('video-shared', {
        ...data,
        sharedBy: {
          userId: user.userId,
          userName: user.userName
        }
      });
    }
  });
  
  // Handle chat messages
  socket.on('chat-message', (data) => {
    const user = users.get(socket.id);
    if (user) {
      io.to(data.roomId).emit('chat-message', {
        message: data.message,
        sender: {
          userId: user.userId,
          userName: user.userName
        },
        timestamp: new Date()
      });
    }
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    const user = users.get(socket.id);
    if (user) {
      const { roomId, userId, userName } = user;
      
      // Remove user from room
      if (rooms.has(roomId)) {
        const room = rooms.get(roomId);
        room.users.delete(userId);
        
        // Remove peer from SFU room
        roomManager.removePeer(roomId, userId);
        
        // Notify other users in the room
        socket.to(roomId).emit('user-left', {
          userId,
          userName,
          socketId: socket.id
        });
        
        // Remove room if empty
        if (room.users.size === 0) {
          rooms.delete(roomId);
          console.log(`Room ${roomId} deleted (empty)`);
        } else {
          console.log(`Room ${roomId} now has ${room.users.size} users`);
        }
      }
      
      // Remove user from users map
      users.delete(socket.id);
    }
  });
});

// Create uploads directory if it doesn't exist
const fs = require('fs');
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Initialize mediasoup workers
initializeWorkers().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`WebSocket server ready for connections`);
    console.log(`mediasoup SFU initialized`);
  });
}).catch(error => {
  console.error('Failed to initialize mediasoup:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
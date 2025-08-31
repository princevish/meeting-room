# Video Calling and Screen Sharing App

A real-time video calling application with screen sharing capabilities built using Node.js, React, and mediasoup SFU (Selective Forwarding Unit).

## Features

- 🎥 Video calling with multiple participants
- 🖥️ Screen sharing functionality
- 📹 Video file sharing
- 🏠 Room-based meetings
- 🔄 Real-time communication using WebRTC
- 🚀 SFU architecture for scalable media routing

## Tech Stack

### Backend
- Node.js
- Express.js
- Socket.io
- mediasoup (SFU)
- CORS
- Multer (file uploads)

### Frontend
- React 18
- Material-UI
- Socket.io Client
- Styled Components
- React Router
- React Webcam

## Installation

### Backend Setup

1. Install backend dependencies:
```bash
npm install
```

2. Start the backend server:
```bash
npm run dev
```

The server will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to the client directory:
```bash
cd client
```

2. Install frontend dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

The client will run on `http://localhost:3000`

## Usage

1. Open your browser and navigate to `http://localhost:3000`
2. Enter a room name to join or create a meeting
3. Allow camera and microphone permissions
4. Share the room link with other participants
5. Use the screen share button to share your screen
6. Upload and share video files during the meeting

## Project Structure

```
video-calling-app/
├── server.js              # Main server file
├── config/               # Configuration files
├── routes/               # API routes
├── utils/                # Utility functions
├── uploads/              # File upload directory
├── client/               # React frontend
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom hooks
│   │   ├── utils/        # Frontend utilities
│   │   └── App.js        # Main App component
│   └── public/           # Static files
└── package.json          # Backend dependencies
```

## Environment Variables

Create a `.env` file in the root directory:

```env
PORT=3001
NODE_ENV=development
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT License
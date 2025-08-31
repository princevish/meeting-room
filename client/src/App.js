import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { SocketProvider } from './contexts/SocketContext';
import { MediaProvider } from './contexts/MediaContext';
import { WebRTCProvider } from './contexts/WebRTCContext';
import Home from './pages/Home';
import Room from './pages/Room';
import './App.css';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#121212',
      paper: '#1e1e1e',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SocketProvider>
        <MediaProvider>
          <WebRTCProvider>
            <Router>
              <div className="App">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/room/:roomId" element={<Room />} />
                </Routes>
              </div>
            </Router>
          </WebRTCProvider>
        </MediaProvider>
      </SocketProvider>
    </ThemeProvider>
  );
}

export default App;
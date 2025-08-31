import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Slider,
  Divider,
  IconButton,
  Button,
  Alert,
  Tabs,
  Tab,
  Fade,
} from '@mui/material';
import {
  Close,
  Mic,
  Videocam,
  Speaker,
  Settings as SettingsIcon,
  Refresh,
  YouTube,
} from "@mui/icons-material";
import { useMedia } from '../contexts/MediaContext';

const Settings = ({ isOpen, onClose, onSaveSettings }) => {
  const [tabValue, setTabValue] = useState(0);
  const [settings, setSettings] = useState({
    audioInputDevice: '',
    audioOutputDevice: '',
    videoInputDevice: '',
    audioInputVolume: 80,
    audioOutputVolume: 80,
    videoQuality: 'high',
    enableNoiseCancellation: true,
    enableEchoCancellation: true,
    enableAutoGainControl: true,
    mirrorLocalVideo: true,
    enableVirtualBackground: false,
    backgroundBlur: 0,
  });
  const [devices, setDevices] = useState({
    audioInputs: [],
    audioOutputs: [],
    videoInputs: [],
  });
  const [isTestingAudio, setIsTestingAudio] = useState(false);
  const [isTestingVideo, setIsTestingVideo] = useState(false);
  const [error, setError] = useState('');
  
  const { getDevices } = useMedia();

  useEffect(() => {
    if (isOpen) {
      loadDevices();
      loadSettings();
    }
  }, [isOpen]);

  const loadDevices = async () => {
    try {
      const deviceList = await getDevices();
      setDevices(deviceList);
      setError('');
    } catch (err) {
      setError('Failed to load devices. Please check permissions.');
    }
  };

  const loadSettings = () => {
    // Load settings from localStorage or use defaults
    const savedSettings = localStorage.getItem('meetingSettings');
    if (savedSettings) {
      setSettings({ ...settings, ...JSON.parse(savedSettings) });
    }
  };

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = () => {
    // Save to localStorage
    localStorage.setItem('meetingSettings', JSON.stringify(settings));
    
    // Notify parent component
    if (onSaveSettings) {
      onSaveSettings(settings);
    }
    
    onClose();
  };

  const handleTestAudio = async () => {
    setIsTestingAudio(true);
    try {
      // Create a test tone
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(440, audioContext.currentTime); // A4 note
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      
      oscillator.start();
      
      setTimeout(() => {
        oscillator.stop();
        audioContext.close();
        setIsTestingAudio(false);
      }, 1000);
    } catch (err) {
      setError('Audio test failed');
      setIsTestingAudio(false);
    }
  };

  const handleTestVideo = async () => {
    setIsTestingVideo(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: settings.videoInputDevice ? { exact: settings.videoInputDevice } : undefined,
        },
      });
      
      // Stop the stream after a brief test
      setTimeout(() => {
        stream.getTracks().forEach(track => track.stop());
        setIsTestingVideo(false);
      }, 2000);
    } catch (err) {
      setError('Video test failed');
      setIsTestingVideo(false);
    }
  };

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ p: 2 }}>{children}</Box>}
    </div>
  );

  if (!isOpen) return null;

  return (
    <Fade in={isOpen}>
      <Paper
        elevation={8}
        sx={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 500,
          maxWidth: "calc(100vw - 32px)",
          maxHeight: "calc(100vh - 32px)",
          backgroundColor: "rgba(0, 0, 0, 0.95)",
          backdropFilter: "blur(10px)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: 2,
          display: "flex",
          flexDirection: "column",
          zIndex: 1300,
        }}
      >
        {/* Header */}
        <Box
          sx={{
            p: 2,
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <SettingsIcon sx={{ color: "primary.main" }} />
            <Typography variant="h6" color="white">
              Settings
            </Typography>
          </Box>

          <IconButton size="small" onClick={onClose} sx={{ color: "white" }}>
            <Close />
          </IconButton>
        </Box>

        {/* Error alert */}
        {error && (
          <Alert
            severity="error"
            sx={{ m: 2, mb: 0 }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {/* Tabs */}
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          sx={{
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
            "& .MuiTab-root": {
              color: "rgba(255, 255, 255, 0.7)",
              "&.Mui-selected": {
                color: "primary.main",
              },
            },
          }}
        >
          <Tab label="Audio" />
          <Tab label="Video" />
          <Tab label="Advanced" />
        </Tabs>

        {/* Content */}
        <Box
          sx={{
            flex: 1,
            overflowY: "auto",
            "&::-webkit-scrollbar": {
              width: "6px",
            },
            "&::-webkit-scrollbar-track": {
              backgroundColor: "rgba(255, 255, 255, 0.1)",
            },
            "&::-webkit-scrollbar-thumb": {
              backgroundColor: "rgba(255, 255, 255, 0.3)",
              borderRadius: "3px",
            },
          }}
        >
          {/* Audio Tab */}
          <TabPanel value={tabValue} index={0}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {/* Microphone */}
              <Box>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}
                >
                  <Mic sx={{ color: "primary.main" }} />
                  <Typography variant="h6" color="white">
                    Microphone
                  </Typography>
                </Box>

                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel sx={{ color: "rgba(255, 255, 255, 0.7)" }}>
                    Input Device
                  </InputLabel>
                  <Select
                    value={settings.audioInputDevice}
                    onChange={(e) =>
                      handleSettingChange("audioInputDevice", e.target.value)
                    }
                    sx={{
                      color: "white",
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "rgba(255, 255, 255, 0.2)",
                      },
                    }}
                  >
                    {devices.audioInputs.map((device) => (
                      <MenuItem key={device.deviceId} value={device.deviceId}>
                        {device.label ||
                          `Microphone ${device.deviceId.slice(0, 8)}`}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Typography variant="body2" color="white" gutterBottom>
                  Input Volume: {settings.audioInputVolume}%
                </Typography>
                <Slider
                  value={settings.audioInputVolume}
                  onChange={(e, value) =>
                    handleSettingChange("audioInputVolume", value)
                  }
                  min={0}
                  max={100}
                  sx={{ color: "primary.main" }}
                />
              </Box>

              <Divider sx={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }} />

              {/* Speaker */}
              <Box>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}
                >
                  <Speaker sx={{ color: "primary.main" }} />
                  <Typography variant="h6" color="white">
                    Speaker
                  </Typography>
                </Box>

                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel sx={{ color: "rgba(255, 255, 255, 0.7)" }}>
                    Output Device
                  </InputLabel>
                  <Select
                    value={settings.audioOutputDevice}
                    onChange={(e) =>
                      handleSettingChange("audioOutputDevice", e.target.value)
                    }
                    sx={{
                      color: "white",
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "rgba(255, 255, 255, 0.2)",
                      },
                    }}
                  >
                    {devices.audioOutputs.map((device) => (
                      <MenuItem key={device.deviceId} value={device.deviceId}>
                        {device.label ||
                          `Speaker ${device.deviceId.slice(0, 8)}`}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Typography variant="body2" color="white" gutterBottom>
                  Output Volume: {settings.audioOutputVolume}%
                </Typography>
                <Slider
                  value={settings.audioOutputVolume}
                  onChange={(e, value) =>
                    handleSettingChange("audioOutputVolume", value)
                  }
                  min={0}
                  max={100}
                  sx={{ color: "primary.main" }}
                />

                <Button
                  variant="outlined"
                  startIcon={<YouTube />}
                  onClick={handleTestAudio}
                  disabled={isTestingAudio}
                  sx={{ mt: 1 }}
                >
                  {isTestingAudio ? "Testing..." : "Test Audio"}
                </Button>
              </Box>
            </Box>
          </TabPanel>

          {/* Video Tab */}
          <TabPanel value={tabValue} index={1}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {/* Camera */}
              <Box>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}
                >
                  <Videocam sx={{ color: "primary.main" }} />
                  <Typography variant="h6" color="white">
                    Camera
                  </Typography>
                </Box>

                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel sx={{ color: "rgba(255, 255, 255, 0.7)" }}>
                    Camera Device
                  </InputLabel>
                  <Select
                    value={settings.videoInputDevice}
                    onChange={(e) =>
                      handleSettingChange("videoInputDevice", e.target.value)
                    }
                    sx={{
                      color: "white",
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "rgba(255, 255, 255, 0.2)",
                      },
                    }}
                  >
                    {devices.videoInputs.map((device) => (
                      <MenuItem key={device.deviceId} value={device.deviceId}>
                        {device.label ||
                          `Camera ${device.deviceId.slice(0, 8)}`}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel sx={{ color: "rgba(255, 255, 255, 0.7)" }}>
                    Video Quality
                  </InputLabel>
                  <Select
                    value={settings.videoQuality}
                    onChange={(e) =>
                      handleSettingChange("videoQuality", e.target.value)
                    }
                    sx={{
                      color: "white",
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "rgba(255, 255, 255, 0.2)",
                      },
                    }}
                  >
                    <MenuItem value="low">Low (480p)</MenuItem>
                    <MenuItem value="medium">Medium (720p)</MenuItem>
                    <MenuItem value="high">High (1080p)</MenuItem>
                  </Select>
                </FormControl>

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.mirrorLocalVideo}
                      onChange={(e) =>
                        handleSettingChange(
                          "mirrorLocalVideo",
                          e.target.checked
                        )
                      }
                      sx={{ color: "primary.main" }}
                    />
                  }
                  label={
                    <Typography color="white">Mirror local video</Typography>
                  }
                  sx={{ mb: 2 }}
                />

                <Button
                  variant="outlined"
                  startIcon={<YouTube />}
                  onClick={handleTestVideo}
                  disabled={isTestingVideo}
                >
                  {isTestingVideo ? "Testing..." : "Test Camera"}
                </Button>
              </Box>
            </Box>
          </TabPanel>

          {/* Advanced Tab */}
          <TabPanel value={tabValue} index={2}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography variant="h6" color="white" gutterBottom>
                Audio Processing
              </Typography>

              <FormControlLabel
                control={
                  <Switch
                    checked={settings.enableNoiseCancellation}
                    onChange={(e) =>
                      handleSettingChange(
                        "enableNoiseCancellation",
                        e.target.checked
                      )
                    }
                  />
                }
                label={
                  <Typography color="white">Noise Cancellation</Typography>
                }
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={settings.enableEchoCancellation}
                    onChange={(e) =>
                      handleSettingChange(
                        "enableEchoCancellation",
                        e.target.checked
                      )
                    }
                  />
                }
                label={<Typography color="white">Echo Cancellation</Typography>}
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={settings.enableAutoGainControl}
                    onChange={(e) =>
                      handleSettingChange(
                        "enableAutoGainControl",
                        e.target.checked
                      )
                    }
                  />
                }
                label={<Typography color="white">Auto Gain Control</Typography>}
              />

              <Divider
                sx={{ backgroundColor: "rgba(255, 255, 255, 0.1)", my: 2 }}
              />

              <Typography variant="h6" color="white" gutterBottom>
                Video Effects
              </Typography>

              <FormControlLabel
                control={
                  <Switch
                    checked={settings.enableVirtualBackground}
                    onChange={(e) =>
                      handleSettingChange(
                        "enableVirtualBackground",
                        e.target.checked
                      )
                    }
                  />
                }
                label={
                  <Typography color="white">Virtual Background</Typography>
                }
              />

              <Typography variant="body2" color="white" gutterBottom>
                Background Blur: {settings.backgroundBlur}%
              </Typography>
              <Slider
                value={settings.backgroundBlur}
                onChange={(e, value) =>
                  handleSettingChange("backgroundBlur", value)
                }
                min={0}
                max={100}
                disabled={!settings.enableVirtualBackground}
                sx={{ color: "primary.main" }}
              />
            </Box>
          </TabPanel>
        </Box>

        {/* Footer */}
        <Box
          sx={{
            p: 2,
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Button
            startIcon={<Refresh />}
            onClick={loadDevices}
            sx={{ color: "white" }}
          >
            Refresh Devices
          </Button>

          <Box sx={{ display: "flex", gap: 1 }}>
            <Button onClick={onClose} sx={{ color: "white" }}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSaveSettings}
              sx={{ backgroundColor: "primary.main" }}
            >
              Save Settings
            </Button>
          </Box>
        </Box>
      </Paper>
    </Fade>
  );
};

export default Settings;
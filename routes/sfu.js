const express = require('express');
const router = express.Router();
const roomManager = require('../utils/roomManager');
const { createWebRtcTransport, createProducer, createConsumer } = require('../config/mediasoup');

// Get router RTP capabilities
router.get('/rtp-capabilities/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    
    let room = roomManager.getRoom(roomId);
    if (!room) {
      room = await roomManager.createRoom(roomId);
    }
    
    res.json({
      rtpCapabilities: room.router.rtpCapabilities
    });
  } catch (error) {
    console.error('Error getting RTP capabilities:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create WebRTC transport
router.post('/create-transport', async (req, res) => {
  try {
    const { roomId, peerId, direction } = req.body;
    
    const room = roomManager.getRoom(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }
    
    const transport = await createWebRtcTransport(room.router);
    const transportId = `${peerId}-${direction}-${Date.now()}`;
    
    roomManager.addTransport(roomId, peerId, transportId, transport);
    
    res.json({
      transportId,
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters
    });
  } catch (error) {
    console.error('Error creating transport:', error);
    res.status(500).json({ error: error.message });
  }
});

// Connect transport
router.post('/connect-transport', async (req, res) => {
  try {
    const { roomId, peerId, transportId, dtlsParameters } = req.body;
    
    const peer = roomManager.getPeer(roomId, peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer not found' });
    }
    
    const transport = peer.transports.get(transportId);
    if (!transport) {
      return res.status(404).json({ error: 'Transport not found' });
    }
    
    await transport.connect({ dtlsParameters });
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error connecting transport:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create producer
router.post('/produce', async (req, res) => {
  try {
    const { roomId, peerId, transportId, kind, rtpParameters } = req.body;
    
    const peer = roomManager.getPeer(roomId, peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer not found' });
    }
    
    const transport = peer.transports.get(transportId);
    if (!transport) {
      return res.status(404).json({ error: 'Transport not found' });
    }
    
    const producer = await createProducer(transport, rtpParameters, kind);
    roomManager.addProducer(roomId, peerId, producer.id, producer);
    
    res.json({
      producerId: producer.id
    });
  } catch (error) {
    console.error('Error creating producer:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create consumer
router.post('/consume', async (req, res) => {
  try {
    const { roomId, peerId, transportId, producerId, rtpCapabilities } = req.body;
    
    const room = roomManager.getRoom(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }
    
    const peer = roomManager.getPeer(roomId, peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer not found' });
    }
    
    const transport = peer.transports.get(transportId);
    if (!transport) {
      return res.status(404).json({ error: 'Transport not found' });
    }
    
    // Find the producer
    let producer = null;
    room.peers.forEach(p => {
      if (p.producers.has(producerId)) {
        producer = p.producers.get(producerId);
      }
    });
    
    if (!producer) {
      return res.status(404).json({ error: 'Producer not found' });
    }
    
    if (!room.router.canConsume({ producerId, rtpCapabilities })) {
      return res.status(400).json({ error: 'Cannot consume' });
    }
    
    const consumer = await transport.consume({
      producerId,
      rtpCapabilities,
      paused: true
    });
    
    roomManager.addConsumer(roomId, peerId, consumer.id, consumer);
    
    res.json({
      consumerId: consumer.id,
      producerId,
      kind: consumer.kind,
      rtpParameters: consumer.rtpParameters,
      type: consumer.type,
      producerPaused: consumer.producerPaused
    });
  } catch (error) {
    console.error('Error creating consumer:', error);
    res.status(500).json({ error: error.message });
  }
});

// Resume consumer
router.post('/resume-consumer', async (req, res) => {
  try {
    const { roomId, peerId, consumerId } = req.body;
    
    const peer = roomManager.getPeer(roomId, peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer not found' });
    }
    
    const consumer = peer.consumers.get(consumerId);
    if (!consumer) {
      return res.status(404).json({ error: 'Consumer not found' });
    }
    
    await consumer.resume();
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error resuming consumer:', error);
    res.status(500).json({ error: error.message });
  }
});

// Pause consumer
router.post('/pause-consumer', async (req, res) => {
  try {
    const { roomId, peerId, consumerId } = req.body;
    
    const peer = roomManager.getPeer(roomId, peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer not found' });
    }
    
    const consumer = peer.consumers.get(consumerId);
    if (!consumer) {
      return res.status(404).json({ error: 'Consumer not found' });
    }
    
    await consumer.pause();
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error pausing consumer:', error);
    res.status(500).json({ error: error.message });
  }
});

// Close producer
router.post('/close-producer', async (req, res) => {
  try {
    const { roomId, peerId, producerId } = req.body;
    
    const peer = roomManager.getPeer(roomId, peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer not found' });
    }
    
    const producer = peer.producers.get(producerId);
    if (!producer) {
      return res.status(404).json({ error: 'Producer not found' });
    }
    
    producer.close();
    peer.producers.delete(producerId);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error closing producer:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get room stats
router.get('/room-stats/:roomId', (req, res) => {
  try {
    const { roomId } = req.params;
    const stats = roomManager.getRoomStats(roomId);
    
    if (!stats) {
      return res.status(404).json({ error: 'Room not found' });
    }
    
    res.json(stats);
  } catch (error) {
    console.error('Error getting room stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all rooms stats
router.get('/all-rooms-stats', (req, res) => {
  try {
    const stats = roomManager.getAllRoomsStats();
    res.json(stats);
  } catch (error) {
    console.error('Error getting all rooms stats:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
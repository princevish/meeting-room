const { createRouter } = require('../config/mediasoup');

class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  // Create a new room
  async createRoom(roomId) {
    if (this.rooms.has(roomId)) {
      return this.rooms.get(roomId);
    }

    const router = await createRouter();
    
    const room = {
      id: roomId,
      router,
      peers: new Map(),
      createdAt: new Date(),
      lastActivity: new Date()
    };

    this.rooms.set(roomId, room);
    console.log(`Room ${roomId} created`);
    
    return room;
  }

  // Get room by ID
  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  // Add peer to room
  addPeer(roomId, peerId, peerInfo) {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error(`Room ${roomId} not found`);
    }

    const peer = {
      id: peerId,
      ...peerInfo,
      producers: new Map(),
      consumers: new Map(),
      transports: new Map(),
      joinedAt: new Date()
    };

    room.peers.set(peerId, peer);
    room.lastActivity = new Date();
    
    console.log(`Peer ${peerId} added to room ${roomId}`);
    return peer;
  }

  // Remove peer from room
  removePeer(roomId, peerId) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return false;
    }

    const peer = room.peers.get(peerId);
    if (!peer) {
      return false;
    }

    // Close all peer's producers
    peer.producers.forEach(producer => {
      producer.close();
    });

    // Close all peer's consumers
    peer.consumers.forEach(consumer => {
      consumer.close();
    });

    // Close all peer's transports
    peer.transports.forEach(transport => {
      transport.close();
    });

    room.peers.delete(peerId);
    room.lastActivity = new Date();

    console.log(`Peer ${peerId} removed from room ${roomId}`);

    // Remove room if empty
    if (room.peers.size === 0) {
      this.removeRoom(roomId);
    }

    return true;
  }

  // Remove room
  removeRoom(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return false;
    }

    // Close all peers
    room.peers.forEach((peer, peerId) => {
      this.removePeer(roomId, peerId);
    });

    // Close router
    room.router.close();

    this.rooms.delete(roomId);
    console.log(`Room ${roomId} removed`);
    
    return true;
  }

  // Get peer from room
  getPeer(roomId, peerId) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return null;
    }
    return room.peers.get(peerId);
  }

  // Get all peers in room except specified peer
  getOtherPeers(roomId, excludePeerId) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return [];
    }

    const peers = [];
    room.peers.forEach((peer, peerId) => {
      if (peerId !== excludePeerId) {
        peers.push(peer);
      }
    });

    return peers;
  }

  // Add transport to peer
  addTransport(roomId, peerId, transportId, transport) {
    const peer = this.getPeer(roomId, peerId);
    if (!peer) {
      throw new Error(`Peer ${peerId} not found in room ${roomId}`);
    }

    peer.transports.set(transportId, transport);
    console.log(`Transport ${transportId} added to peer ${peerId}`);
  }

  // Add producer to peer
  addProducer(roomId, peerId, producerId, producer) {
    const peer = this.getPeer(roomId, peerId);
    if (!peer) {
      throw new Error(`Peer ${peerId} not found in room ${roomId}`);
    }

    peer.producers.set(producerId, producer);
    console.log(`Producer ${producerId} added to peer ${peerId}`);
  }

  // Add consumer to peer
  addConsumer(roomId, peerId, consumerId, consumer) {
    const peer = this.getPeer(roomId, peerId);
    if (!peer) {
      throw new Error(`Peer ${peerId} not found in room ${roomId}`);
    }

    peer.consumers.set(consumerId, consumer);
    console.log(`Consumer ${consumerId} added to peer ${peerId}`);
  }

  // Get room statistics
  getRoomStats(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return null;
    }

    return {
      id: roomId,
      peerCount: room.peers.size,
      createdAt: room.createdAt,
      lastActivity: room.lastActivity,
      peers: Array.from(room.peers.keys())
    };
  }

  // Get all rooms statistics
  getAllRoomsStats() {
    const stats = [];
    this.rooms.forEach((room, roomId) => {
      stats.push(this.getRoomStats(roomId));
    });
    return stats;
  }

  // Clean up inactive rooms (older than 1 hour with no activity)
  cleanupInactiveRooms() {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const roomsToRemove = [];

    this.rooms.forEach((room, roomId) => {
      if (room.lastActivity < oneHourAgo && room.peers.size === 0) {
        roomsToRemove.push(roomId);
      }
    });

    roomsToRemove.forEach(roomId => {
      this.removeRoom(roomId);
    });

    if (roomsToRemove.length > 0) {
      console.log(`Cleaned up ${roomsToRemove.length} inactive rooms`);
    }
  }
}

// Singleton instance
const roomManager = new RoomManager();

// Clean up inactive rooms every 30 minutes
setInterval(() => {
  roomManager.cleanupInactiveRooms();
}, 30 * 60 * 1000);

module.exports = roomManager;
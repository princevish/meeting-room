const mediasoup = require('mediasoup');

// mediasoup Workers
const workers = [];
let nextWorkerIdx = 0;

// mediasoup Router options
const mediaCodecs = [
  {
    kind: 'audio',
    mimeType: 'audio/opus',
    clockRate: 48000,
    channels: 2,
  },
  {
    kind: 'video',
    mimeType: 'video/VP8',
    clockRate: 90000,
    parameters: {
      'x-google-start-bitrate': 1000,
    },
  },
  {
    kind: 'video',
    mimeType: 'video/VP9',
    clockRate: 90000,
    parameters: {
      'profile-id': 2,
      'x-google-start-bitrate': 1000,
    },
  },
  {
    kind: 'video',
    mimeType: 'video/h264',
    clockRate: 90000,
    parameters: {
      'packetization-mode': 1,
      'profile-level-id': '4d0032',
      'level-asymmetry-allowed': 1,
      'x-google-start-bitrate': 1000,
    },
  },
  {
    kind: 'video',
    mimeType: 'video/h264',
    clockRate: 90000,
    parameters: {
      'packetization-mode': 1,
      'profile-level-id': '42e01f',
      'level-asymmetry-allowed': 1,
      'x-google-start-bitrate': 1000,
    },
  },
];

// WebRTC Transport options
const webRtcTransportOptions = {
  listenIps: [
    {
      ip: process.env.MEDIASOUP_LISTEN_IP || '127.0.0.1',
      announcedIp: process.env.MEDIASOUP_ANNOUNCED_IP || '127.0.0.1',
    },
  ],
  enableUdp: true,
  enableTcp: true,
  preferUdp: true,
  portRange: {
    min: parseInt(process.env.MEDIASOUP_MIN_PORT) || 10000,
    max: parseInt(process.env.MEDIASOUP_MAX_PORT) || 10100,
  },
};

// Initialize mediasoup workers
async function initializeWorkers() {
  const numWorkers = Object.keys(require('os').cpus()).length;
  
  console.log(`Creating ${numWorkers} mediasoup workers...`);
  
  for (let i = 0; i < numWorkers; i++) {
    const worker = await mediasoup.createWorker({
      logLevel: 'warn',
      logTags: [
        'info',
        'ice',
        'dtls',
        'rtp',
        'srtp',
        'rtcp',
      ],
      rtcMinPort: 10000,
      rtcMaxPort: 10100,
    });
    
    worker.on('died', (error) => {
      console.error('mediasoup worker died:', error);
      setTimeout(() => process.exit(1), 2000);
    });
    
    workers.push(worker);
    console.log(`mediasoup worker ${i + 1} created [pid:${worker.pid}]`);
  }
}

// Get next worker using round-robin
function getNextWorker() {
  const worker = workers[nextWorkerIdx];
  nextWorkerIdx = (nextWorkerIdx + 1) % workers.length;
  return worker;
}

// Create router
async function createRouter() {
  const worker = getNextWorker();
  const router = await worker.createRouter({ mediaCodecs });
  return router;
}

// Create WebRTC transport
async function createWebRtcTransport(router) {
  const transport = await router.createWebRtcTransport(webRtcTransportOptions);
  
  transport.on('dtlsstatechange', (dtlsState) => {
    if (dtlsState === 'closed') {
      transport.close();
    }
  });
  
  transport.on('close', () => {
    console.log('WebRTC transport closed');
  });
  
  return transport;
}

// Create producer
async function createProducer(transport, rtpParameters, kind) {
  const producer = await transport.produce({
    kind,
    rtpParameters,
  });
  
  producer.on('transportclose', () => {
    producer.close();
  });
  
  return producer;
}

// Create consumer
async function createConsumer(transport, producer, rtpCapabilities) {
  if (!router.canConsume({ producerId: producer.id, rtpCapabilities })) {
    throw new Error('Cannot consume');
  }
  
  const consumer = await transport.consume({
    producerId: producer.id,
    rtpCapabilities,
    paused: true,
  });
  
  consumer.on('transportclose', () => {
    consumer.close();
  });
  
  consumer.on('producerclose', () => {
    consumer.close();
  });
  
  return consumer;
}

module.exports = {
  initializeWorkers,
  createRouter,
  createWebRtcTransport,
  createProducer,
  createConsumer,
  mediaCodecs,
  webRtcTransportOptions,
};
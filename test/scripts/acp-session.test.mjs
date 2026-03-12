import { WebSocket } from 'ws';

const GATEWAY_URL = 'ws://localhost:18789';
const GATEWAY_TOKEN = 'c6b09921ea242311955627b3868849c3a3b11bacfaeab5d6';

const ws = new WebSocket(GATEWAY_URL, {
  headers: {
    'Origin': 'http://localhost:18789'
  }
});

let connectNonce = null;

ws.on('open', () => {
  console.log('✅ WebSocket connected');
});

ws.on('message', (data) => {
  const msg = JSON.parse(data.toString());
  console.log('📥 Received:', JSON.stringify(msg, null, 2).slice(0, 500));

  if (msg.type === 'event' && msg.event === 'connect.challenge') {
    connectNonce = msg.payload?.nonce;
    console.log('🔐 Got challenge nonce:', connectNonce);
    sendConnect();
  }

  if (msg.type === 'res') {
    if (msg.ok) {
      console.log('✅ Response OK:', msg.id);
    } else {
      console.log('❌ Response Error:', msg.error);
    }
  }
});

ws.on('error', (err) => {
  console.error('❌ WebSocket error:', err.message);
});

ws.on('close', (code, reason) => {
  console.log(`🔌 WebSocket closed: ${code} - ${reason}`);
});

function sendConnect() {
  const connectParams = {
    minProtocol: 3,
    maxProtocol: 3,
    client: {
      id: 'webchat-ui',
      version: '1.0.0',
      platform: 'test',
      mode: 'webchat'
    },
    role: 'operator',
    scopes: ['operator.read', 'operator.write', 'operator.admin'],
    auth: { token: GATEWAY_TOKEN }
  };

  const frame = {
    type: 'req',
    id: 'connect-1',
    method: 'connect',
    params: connectParams
  };

  console.log('📤 Sending connect...');
  ws.send(JSON.stringify(frame));
}

function testAcpSpawn() {
  const frame = {
    type: 'req',
    id: 'agent-acp-1',
    method: 'agent',
    params: {
      message: 'Say hello and tell me what you can do',
      agentId: 'codex',
      idempotencyKey: 'test-acp-' + Date.now()
    }
  };

  console.log('📤 Sending agent request to codex (ACP runtime)...');
  ws.send(JSON.stringify(frame));
}

setTimeout(() => {
  if (ws.readyState === WebSocket.OPEN) {
    testAcpSpawn();
  }
}, 2000);

setTimeout(() => {
  console.log('⏰ Test timeout, closing...');
  ws.close();
  process.exit(0);
}, 30000);

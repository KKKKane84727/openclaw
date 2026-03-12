import { WebSocket } from 'ws';

const GATEWAY_URL = 'ws://localhost:18789';
const GATEWAY_TOKEN = 'c6b09921ea242311955627b3868849c3a3b11bacfaeab5d6';

const ws = new WebSocket(GATEWAY_URL, {
  headers: {
    'Origin': 'http://localhost:18789'
  }
});

let connectNonce = null;
let messageId = 0;

function generateId() {
  return `msg-${++messageId}`;
}

ws.on('open', () => {
  console.log('✅ WebSocket connected');
});

ws.on('message', (data) => {
  const msg = JSON.parse(data.toString());
  console.log('📥 Received:', JSON.stringify(msg, null, 2).slice(0, 800));

  if (msg.type === 'event' && msg.event === 'connect.challenge') {
    connectNonce = msg.payload?.nonce;
    console.log('🔐 Got challenge nonce:', connectNonce);
    sendConnect();
  }

  if (msg.type === 'res') {
    if (msg.ok) {
      console.log('✅ Response OK:', msg.id);
      
      // If this is the connect response, send the tool call
      if (msg.id === 'connect-1') {
        console.log('🔗 Connected successfully, sending Tavily search request...');
        setTimeout(sendTavilySearch, 1000);
      }
      
      // If this is the tool response, close connection
      if (msg.id === 'tavily-search-1') {
        console.log('\n✅ Tavily search completed successfully!');
        setTimeout(() => {
          ws.close();
          process.exit(0);
        }, 2000);
      }
    } else {
      console.log('❌ Response Error:', msg.error);
      ws.close();
      process.exit(1);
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

function sendTavilySearch() {
  const frame = {
    type: 'req',
    id: 'tavily-search-1',
    method: 'agent',
    params: {
      message: 'Use the tavily tool to search for "OpenClaw Gateway ACP configuration best practices" and return the top 3 results',
      agentId: 'codex',
      idempotencyKey: 'tavily-test-' + Date.now()
    }
  };

  console.log('📤 Sending Tavily search request via Agent...');
  ws.send(JSON.stringify(frame));
}

setTimeout(() => {
  console.log('⏰ Test timeout, closing...');
  ws.close();
  process.exit(0);
}, 60000);

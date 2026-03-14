import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { WebSocket } from "ws";
import {
  loadStoredGatewayDeviceAuth,
  loadOrCreateBridgeDeviceIdentity,
  publicKeyRawBase64UrlFromPem,
  resolveBridgeGatewayAuth,
} from "../../skills/feishu-bridge/gateway-auth.mjs";
import {
  BACKEND_GATEWAY_CLIENT,
  getFreePort,
  onceMessage,
  openWs,
  readConnectChallengeNonce,
  restoreGatewayToken,
  rpcReq,
  startGatewayServer,
  testState,
} from "../../src/gateway/server.auth.shared.ts";
import { approveDevicePairing, requestDevicePairing } from "../../src/infra/device-pairing.ts";

type ConnectResponse = {
  type?: string;
  id?: string;
  ok?: boolean;
  payload?: Record<string, unknown>;
  error?: {
    message?: string;
    details?: {
      code?: string;
    };
  };
};

function isConnectResponse(id: string) {
  return (value: unknown): value is ConnectResponse => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    const record = value as Record<string, unknown>;
    return record.type === "res" && record.id === id;
  };
}

async function sendConnect(ws: WebSocket, params: Record<string, unknown>, id: string) {
  ws.send(
    JSON.stringify({
      type: "req",
      id,
      method: "connect",
      params,
    }),
  );
  return await onceMessage<ConnectResponse>(ws, isConnectResponse(id));
}

describe("feishu bridge gateway auth", () => {
  let server: Awaited<ReturnType<typeof startGatewayServer>>;
  let port = 0;
  let prevToken: string | undefined;
  let prevStateDir: string | undefined;
  let suiteStateDir = "";

  function buildTestPaths(name: string) {
    return {
      identityPath: path.join(suiteStateDir, "identity", `${name}-device.json`),
      authPath: path.join(suiteStateDir, "identity", `${name}-device-auth.json`),
    };
  }

  beforeAll(async () => {
    prevToken = process.env.OPENCLAW_GATEWAY_TOKEN;
    prevStateDir = process.env.OPENCLAW_STATE_DIR;
    suiteStateDir = await mkdtemp(path.join(tmpdir(), "openclaw-feishu-bridge-suite-"));
    process.env.OPENCLAW_STATE_DIR = suiteStateDir;
    testState.gatewayAuth = { mode: "token", token: "secret" };
    process.env.OPENCLAW_GATEWAY_TOKEN = "secret";
    port = await getFreePort();
    server = await startGatewayServer(port);
  });

  afterAll(async () => {
    await server.close();
    restoreGatewayToken(prevToken);
    if (prevStateDir === undefined) {
      delete process.env.OPENCLAW_STATE_DIR;
    } else {
      process.env.OPENCLAW_STATE_DIR = prevStateDir;
    }
  });

  test("device-less shared-token backend connect loses operator.write", async () => {
    const ws = await openWs(port);
    try {
      const res = await sendConnect(
        ws,
        {
          minProtocol: 3,
          maxProtocol: 3,
          client: BACKEND_GATEWAY_CLIENT,
          role: "operator",
          scopes: ["operator.read", "operator.write"],
          auth: { token: "secret" },
        },
        "connect-no-device",
      );
      expect(res.ok).toBe(true);

      const writeRes = await rpcReq(ws, "send", {
        to: "test",
        message: "hello",
        channel: "webchat",
        idempotencyKey: "feishu-bridge-no-device",
      });
      expect(writeRes.ok).toBe(false);
      expect(writeRes.error?.message).toBe("missing scope: operator.write");
    } finally {
      ws.close();
    }
  });

  test("shared-token connect with device identity keeps operator.write", async () => {
    const { identityPath, authPath } = buildTestPaths("write-scope");
    const ws = await openWs(port);
    try {
      const nonce = await readConnectChallengeNonce(ws);
      const gatewayAuth = resolveBridgeGatewayAuth({
        nonce,
        gatewayToken: "secret",
        requestedScopes: ["operator.read", "operator.write"],
        identityPath,
        authPath,
        client: BACKEND_GATEWAY_CLIENT,
        locale: "zh-CN",
        userAgent: "feishu-bridge-test",
      });

      const res = await sendConnect(ws, gatewayAuth.connectParams, "connect-with-device");
      expect(res.ok).toBe(true);
      gatewayAuth.persistHelloAuth(res.payload);

      const writeRes = await rpcReq(ws, "send", {
        to: "test",
        message: "hello",
        channel: "webchat",
        idempotencyKey: "feishu-bridge-with-device",
      });
      expect(writeRes.ok).toBe(false);
      expect(writeRes.error?.message).not.toBe("missing scope: operator.write");
      expect(writeRes.error?.message).toContain("unsupported channel: webchat");
    } finally {
      ws.close();
    }
  });

  test("subsequent connects prefer cached device token", async () => {
    const { identityPath, authPath } = buildTestPaths("cached-device-token");
    const identity = loadOrCreateBridgeDeviceIdentity(identityPath);
    const pairing = await requestDevicePairing(
      {
        deviceId: identity.deviceId,
        publicKey: publicKeyRawBase64UrlFromPem(identity.publicKeyPem),
        role: "operator",
        scopes: ["operator.read", "operator.write"],
        clientId: BACKEND_GATEWAY_CLIENT.id,
        clientMode: BACKEND_GATEWAY_CLIENT.mode,
      },
      suiteStateDir,
    );
    await approveDevicePairing(pairing.request.requestId, suiteStateDir);

    const firstWs = await openWs(port);
    try {
      const firstNonce = await readConnectChallengeNonce(firstWs);
      const firstAuth = resolveBridgeGatewayAuth({
        nonce: firstNonce,
        gatewayToken: "secret",
        requestedScopes: ["operator.read", "operator.write"],
        identityPath,
        authPath,
        client: BACKEND_GATEWAY_CLIENT,
      });
      expect(firstAuth.authMode).toBe("shared-token");

      const firstRes = await sendConnect(firstWs, firstAuth.connectParams, "connect-first");
      expect(firstRes.ok).toBe(true);
      firstAuth.persistHelloAuth(firstRes.payload);
    } finally {
      firstWs.close();
    }

    const storedAuth = loadStoredGatewayDeviceAuth({ authPath });
    expect(typeof storedAuth?.token).toBe("string");

    const secondWs = await openWs(port);
    try {
      const secondNonce = await readConnectChallengeNonce(secondWs);
      const secondAuth = resolveBridgeGatewayAuth({
        nonce: secondNonce,
        gatewayToken: "secret",
        requestedScopes: ["operator.read", "operator.write"],
        identityPath,
        authPath,
        client: BACKEND_GATEWAY_CLIENT,
      });
      expect(secondAuth.authMode).toBe("device-token");
      expect(secondAuth.connectParams.auth).toEqual({ deviceToken: storedAuth?.token });

      const secondRes = await sendConnect(secondWs, secondAuth.connectParams, "connect-second");
      expect(secondRes.ok).toBe(true);
    } finally {
      secondWs.close();
    }
  });
});

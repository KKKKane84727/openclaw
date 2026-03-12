export function createToolError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

export async function readJsonStdin() {
  let raw = "";
  for await (const chunk of process.stdin) {
    raw += chunk;
  }

  if (!raw.trim()) {
    throw createToolError("INVALID_PAYLOAD", "Expected JSON payload on stdin");
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    throw createToolError("INVALID_PAYLOAD", "stdin must contain valid JSON", {
      parseError: error.message,
    });
  }
}

export function toErrorObject(error) {
  return {
    ok: false,
    code: error?.code || "WRITE_FAILED",
    message: error?.message || "Unknown error",
    details: error?.details || {},
  };
}

export function printOk(payload) {
  process.stdout.write(`${JSON.stringify({ ok: true, ...payload }, null, 2)}\n`);
}

export function printFail(code, message, details = {}) {
  const payload = { ok: false, code, message, details };
  process.stderr.write(`${JSON.stringify(payload, null, 2)}\n`);
  return payload;
}

export function exitWithFailure(code, message, details = {}) {
  printFail(code, message, details);
  process.exit(1);
}

import fs from "node:fs";

const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const SLUG_RE = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

function invalid(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

export function requireObject(value, fieldName) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw invalid("INVALID_PAYLOAD", `${fieldName} must be an object`, { field: fieldName });
  }
  return value;
}

export function requireArray(value, fieldName) {
  if (!Array.isArray(value)) {
    throw invalid("INVALID_PAYLOAD", `${fieldName} must be an array`, { field: fieldName });
  }
  return value;
}

export function requireNonEmptyString(value, fieldName) {
  if (typeof value !== "string" || value.trim() === "") {
    throw invalid("INVALID_PAYLOAD", `${fieldName} must be a non-empty string`, {
      field: fieldName,
    });
  }
  return value.trim();
}

export function requireEnum(value, fieldName, allowed) {
  const normalized = requireNonEmptyString(value, fieldName);
  if (!allowed.includes(normalized)) {
    throw invalid("INVALID_STATUS", `${fieldName} must be one of: ${allowed.join(", ")}`, {
      field: fieldName,
      allowed,
      received: normalized,
    });
  }
  return normalized;
}

export function requireSlug(value, fieldName) {
  const normalized = requireNonEmptyString(value, fieldName);
  if (!SLUG_RE.test(normalized)) {
    throw invalid("INVALID_ID", `${fieldName} must be a stable slug`, {
      field: fieldName,
      received: normalized,
      pattern: SLUG_RE.source,
    });
  }
  return normalized;
}

export function requireIsoTimestamp(value, fieldName) {
  const normalized = requireNonEmptyString(value, fieldName);
  if (!ISO_UTC_RE.test(normalized) || Number.isNaN(Date.parse(normalized))) {
    throw invalid("INVALID_TIMESTAMP", `${fieldName} must be an ISO-8601 UTC timestamp`, {
      field: fieldName,
      received: normalized,
    });
  }
  return normalized;
}

export function requireExistingFile(filePath, fieldName) {
  const normalized = requireNonEmptyString(filePath, fieldName);
  if (!fs.existsSync(normalized)) {
    throw invalid("SOURCE_FILE_MISSING", `${fieldName} does not exist`, {
      field: fieldName,
      source_path: normalized,
    });
  }
  return normalized;
}

export function toSafeSlug(value, fallback = "untitled") {
  if (typeof value !== "string" || value.trim() === "") {
    return fallback;
  }

  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return slug || fallback;
}

export function toCompactTimestamp(isoTimestamp) {
  const normalized = requireIsoTimestamp(isoTimestamp, "timestamp");
  return normalized.replace(/-/g, "").replace(/:/g, "").replace("T", "_").replace("Z", "");
}

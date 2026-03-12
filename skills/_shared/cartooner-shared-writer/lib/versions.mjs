import { readdir, readlink } from "node:fs/promises";
import path from "node:path";
import { createToolError } from "./result.mjs";
import { readJsonIfExists } from "./root.mjs";

function parseVersionNumber(name, versionPrefix) {
  const match = new RegExp(`^${versionPrefix}(\\d+)$`).exec(name);
  return match ? Number(match[1]) : null;
}

export async function listVersionDirs(parentDir, versionPrefix = "v") {
  let entries = [];
  try {
    entries = await readdir(parentDir, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }
    throw createToolError("WRITE_FAILED", "Unable to read version directory", {
      parent_dir: parentDir,
      reason: error.message,
    });
  }

  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => parseVersionNumber(name, versionPrefix) !== null)
    .sort(
      (left, right) =>
        parseVersionNumber(left, versionPrefix) - parseVersionNumber(right, versionPrefix),
    );
}

export function normalizeVersion(requestedVersion, versionPrefix = "v") {
  if (requestedVersion === undefined || requestedVersion === null || requestedVersion === "") {
    return null;
  }

  const normalized = String(requestedVersion).trim();
  const match = new RegExp(`^${versionPrefix}(\\d+)$`).exec(normalized);
  if (!match || Number(match[1]) <= 0) {
    throw createToolError("INVALID_VERSION", "version must match the expected version prefix", {
      version: normalized,
      version_prefix: versionPrefix,
    });
  }

  return `${versionPrefix}${Number(match[1])}`;
}

export async function getNextVersion(parentDir, versionPrefix = "v") {
  const existing = await listVersionDirs(parentDir, versionPrefix);
  if (existing.length === 0) {
    return `${versionPrefix}1`;
  }

  const last = existing[existing.length - 1];
  const lastNumber = parseVersionNumber(last, versionPrefix);
  return `${versionPrefix}${lastNumber + 1}`;
}

export async function resolveVersion({
  parentDir,
  requestedVersion,
  autoIncrement,
  versionPrefix = "v",
}) {
  const normalized = normalizeVersion(requestedVersion, versionPrefix);
  if (normalized) {
    return normalized;
  }
  if (!autoIncrement) {
    throw createToolError("INVALID_VERSION", "version is required for this write", {
      parent_dir: parentDir,
    });
  }
  return getNextVersion(parentDir, versionPrefix);
}

export async function resolveCreatedAtFromVersionHistory({
  versionParent,
  currentPath,
  metadataFilename,
  versionPrefix = "v",
}) {
  const candidates = [];

  if (currentPath) {
    try {
      const currentTarget = await readlink(currentPath);
      candidates.push(path.join(versionParent, currentTarget, metadataFilename));
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "EINVAL") {
        throw createToolError("WRITE_FAILED", "Unable to inspect current version symlink", {
          current_path: currentPath,
          reason: error.message,
        });
      }
    }
  }

  const versions = await listVersionDirs(versionParent, versionPrefix);
  if (versions.length > 0) {
    candidates.push(path.join(versionParent, versions[versions.length - 1], metadataFilename));
  }

  const seen = new Set();
  for (const candidate of candidates) {
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    const metadata = await readJsonIfExists(candidate);
    if (metadata?.created_at) {
      return metadata.created_at;
    }
  }

  return null;
}

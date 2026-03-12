#!/usr/bin/env node

import path from "node:path";
import {
  atomicCopyFile,
  atomicReplaceSymlink,
  atomicWriteJson,
} from "../../_shared/cartooner-shared-writer/lib/atomic.mjs";
import { buildArtisanMeta } from "../../_shared/cartooner-shared-writer/lib/meta.mjs";
import {
  createToolError,
  printOk,
  readJsonStdin,
  toErrorObject,
} from "../../_shared/cartooner-shared-writer/lib/result.mjs";
import {
  getPathConfig,
  loadSharedPaths,
  readJsonIfExists,
  resolveWithinRoot,
} from "../../_shared/cartooner-shared-writer/lib/root.mjs";
import {
  requireArray,
  requireEnum,
  requireExistingFile,
  requireIsoTimestamp,
  requireNonEmptyString,
  requireObject,
  requireSlug,
} from "../../_shared/cartooner-shared-writer/lib/validate.mjs";
import {
  resolveCreatedAtFromVersionHistory,
  resolveVersion,
} from "../../_shared/cartooner-shared-writer/lib/versions.mjs";

function resolveAssetRoot(config, root, assetType) {
  switch (assetType) {
    case "tts":
      return resolveWithinRoot(root, getPathConfig(config, "audio"));
    case "image":
      return resolveWithinRoot(root, getPathConfig(config, "visual_dev"));
    case "video":
      return resolveWithinRoot(root, getPathConfig(config, "production"));
    case "audio_mix": {
      const productionRoot = resolveWithinRoot(root, getPathConfig(config, "production"));
      return path.join(path.dirname(productionRoot), "final");
    }
    default:
      throw createToolError("INVALID_PAYLOAD", "Unsupported asset_type", { asset_type: assetType });
  }
}

function normalizeFiles(entries) {
  return requireArray(entries, "files").map((entry, index) => {
    const file = requireObject(entry, `files[${index}]`);
    const filename = requireNonEmptyString(file.filename, `files[${index}].filename`);
    if (filename.includes("/") || filename.includes("\\")) {
      throw createToolError("INVALID_PAYLOAD", "filename must not contain path separators", {
        filename,
      });
    }
    return {
      source_path: requireExistingFile(file.source_path, `files[${index}].source_path`),
      filename,
    };
  });
}

async function main() {
  const payload = requireObject(await readJsonStdin(), "payload");
  const assetType = requireEnum(payload.asset_type, "asset_type", [
    "tts",
    "video",
    "image",
    "audio_mix",
  ]);
  const assetId = requireSlug(payload.asset_id, "asset_id");
  const status = requireEnum(payload.status, "status", ["draft", "active", "archived"]);
  const timestamp = requireIsoTimestamp(payload.timestamp, "timestamp");
  const files = normalizeFiles(payload.files);
  const name =
    typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : assetId;
  const tags = payload.tags ? requireArray(payload.tags, "tags") : [];
  const notes = typeof payload.notes === "string" ? payload.notes : "";

  const { config, root } = await loadSharedPaths();
  const draftPrefix = config.draft_prefix || "_draft";
  const versionPrefix = config.version_prefix || "v";
  const currentLink = config.current_link || "_current";
  const metadataFilename = config.metadata?.filename || "_meta.json";
  const categoryRoot = resolveAssetRoot(config, root, assetType);
  const rel = (filePath) => path.relative(root, filePath);

  let assetDir;
  let version = null;
  let currentPath = null;
  if (status === "draft") {
    assetDir = path.join(categoryRoot, draftPrefix, assetId);
  } else {
    const versionParent = path.join(categoryRoot, assetId);
    version = await resolveVersion({
      parentDir: versionParent,
      requestedVersion: payload.version,
      autoIncrement: true,
      versionPrefix,
    });
    assetDir = path.join(versionParent, version);
    currentPath = path.join(versionParent, currentLink);
  }

  const writtenFiles = [];
  for (const file of files) {
    const targetPath = path.join(assetDir, file.filename);
    await atomicCopyFile(file.source_path, targetPath);
    writtenFiles.push(rel(targetPath));
  }

  const metaPath = path.join(assetDir, metadataFilename);
  const existingMeta = await readJsonIfExists(metaPath);
  const inheritedCreatedAt =
    existingMeta?.created_at ||
    (version
      ? await resolveCreatedAtFromVersionHistory({
          versionParent: path.join(categoryRoot, assetId),
          currentPath,
          metadataFilename,
          versionPrefix,
        })
      : null);
  const meta = buildArtisanMeta({
    id: assetId,
    assetType,
    name,
    status,
    version,
    timestamp,
    createdAt: inheritedCreatedAt || timestamp,
    files: files.map((file) => file.filename),
    tags,
    notes,
  });
  await atomicWriteJson(metaPath, meta);
  if (status === "active" && currentPath) {
    await atomicReplaceSymlink(version, currentPath);
  }

  writtenFiles.push(rel(metaPath));
  printOk({
    asset_kind: "artisan",
    id: assetId,
    status,
    version,
    root,
    paths: {
      primary: writtenFiles[0],
      meta: rel(metaPath),
      current: currentPath ? rel(currentPath) : null,
    },
    files: writtenFiles,
  });
}

main().catch((error) => {
  const payload = toErrorObject(
    error?.code ? error : createToolError("WRITE_FAILED", error?.message || "Unknown error"),
  );
  process.stderr.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exit(1);
});

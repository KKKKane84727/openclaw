#!/usr/bin/env node

import path from "node:path";
import {
  atomicCopyFile,
  atomicReplaceSymlink,
  atomicWriteJson,
} from "../../_shared/cartooner-shared-writer/lib/atomic.mjs";
import { buildCharacterMeta } from "../../_shared/cartooner-shared-writer/lib/meta.mjs";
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

async function main() {
  const payload = requireObject(await readJsonStdin(), "payload");
  const charId = requireSlug(payload.char_id, "char_id");
  const name = requireNonEmptyString(payload.name, "name");
  const status = requireEnum(payload.status, "status", ["draft", "active", "archived"]);
  const timestamp = requireIsoTimestamp(payload.timestamp, "timestamp");
  const designSource = requireExistingFile(payload.design_source, "design_source");
  const tags = payload.tags ? requireArray(payload.tags, "tags") : [];
  const notes = typeof payload.notes === "string" ? payload.notes : "";

  const { config, root } = await loadSharedPaths();
  const draftPrefix = config.draft_prefix || "_draft";
  const versionPrefix = config.version_prefix || "v";
  const currentLink = config.current_link || "_current";
  const metadataFilename = config.metadata?.filename || "_meta.json";
  const characterRoot = resolveWithinRoot(root, getPathConfig(config, "character"));
  const rel = (filePath) => path.relative(root, filePath);

  if (status === "draft") {
    const roleType = payload.role_type
      ? requireEnum(payload.role_type, "role_type", ["protagonist", "antagonist", "supporting"])
      : "supporting";
    const draftDir = path.join(characterRoot, draftPrefix, charId);
    const primaryPath = path.join(draftDir, "sketch.png");
    const metaPath = path.join(draftDir, metadataFilename);
    const existingMeta = await readJsonIfExists(metaPath);
    const meta = buildCharacterMeta({
      id: charId,
      name,
      roleType,
      status,
      version: null,
      timestamp,
      createdAt: existingMeta?.created_at || timestamp,
      files: ["sketch.png"],
      tags,
      notes,
    });

    await atomicCopyFile(designSource, primaryPath);
    await atomicWriteJson(metaPath, meta);

    printOk({
      asset_kind: "character",
      id: charId,
      status,
      version: null,
      root,
      paths: {
        primary: rel(primaryPath),
        meta: rel(metaPath),
        current: null,
      },
      files: [rel(primaryPath), rel(metaPath)],
    });
    return;
  }

  const roleType = requireEnum(payload.role_type, "role_type", [
    "protagonist",
    "antagonist",
    "supporting",
  ]);
  const characterDir = path.join(characterRoot, roleType, charId);
  const version = await resolveVersion({
    parentDir: characterDir,
    requestedVersion: payload.version,
    autoIncrement: true,
    versionPrefix,
  });
  const versionDir = path.join(characterDir, version);
  const designPath = path.join(versionDir, "design.png");
  const turnAroundSource = payload.turn_around_source
    ? requireExistingFile(payload.turn_around_source, "turn_around_source")
    : null;
  const turnAroundPath = turnAroundSource ? path.join(versionDir, "turn-around.png") : null;
  const metaPath = path.join(versionDir, metadataFilename);
  const currentPath = path.join(characterDir, currentLink);
  const existingMeta = await readJsonIfExists(metaPath);
  const inheritedCreatedAt =
    existingMeta?.created_at ||
    (await resolveCreatedAtFromVersionHistory({
      versionParent: characterDir,
      currentPath,
      metadataFilename,
      versionPrefix,
    }));
  const files = ["design.png"];
  if (turnAroundPath) {
    files.push("turn-around.png");
  }

  const meta = buildCharacterMeta({
    id: charId,
    name,
    roleType,
    status,
    version,
    timestamp,
    createdAt: inheritedCreatedAt || timestamp,
    files,
    tags,
    notes,
  });

  await atomicCopyFile(designSource, designPath);
  if (turnAroundSource && turnAroundPath) {
    await atomicCopyFile(turnAroundSource, turnAroundPath);
  }
  await atomicWriteJson(metaPath, meta);
  if (status === "active") {
    await atomicReplaceSymlink(version, currentPath);
  }

  const outputFiles = [rel(designPath)];
  if (turnAroundPath) {
    outputFiles.push(rel(turnAroundPath));
  }
  outputFiles.push(rel(metaPath));

  printOk({
    asset_kind: "character",
    id: charId,
    status,
    version,
    root,
    paths: {
      primary: rel(designPath),
      meta: rel(metaPath),
      current: status === "active" ? rel(currentPath) : null,
    },
    files: outputFiles,
  });
}

main().catch((error) => {
  const payload = toErrorObject(
    error?.code ? error : createToolError("WRITE_FAILED", error?.message || "Unknown error"),
  );
  process.stderr.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exit(1);
});

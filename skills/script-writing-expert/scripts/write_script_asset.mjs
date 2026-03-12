#!/usr/bin/env node

import path from "node:path";
import {
  atomicReplaceSymlink,
  atomicWriteJson,
  atomicWriteText,
} from "../../_shared/cartooner-shared-writer/lib/atomic.mjs";
import { buildScriptMeta } from "../../_shared/cartooner-shared-writer/lib/meta.mjs";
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
  requireEnum,
  requireIsoTimestamp,
  requireNonEmptyString,
  requireObject,
  requireSlug,
  toCompactTimestamp,
  toSafeSlug,
} from "../../_shared/cartooner-shared-writer/lib/validate.mjs";
import {
  resolveCreatedAtFromVersionHistory,
  resolveVersion,
} from "../../_shared/cartooner-shared-writer/lib/versions.mjs";

function draftMetaName(baseName, metadataFilename) {
  return `${baseName}.${metadataFilename}`;
}

async function main() {
  const payload = requireObject(await readJsonStdin(), "payload");
  const title = requireNonEmptyString(payload.title, "title");
  const status = requireEnum(payload.status, "status", ["draft", "active"]);
  const timestamp = requireIsoTimestamp(payload.timestamp, "timestamp");
  const content = requireNonEmptyString(payload.content, "content");

  const { config, root } = await loadSharedPaths();
  const draftPrefix = config.draft_prefix || "_draft";
  const versionPrefix = config.version_prefix || "v";
  const currentLink = config.current_link || "_current";
  const metadataFilename = config.metadata?.filename || "_meta.json";
  const scriptRoot = resolveWithinRoot(root, getPathConfig(config, "script"));
  const rel = (filePath) => path.relative(root, filePath);

  if (status === "draft") {
    const baseName = `${toCompactTimestamp(timestamp)}_${toSafeSlug(title)}`;
    const draftDir = path.join(scriptRoot, draftPrefix);
    const primaryPath = path.join(draftDir, `${baseName}.fountain`);
    const metaPath = path.join(draftDir, draftMetaName(baseName, metadataFilename));
    const existingMeta = await readJsonIfExists(metaPath);
    const draftId = payload.episode_id ? requireSlug(payload.episode_id, "episode_id") : baseName;
    const meta = buildScriptMeta({
      id: draftId,
      name: title,
      status,
      version: null,
      timestamp,
      createdAt: existingMeta?.created_at || timestamp,
      files: [`${baseName}.fountain`],
    });

    await atomicWriteText(primaryPath, content);
    await atomicWriteJson(metaPath, meta);

    printOk({
      asset_kind: "script",
      id: draftId,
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

  const episodeId = requireSlug(payload.episode_id, "episode_id");
  const version = await resolveVersion({
    parentDir: scriptRoot,
    requestedVersion: payload.version,
    autoIncrement: true,
    versionPrefix,
  });
  const versionDir = path.join(scriptRoot, version);
  const primaryPath = path.join(versionDir, `${episodeId}.fountain`);
  const metaPath = path.join(versionDir, metadataFilename);
  const currentPath = path.join(scriptRoot, currentLink);
  const existingMeta = await readJsonIfExists(metaPath);
  const inheritedCreatedAt =
    existingMeta?.created_at ||
    (await resolveCreatedAtFromVersionHistory({
      versionParent: scriptRoot,
      currentPath,
      metadataFilename,
      versionPrefix,
    }));
  const meta = buildScriptMeta({
    id: episodeId,
    name: title,
    status,
    version,
    timestamp,
    createdAt: inheritedCreatedAt || timestamp,
    files: [`${episodeId}.fountain`],
  });

  await atomicWriteText(primaryPath, content);
  await atomicWriteJson(metaPath, meta);
  await atomicReplaceSymlink(version, currentPath);

  printOk({
    asset_kind: "script",
    id: episodeId,
    status,
    version,
    root,
    paths: {
      primary: rel(primaryPath),
      meta: rel(metaPath),
      current: rel(currentPath),
    },
    files: [rel(primaryPath), rel(metaPath)],
  });
}

main().catch((error) => {
  const payload = toErrorObject(
    error?.code ? error : createToolError("WRITE_FAILED", error?.message || "Unknown error"),
  );
  process.stderr.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exit(1);
});

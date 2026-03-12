#!/usr/bin/env node

import { rm } from "node:fs/promises";
import path from "node:path";
import {
  atomicCopyFile,
  atomicWriteJson,
} from "../../_shared/cartooner-shared-writer/lib/atomic.mjs";
import { buildStoryboardManifest } from "../../_shared/cartooner-shared-writer/lib/meta.mjs";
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

function padFrame(frameNumber) {
  return String(frameNumber).padStart(2, "0");
}

function normalizeFrameEntry(frameEntry) {
  const frame = Number(frameEntry.frame);
  if (!Number.isInteger(frame) || frame < 1 || frame > 6) {
    throw createToolError("INVALID_PAYLOAD", "frame must be an integer between 1 and 6", {
      frame: frameEntry.frame,
    });
  }

  const status = requireEnum(frameEntry.status || "pending", "frames[].status", [
    "done",
    "pending",
  ]);
  const sourcePath =
    status === "done"
      ? requireExistingFile(frameEntry.source_path, `frames[${frame}].source_path`)
      : frameEntry.source_path || null;

  return {
    frame,
    source_path: sourcePath,
    shot_type: typeof frameEntry.shot_type === "string" ? frameEntry.shot_type : "",
    angle: typeof frameEntry.angle === "string" ? frameEntry.angle : "",
    movement: typeof frameEntry.movement === "string" ? frameEntry.movement : "",
    action: typeof frameEntry.action === "string" ? frameEntry.action : "",
    dialogue: typeof frameEntry.dialogue === "string" ? frameEntry.dialogue : "",
    prompt_injection:
      typeof frameEntry.prompt_injection === "string" ? frameEntry.prompt_injection : "",
    status,
  };
}

function buildCompleteFrames(entries) {
  const byFrame = new Map();
  for (const entry of entries.map(normalizeFrameEntry)) {
    if (byFrame.has(entry.frame)) {
      throw createToolError("INVALID_PAYLOAD", "frames must not contain duplicate frame numbers", {
        frame: entry.frame,
      });
    }
    byFrame.set(entry.frame, entry);
  }

  const frames = [];
  for (let frame = 1; frame <= 6; frame += 1) {
    frames.push(
      byFrame.get(frame) || {
        frame,
        source_path: null,
        shot_type: "",
        angle: "",
        movement: "",
        action: "",
        dialogue: "",
        prompt_injection: "",
        status: "pending",
      },
    );
  }

  return frames;
}

async function removeIfExists(filePath) {
  try {
    await rm(filePath, { force: true });
  } catch {
    // Best-effort cleanup only.
  }
}

async function main() {
  const payload = requireObject(await readJsonStdin(), "payload");
  const episodeId = requireSlug(payload.episode_id, "episode_id");
  const status = requireEnum(payload.status, "status", ["draft", "active"]);
  const timestamp = requireIsoTimestamp(payload.timestamp, "timestamp");
  const frames = buildCompleteFrames(requireArray(payload.frames, "frames"));

  const { config, root } = await loadSharedPaths();
  const storyboardStaticRoot = resolveWithinRoot(root, getPathConfig(config, "storyboard"));
  const draftPrefix = config.draft_prefix || "_draft";
  const storyboardRoot = path.dirname(storyboardStaticRoot);
  const targetDir =
    status === "draft"
      ? path.join(storyboardRoot, draftPrefix, episodeId)
      : path.join(storyboardStaticRoot, episodeId);
  const manifestPath = path.join(targetDir, "manifest.json");
  const existingManifest = await readJsonIfExists(manifestPath);
  const rel = (filePath) => path.relative(root, filePath);

  const writtenFiles = [];
  for (const frame of frames) {
    const fileName = `${padFrame(frame.frame)}.png`;
    const targetPath = path.join(targetDir, fileName);

    if (frame.status === "done" && frame.source_path) {
      await atomicCopyFile(frame.source_path, targetPath);
      writtenFiles.push(rel(targetPath));
    } else {
      await removeIfExists(targetPath);
    }
  }

  const manifest = buildStoryboardManifest({
    episodeId,
    frames: frames.map(({ source_path, ...frame }) => frame),
    timestamp,
    createdAt: existingManifest?.created_at || timestamp,
  });
  await atomicWriteJson(manifestPath, manifest);
  writtenFiles.push(rel(manifestPath));

  printOk({
    asset_kind: "storyboard",
    id: episodeId,
    status,
    version: null,
    root,
    paths: {
      primary: writtenFiles[0] || rel(manifestPath),
      meta: rel(manifestPath),
      current: null,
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

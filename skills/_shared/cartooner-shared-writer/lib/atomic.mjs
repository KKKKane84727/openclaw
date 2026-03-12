import crypto from "node:crypto";
import { copyFile, mkdir, open, rename, rm, symlink } from "node:fs/promises";
import path from "node:path";
import { createToolError } from "./result.mjs";

function tempPathFor(targetPath) {
  return path.join(
    path.dirname(targetPath),
    `.tmp-${crypto.randomUUID()}-${path.basename(targetPath)}`,
  );
}

async function cleanupTemp(tempPath) {
  try {
    await rm(tempPath, { force: true, recursive: true });
  } catch {
    // Best-effort cleanup only.
  }
}

export async function ensureDir(dirPath) {
  try {
    await mkdir(dirPath, { recursive: true });
  } catch (error) {
    throw createToolError("WRITE_FAILED", "Unable to create target directory", {
      directory: dirPath,
      reason: error.message,
    });
  }
}

export async function atomicWriteText(filePath, content) {
  const directory = path.dirname(filePath);
  const tempPath = tempPathFor(filePath);
  await ensureDir(directory);

  let handle;
  try {
    handle = await open(tempPath, "w");
    await handle.writeFile(content, "utf8");
    await handle.sync();
    await handle.close();
    handle = null;
    await rename(tempPath, filePath);
  } catch (error) {
    if (handle) {
      await handle.close();
    }
    await cleanupTemp(tempPath);
    throw createToolError("WRITE_FAILED", "Unable to atomically write text file", {
      file_path: filePath,
      reason: error.message,
    });
  }
}

export async function atomicWriteJson(filePath, data) {
  await atomicWriteText(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

export async function atomicCopyFile(sourcePath, targetPath) {
  const directory = path.dirname(targetPath);
  const tempPath = tempPathFor(targetPath);
  await ensureDir(directory);

  let handle;
  try {
    await copyFile(sourcePath, tempPath);
    handle = await open(tempPath, "r");
    await handle.sync();
    await handle.close();
    handle = null;
    await rename(tempPath, targetPath);
  } catch (error) {
    if (handle) {
      await handle.close();
    }
    await cleanupTemp(tempPath);
    throw createToolError("WRITE_FAILED", "Unable to atomically copy file", {
      source_path: sourcePath,
      target_path: targetPath,
      reason: error.message,
    });
  }
}

export async function atomicReplaceSymlink(targetName, linkPath) {
  const directory = path.dirname(linkPath);
  const tempPath = tempPathFor(linkPath);
  await ensureDir(directory);

  try {
    await symlink(targetName, tempPath);
    try {
      await rename(tempPath, linkPath);
    } catch (error) {
      if (error.code === "EEXIST" || error.code === "ENOTEMPTY") {
        await rm(linkPath, { force: true, recursive: true });
        await rename(tempPath, linkPath);
      } else {
        throw error;
      }
    }
  } catch (error) {
    await cleanupTemp(tempPath);
    throw createToolError("SYMLINK_FAILED", "Unable to atomically replace symlink", {
      target_name: targetName,
      link_path: linkPath,
      reason: error.message,
    });
  }
}

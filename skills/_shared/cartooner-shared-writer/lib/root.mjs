import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createToolError } from "./result.mjs";
import { requireNonEmptyString, requireObject } from "./validate.mjs";

const DEFAULT_SHARED_ROOT = "~/cartooner-shared";

export function expandHome(value) {
  if (typeof value !== "string") {
    return value;
  }
  if (value === "~") {
    return os.homedir();
  }
  return value.startsWith("~/") ? path.join(os.homedir(), value.slice(2)) : value;
}

export async function loadSharedPaths() {
  const configuredRoot = process.env.CARTOONER_SHARED_ROOT || DEFAULT_SHARED_ROOT;
  const configPath =
    process.env.CARTOONER_SHARED_PATHS_CONFIG ||
    path.join(expandHome(configuredRoot), "paths.json");

  let raw;
  try {
    raw = await readFile(configPath, "utf8");
  } catch (error) {
    throw createToolError("SHARED_ROOT_NOT_FOUND", "Unable to read shared workspace paths.json", {
      config_path: configPath,
      reason: error.message,
    });
  }

  let config;
  try {
    config = JSON.parse(raw);
  } catch (error) {
    throw createToolError("PATHS_CONFIG_INVALID", "paths.json must contain valid JSON", {
      config_path: configPath,
      reason: error.message,
    });
  }

  requireObject(config, "paths_config");
  requireObject(config.paths, "paths_config.paths");

  const root = expandHome(requireNonEmptyString(config.shared_root, "shared_root"));
  return { config, configPath, root };
}

export function getSharedRoot(pathsConfig) {
  return expandHome(requireNonEmptyString(pathsConfig.shared_root, "shared_root"));
}

export function getPathConfig(pathsConfig, key) {
  requireObject(pathsConfig.paths, "paths");
  return requireNonEmptyString(pathsConfig.paths[key], `paths.${key}`);
}

export function resolveWithinRoot(root, relativePath) {
  const rootPath = path.resolve(root);
  const resolved = path.resolve(rootPath, relativePath);
  if (resolved !== rootPath && !resolved.startsWith(`${rootPath}${path.sep}`)) {
    throw createToolError("PATHS_CONFIG_INVALID", "Resolved path escapes shared root", {
      root: rootPath,
      relative_path: relativePath,
      resolved,
    });
  }
  return resolved;
}

export async function readJsonIfExists(filePath) {
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }
    throw createToolError("WRITE_FAILED", "Unable to read existing JSON file", {
      file_path: filePath,
      reason: error.message,
    });
  }
}

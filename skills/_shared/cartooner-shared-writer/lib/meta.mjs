export function buildScriptMeta({
  id,
  name,
  status,
  version = null,
  timestamp,
  createdAt = timestamp,
  files = [],
}) {
  return {
    id,
    type: "script",
    name,
    status,
    version,
    created_at: createdAt,
    updated_at: timestamp,
    files,
  };
}

export function buildCharacterMeta({
  id,
  name,
  roleType,
  status,
  version = null,
  timestamp,
  createdAt = timestamp,
  files = [],
  tags = [],
  notes = "",
}) {
  return {
    id,
    name,
    type: roleType,
    status,
    version,
    created_at: createdAt,
    updated_at: timestamp,
    files,
    tags,
    notes,
  };
}

export function buildStoryboardManifest({ episodeId, frames, timestamp, createdAt = timestamp }) {
  return {
    episode_id: episodeId,
    total_frames: 6,
    frames,
    created_at: createdAt,
    updated_at: timestamp,
  };
}

export function buildArtisanMeta({
  id,
  assetType,
  name,
  status,
  version = null,
  timestamp,
  createdAt = timestamp,
  files = [],
  tags = [],
  notes = "",
}) {
  return {
    id,
    type: assetType,
    name,
    status,
    version,
    created_at: createdAt,
    updated_at: timestamp,
    files,
    tags,
    notes,
  };
}

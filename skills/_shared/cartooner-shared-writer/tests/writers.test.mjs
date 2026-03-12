import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, readlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const repoRoot = "/Users/k/coding/openclaw";
const scriptWriter = path.join(
  repoRoot,
  "skills/script-writing-expert/scripts/write_script_asset.mjs",
);
const characterWriter = path.join(
  repoRoot,
  "skills/art-director-expert/scripts/write_character_asset.mjs",
);
const storyboardWriter = path.join(
  repoRoot,
  "skills/storyboard-expert/scripts/write_storyboard_asset.mjs",
);
const artisanWriter = path.join(
  repoRoot,
  "skills/cartooner-artisan/scripts/write_artisan_asset.mjs",
);

async function setupSharedRoot() {
  const root = await mkdtemp(path.join(os.tmpdir(), "cartooner-shared-test-"));
  await mkdir(path.join(root, "narrative", "script"), { recursive: true });
  await mkdir(path.join(root, "characters"), { recursive: true });
  await mkdir(path.join(root, "storyboard", "static"), { recursive: true });
  await mkdir(path.join(root, "visual-dev", "concepts"), { recursive: true });
  await mkdir(path.join(root, "audio", "dialogue"), { recursive: true });
  await mkdir(path.join(root, "production", "animation"), { recursive: true });
  await writeFile(
    path.join(root, "paths.json"),
    `${JSON.stringify(
      {
        version: "1.0",
        shared_root: root,
        paths: {
          script: "narrative/script",
          character: "characters",
          storyboard: "storyboard/static",
          visual_dev: "visual-dev/concepts",
          audio: "audio/dialogue",
          production: "production/animation",
        },
        metadata: {
          filename: "_meta.json",
          required_fields: ["id", "type", "created_at", "files"],
        },
        draft_prefix: "_draft",
        version_prefix: "v",
        current_link: "_current",
      },
      null,
      2,
    )}\n`,
  );
  return root;
}

function runHelper(scriptPath, payload, root) {
  const result = spawnSync("node", [scriptPath], {
    env: {
      ...process.env,
      CARTOONER_SHARED_ROOT: root,
      CARTOONER_SHARED_PATHS_CONFIG: path.join(root, "paths.json"),
    },
    input: JSON.stringify(payload),
    encoding: "utf8",
  });

  const output = (result.stdout || result.stderr || "").trim();
  const parsed = output ? JSON.parse(output) : null;
  return { result, parsed };
}

test("write_script_asset writes draft and active script outputs", async () => {
  const root = await setupSharedRoot();

  const draft = runHelper(
    scriptWriter,
    {
      title: "Pilot Episode",
      status: "draft",
      timestamp: "2026-03-12T08:00:00Z",
      content: "INT. TEST - DAY\n\nA draft script.",
    },
    root,
  );
  assert.equal(draft.result.status, 0, draft.result.stderr);
  assert.equal(draft.parsed.ok, true);
  assert.equal(
    draft.parsed.paths.primary,
    "narrative/script/_draft/20260312_080000_pilot-episode.fountain",
  );

  const active = runHelper(
    scriptWriter,
    {
      episode_id: "ep01",
      title: "Pilot Episode",
      status: "active",
      timestamp: "2026-03-12T08:10:00Z",
      content: "INT. TEST - DAY\n\nA final script.",
    },
    root,
  );
  assert.equal(active.result.status, 0, active.result.stderr);
  assert.equal(active.parsed.version, "v1");
  assert.equal(await readlink(path.join(root, "narrative", "script", "_current")), "v1");
  const meta = JSON.parse(
    await readFile(path.join(root, "narrative", "script", "v1", "_meta.json"), "utf8"),
  );
  assert.equal(meta.id, "ep01");
  assert.deepEqual(meta.files, ["ep01.fountain"]);

  const secondVersion = runHelper(
    scriptWriter,
    {
      episode_id: "ep01",
      title: "Pilot Episode Revised",
      status: "active",
      timestamp: "2026-03-12T08:20:00Z",
      content: "INT. TEST - DAY\n\nA revised script.",
    },
    root,
  );
  assert.equal(secondVersion.result.status, 0, secondVersion.result.stderr);
  const v2Meta = JSON.parse(
    await readFile(path.join(root, "narrative", "script", "v2", "_meta.json"), "utf8"),
  );
  assert.equal(v2Meta.created_at, "2026-03-12T08:10:00Z");
  assert.equal(v2Meta.updated_at, "2026-03-12T08:20:00Z");
});

test("write_character_asset writes versioned character assets", async () => {
  const root = await setupSharedRoot();
  const designSource = path.join(root, "design-source.png");
  const turnSource = path.join(root, "turn-source.png");
  await writeFile(designSource, "design");
  await writeFile(turnSource, "turn");

  const result = runHelper(
    characterWriter,
    {
      char_id: "hero",
      name: "Hero",
      role_type: "protagonist",
      status: "active",
      timestamp: "2026-03-12T09:00:00Z",
      design_source: designSource,
      turn_around_source: turnSource,
    },
    root,
  );

  assert.equal(result.result.status, 0, result.result.stderr);
  assert.equal(result.parsed.version, "v1");
  assert.equal(
    await readlink(path.join(root, "characters", "protagonist", "hero", "_current")),
    "v1",
  );
  const meta = JSON.parse(
    await readFile(
      path.join(root, "characters", "protagonist", "hero", "v1", "_meta.json"),
      "utf8",
    ),
  );
  assert.deepEqual(meta.files, ["design.png", "turn-around.png"]);
});

test("write_storyboard_asset writes manifest and removes stale pending frames", async () => {
  const root = await setupSharedRoot();
  const frame1 = path.join(root, "frame1.png");
  const frame2 = path.join(root, "frame2.png");
  await writeFile(frame1, "frame-1");
  await writeFile(frame2, "frame-2");

  const result = runHelper(
    storyboardWriter,
    {
      episode_id: "ep01",
      status: "active",
      timestamp: "2026-03-12T10:00:00Z",
      frames: [
        {
          frame: 1,
          source_path: frame1,
          shot_type: "WS",
          angle: "Eye Level",
          movement: "Static",
          action: "Setup",
          dialogue: "",
          prompt_injection: "wide shot",
          status: "done",
        },
        {
          frame: 2,
          source_path: frame2,
          shot_type: "MS",
          angle: "Low",
          movement: "Pan",
          action: "Conflict",
          dialogue: "Hello",
          prompt_injection: "medium shot",
          status: "done",
        },
      ],
    },
    root,
  );

  assert.equal(result.result.status, 0, result.result.stderr);
  const manifest = JSON.parse(
    await readFile(path.join(root, "storyboard", "static", "ep01", "manifest.json"), "utf8"),
  );
  assert.equal(manifest.total_frames, 6);
  assert.equal(manifest.frames[0].status, "done");
  assert.equal(manifest.frames[5].status, "pending");
});

test("write_artisan_asset routes tts assets and updates _current", async () => {
  const root = await setupSharedRoot();
  const audioFile = path.join(root, "line.wav");
  await writeFile(audioFile, "wave");

  const result = runHelper(
    artisanWriter,
    {
      asset_type: "tts",
      asset_id: "ep01-line-001",
      name: "Line 1",
      status: "active",
      timestamp: "2026-03-12T11:00:00Z",
      files: [{ source_path: audioFile, filename: "dialogue.wav" }],
    },
    root,
  );

  assert.equal(result.result.status, 0, result.result.stderr);
  assert.equal(result.parsed.version, "v1");
  assert.equal(
    await readlink(path.join(root, "audio", "dialogue", "ep01-line-001", "_current")),
    "v1",
  );
  const meta = JSON.parse(
    await readFile(
      path.join(root, "audio", "dialogue", "ep01-line-001", "v1", "_meta.json"),
      "utf8",
    ),
  );
  assert.equal(meta.type, "tts");
  assert.deepEqual(meta.files, ["dialogue.wav"]);
});

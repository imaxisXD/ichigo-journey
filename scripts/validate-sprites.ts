#!/usr/bin/env tsx
/**
 * Sprite validation script for Ichigo Journey.
 *
 * Usage:
 *   npx tsx scripts/validate-sprites.ts public/assets/sprites/characters/ichigo
 *
 * Validates:
 *  - sprite-config.json schema (sheets + animations)
 *  - Referenced PNG files exist
 *  - PNG dimensions match sheet config (columns * frameWidth, rows * frameHeight)
 *  - Animation frame indices are within sheet bounds
 *  - Directional animations have valid direction keys (4-dir or 8-dir)
 */

import { readFileSync, existsSync } from "fs";
import path from "path";
import imageSize from "image-size";

// ── Colours ───────────────────────────────────────────────────────────────────

const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

function pass(msg: string) {
  console.log(`  ${GREEN}\u2713${RESET} ${msg}`);
}
function fail(msg: string) {
  console.log(`  ${RED}\u2717${RESET} ${msg}`);
}
function warn(msg: string) {
  console.log(`  ${YELLOW}\u26A0${RESET} ${msg}`);
}
function heading(msg: string) {
  console.log(`\n${BOLD}${msg}${RESET}`);
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface SheetConfig {
  path: string;
  columns: number;
  rows: number;
  frameWidth: number;
  frameHeight: number;
}

interface AnimationEntry {
  sheet: string;
  startFrame: number;
  frameCount: number;
  frameDuration: number;
  loop: boolean;
  scale?: number;
}

interface SpriteConfig {
  sheets: Record<string, SheetConfig>;
  animations: Record<string, AnimationEntry | Record<string, AnimationEntry>>;
}

const FOUR_DIRS = ["up", "down", "left", "right"];
const EIGHT_DIRS = [
  "up",
  "down",
  "left",
  "right",
  "up-left",
  "up-right",
  "down-left",
  "down-right",
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function isAnimationEntry(val: unknown): val is AnimationEntry {
  if (typeof val !== "object" || val === null) return false;
  const v = val as Record<string, unknown>;
  return (
    typeof v.sheet === "string" &&
    typeof v.startFrame === "number" &&
    typeof v.frameCount === "number"
  );
}

function isDirectional(
  val: unknown
): val is Record<string, AnimationEntry> {
  if (typeof val !== "object" || val === null) return false;
  const keys = Object.keys(val as Record<string, unknown>);
  if (keys.length === 0) return false;
  return (
    EIGHT_DIRS.includes(keys[0]) || FOUR_DIRS.includes(keys[0])
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  const charDir = process.argv[2];

  if (!charDir) {
    console.error(
      `${RED}Usage: npx tsx scripts/validate-sprites.ts <character-directory>${RESET}`
    );
    process.exit(1);
  }

  const resolvedDir = path.resolve(charDir);
  let errors = 0;
  let warnings = 0;

  heading(`Validating sprites in ${DIM}${resolvedDir}${RESET}`);

  // ── 1. Check directory exists ─────────────────────────────────────────────

  if (!existsSync(resolvedDir)) {
    fail(`Directory does not exist: ${resolvedDir}`);
    process.exit(1);
  }
  pass("Character directory exists");

  // ── 2. Load sprite-config.json ────────────────────────────────────────────

  const configPath = path.join(resolvedDir, "sprite-config.json");

  if (!existsSync(configPath)) {
    fail("sprite-config.json not found");
    process.exit(1);
  }
  pass("sprite-config.json found");

  let config: SpriteConfig;
  try {
    const raw = readFileSync(configPath, "utf-8");
    config = JSON.parse(raw);
  } catch (err) {
    fail(
      `Failed to parse sprite-config.json: ${err instanceof Error ? err.message : err}`
    );
    process.exit(1);
  }
  pass("sprite-config.json is valid JSON");

  // ── 3. Validate top-level schema ──────────────────────────────────────────

  heading("Schema validation");

  if (!config.sheets || typeof config.sheets !== "object") {
    fail('"sheets" key missing or not an object');
    errors++;
  } else {
    pass('"sheets" key present');
  }

  if (!config.animations || typeof config.animations !== "object") {
    fail('"animations" key missing or not an object');
    errors++;
  } else {
    pass('"animations" key present');
  }

  if (errors > 0) {
    heading(`${RED}Validation failed with ${errors} error(s)${RESET}`);
    process.exit(1);
  }

  // ── 4. Validate each sheet ────────────────────────────────────────────────

  heading("Sheet validation");

  const sheetNames = Object.keys(config.sheets);

  if (sheetNames.length === 0) {
    warn("No sheets defined");
    warnings++;
  }

  for (const name of sheetNames) {
    const sheet = config.sheets[name];

    // Required fields
    const requiredFields: (keyof SheetConfig)[] = [
      "path",
      "columns",
      "rows",
      "frameWidth",
      "frameHeight",
    ];

    for (const field of requiredFields) {
      if (sheet[field] === undefined) {
        fail(`Sheet "${name}": missing required field "${field}"`);
        errors++;
      }
    }

    if (typeof sheet.columns !== "number" || sheet.columns < 1) {
      fail(`Sheet "${name}": columns must be a positive number`);
      errors++;
    }
    if (typeof sheet.rows !== "number" || sheet.rows < 1) {
      fail(`Sheet "${name}": rows must be a positive number`);
      errors++;
    }

    // Check PNG exists
    const pngPath = path.resolve(resolvedDir, sheet.path);
    if (!existsSync(pngPath)) {
      fail(`Sheet "${name}": PNG not found at ${pngPath}`);
      errors++;
      continue;
    }
    pass(`Sheet "${name}": PNG exists`);

    // Check dimensions
    try {
      const dims = imageSize(pngPath);
      const expectedW = sheet.columns * sheet.frameWidth;
      const expectedH = sheet.rows * sheet.frameHeight;

      if (dims.width !== expectedW) {
        fail(
          `Sheet "${name}": width ${dims.width}px != expected ${expectedW}px (${sheet.columns} cols x ${sheet.frameWidth}px)`
        );
        errors++;
      } else {
        pass(
          `Sheet "${name}": width ${dims.width}px matches (${sheet.columns} x ${sheet.frameWidth})`
        );
      }

      if (dims.height !== expectedH) {
        fail(
          `Sheet "${name}": height ${dims.height}px != expected ${expectedH}px (${sheet.rows} rows x ${sheet.frameHeight}px)`
        );
        errors++;
      } else {
        pass(
          `Sheet "${name}": height ${dims.height}px matches (${sheet.rows} x ${sheet.frameHeight})`
        );
      }
    } catch (err) {
      fail(
        `Sheet "${name}": could not read image dimensions — ${err instanceof Error ? err.message : err}`
      );
      errors++;
    }
  }

  // ── 5. Validate animations ────────────────────────────────────────────────

  heading("Animation validation");

  const animKeys = Object.keys(config.animations);

  if (animKeys.length === 0) {
    warn("No animations defined");
    warnings++;
  }

  for (const animName of animKeys) {
    const animValue = config.animations[animName];

    if (isDirectional(animValue)) {
      // Directional animation
      const dirs = Object.keys(animValue);

      // Check if 4-dir or 8-dir
      const isFourDir =
        dirs.length <= 4 && dirs.every((d) => FOUR_DIRS.includes(d));
      const isEightDir =
        dirs.length > 4 || dirs.some((d) => !FOUR_DIRS.includes(d));

      if (isEightDir) {
        const missing = EIGHT_DIRS.filter((d) => !dirs.includes(d));
        if (missing.length > 0) {
          warn(
            `Animation "${animName}": 8-dir but missing directions: ${missing.join(", ")}`
          );
          warnings++;
        } else {
          pass(`Animation "${animName}": all 8 directions present`);
        }
      } else if (isFourDir) {
        const missing = FOUR_DIRS.filter((d) => !dirs.includes(d));
        if (missing.length > 0) {
          warn(
            `Animation "${animName}": 4-dir but missing directions: ${missing.join(", ")}`
          );
          warnings++;
        } else {
          pass(`Animation "${animName}": all 4 directions present`);
        }
      }

      // Validate each direction entry
      for (const dir of dirs) {
        const entry = animValue[dir];
        validateAnimEntry(animName, dir, entry);
      }
    } else if (isAnimationEntry(animValue)) {
      // Non-directional animation
      validateAnimEntry(animName, null, animValue);
    } else {
      fail(
        `Animation "${animName}": unrecognized format (neither directional nor flat entry)`
      );
      errors++;
    }
  }

  function validateAnimEntry(
    animName: string,
    direction: string | null,
    entry: AnimationEntry
  ) {
    const label = direction
      ? `"${animName}.${direction}"`
      : `"${animName}"`;

    // Check sheet reference
    if (!entry.sheet) {
      fail(`${label}: missing "sheet" reference`);
      errors++;
      return;
    }

    const sheet = config.sheets[entry.sheet];
    if (!sheet) {
      fail(`${label}: references unknown sheet "${entry.sheet}"`);
      errors++;
      return;
    }

    // Check frame bounds
    const totalFrames = sheet.columns * sheet.rows;
    const lastFrame = entry.startFrame + entry.frameCount - 1;

    if (entry.startFrame < 0) {
      fail(`${label}: startFrame (${entry.startFrame}) is negative`);
      errors++;
    }

    if (entry.frameCount < 1) {
      fail(`${label}: frameCount (${entry.frameCount}) must be >= 1`);
      errors++;
    }

    if (lastFrame >= totalFrames) {
      fail(
        `${label}: frame range [${entry.startFrame}..${lastFrame}] exceeds sheet capacity (${totalFrames} frames in ${sheet.columns}x${sheet.rows} grid)`
      );
      errors++;
    } else {
      pass(
        `${label}: frames [${entry.startFrame}..${lastFrame}] within bounds (${totalFrames} total)`
      );
    }

    // Check frameDuration
    if (
      typeof entry.frameDuration !== "number" ||
      entry.frameDuration <= 0
    ) {
      fail(`${label}: frameDuration must be a positive number`);
      errors++;
    }
  }

  // ── Summary ───────────────────────────────────────────────────────────────

  heading("Summary");

  const sheetCount = sheetNames.length;
  const animCount = animKeys.length;

  console.log(
    `  Sheets: ${sheetCount}  |  Animations: ${animCount}  |  Errors: ${errors}  |  Warnings: ${warnings}`
  );

  if (errors > 0) {
    console.log(
      `\n${RED}${BOLD}FAIL${RESET} — ${errors} error(s) found\n`
    );
    process.exit(1);
  } else if (warnings > 0) {
    console.log(
      `\n${YELLOW}${BOLD}PASS with warnings${RESET} — ${warnings} warning(s)\n`
    );
  } else {
    console.log(`\n${GREEN}${BOLD}PASS${RESET} — all checks passed\n`);
  }
}

main();

#!/usr/bin/env node
import { execFileSync } from "child_process";
import { mkdtempSync, readdirSync, renameSync, rmSync } from "fs";
import { join } from "path";

const template = "https://github.com/ndxbn/akashic-template-typescript.git";
const entries = readdirSync(".");

if (entries.length === 0) {
  execFileSync("git", ["clone", template, "."]);
} else if (entries.length === 1 && entries[0] === ".git") {
  // Clone on the same filesystem, leaving the project's Git metadata intact.
  const staging = mkdtempSync(".create-akashic-");
  try {
    execFileSync("git", ["clone", template, staging]);
    for (const entry of readdirSync(staging)) {
      if (entry !== ".git") {
        renameSync(join(staging, entry), entry);
      }
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
} else {
  console.error("Please use an empty directory or one containing only .git.");
  process.exitCode = 1;
}

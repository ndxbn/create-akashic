const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

let root, template, project;

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function init() {
  // Redirect the template to a local repository. No network is needed.
  const env = {
    ...process.env,
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: `url.${template}/.insteadOf`,
    GIT_CONFIG_VALUE_0: "https://github.com/ndxbn/",
    GIT_ALLOW_PROTOCOL: "file",
  };
  execFileSync(process.execPath, [path.resolve(__dirname, "../lib/cli.js")], {
    cwd: project,
    env,
    stdio: "pipe",
  });
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "create-akashic-"));
  template = path.join(root, "template");
  project = path.join(root, "my project");
  fs.mkdirSync(project);
  const source = path.join(template, "akashic-template-typescript.git");
  fs.mkdirSync(source, { recursive: true });
  git(source, "init", "-q");
  fs.writeFileSync(path.join(source, ".gitignore"), "dist/");
  fs.mkdirSync(path.join(source, "src"));
  fs.writeFileSync(path.join(source, "src/main.ts"), "export {};");
  git(source, "add", ".");
  git(
    source,
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.org",
    "commit",
    "-qm",
    "Template",
  );
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

test("keeps the original repository and copies only the template files", () => {
  git(project, "init", "-q");
  git(
    project,
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.org",
    "commit",
    "--allow-empty",
    "-qm",
    "Initial",
  );
  git(project, "remote", "add", "origin", "project.git");
  const head = git(project, "rev-parse", "HEAD");
  init();
  expect(git(project, "rev-parse", "HEAD")).toBe(head);
  expect(git(project, "remote", "get-url", "origin")).toBe("project.git");
  expect(git(project, "ls-files")).toBe("");
  expect(fs.readdirSync(project).sort()).toEqual([".git", ".gitignore", "src"]);
  expect(fs.readFileSync(path.join(project, "src/main.ts"), "utf8")).toBe(
    "export {};",
  );
});

test("clones into an empty directory as before", () => {
  init();
  expect(git(project, "ls-files")).toBe(".gitignore\nsrc/main.ts");
});

test("does not overwrite an existing project file", () => {
  git(project, "init", "-q");
  const file = path.join(project, ".gitignore");
  fs.writeFileSync(file, "keep me");
  expect(init).toThrow();
  expect(fs.readFileSync(file, "utf8")).toBe("keep me");
  expect(fs.readdirSync(project).sort()).toEqual([".git", ".gitignore"]);
});

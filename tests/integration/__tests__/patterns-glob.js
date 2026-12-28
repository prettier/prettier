import path from "node:path";
import { fileURLToPath } from "node:url";

/*
fixtures-1/
├─ !file.js
├─ a.js
└─ b.js
*/

describe("fixtures-1: Should match all files", () => {
  runCli("cli/patterns-glob/fixtures-1", ["*.js", "!file.js", "-l"]).test({
    status: 1,
  });
});

describe("fixtures-1: Should match files except `a.js`", () => {
  runCli("cli/patterns-glob/fixtures-1", ["*.js", "!a.js", "-l"]).test({
    status: 1,
  });
});

/*
fixtures-2/
├─ a.js
├─ !b.js
└─ !dir.js/
  ├─ 1.css
  └─ 2.css
*/

describe("fixtures-2: Should match all js files and all supported files in the '!dir.js' directory", () => {
  runCli("cli/patterns-glob/fixtures-2", ["*.js", "!dir.js", "-l"]).test({
    status: 1,
  });
});

describe("fixtures-2: Should match `a.js` and `!b.js`", () => {
  runCli("cli/patterns-glob/fixtures-2", ["*.js", "!b.js", "-l"]).test({
    status: 1,
  });
});

describe("fixtures-2: Should only match `!b.js`", () => {
  runCli("cli/patterns-glob/fixtures-2", ["*.js", "!a.js", "-l"]).test({
    status: 1,
  });
});

/*
fixtures-3/
├─ outside.js
└─ dir
  ├─ inside.js
  ├─ node_modules/
  │ └─in-node_modules.js
  └─ .svn/
    └─in-svn.js
*/

describe("fixtures-3: Should match `outside.js`, `dir/inside.js` and `dir/node_modules/in-node_modules.js`", () => {
  runCli("cli/patterns-glob/fixtures-3", [
    "**/*.js",
    "-l",
    "--with-node-modules",
  ]).test({
    status: 1,
  });
});

describe("fixtures-3: Should only match `outside.js` and `dir/inside.js`", () => {
  runCli("cli/patterns-glob/fixtures-3", ["**/*.js", "-l"]).test({
    status: 1,
  });
});

describe("fixtures-3: Should exclude `.svn`", () => {
  describe("(existing)", () => {
    runCli("cli/patterns-glob/fixtures-3", [
      "*.js",
      "dir/.svn/in-svn.js",
      "-l",
    ]).test({
      status: 1,
    });
  });

  describe("(nonexisting)", () => {
    runCli("cli/patterns-glob/fixtures-3", [
      "*.js",
      ".svn/in-svn.js",
      "-l",
    ]).test({
      status: 1,
    });
  });
});

/*
fixtures-4/
├─ level-0.js
└─ 0
  ├─ level-1.js
  └─ 1/
    ├─ level-2.js
    └─ 2/
      └─ level-3.js
*/

describe("fixtures-4: Should match `level-1.js`", () => {
  runCli("cli/patterns-glob/fixtures-4", ["./0/./level-1.js", "-l"]).test({
    status: 1,
  });
});

describe("fixtures-4: Should match `level-1.js` #2", () => {
  runCli("cli/patterns-glob/fixtures-4", [
    "./0/1/2/../../level-1.js",
    "-l",
  ]).test({
    status: 1,
  });
});

describe("fixtures-4: Should match `level-1.js` #3", () => {
  runCli("cli/patterns-glob/fixtures-4", [
    "./0/non-exists-dir/2/../../level-1.js",
    "-l",
  ]).test({
    status: 1,
  });
});

describe("fixtures-4: Absolute glob patterns", () => {
  const cwd = "cli/patterns-glob/fixtures-4";
  const directory = fileURLToPath(new URL(`../${cwd}`, import.meta.url));
  const glob = `${directory}/0/../**/*.js`;

  describe("Exclude an absolute file containing `..`", () => {
    runCli(cwd, [glob, `!${directory}/0/../level-0.js`, "-l"]).test({
      status: 1,
      stdout: "0/1/2/level-3.js\n0/1/level-2.js\n0/level-1.js",
      stderr: "",
      write: [],
    });
  });

  for (const pattern of [
    "0/1",
    "0/../0/1",
    "0/1/**",
    "0/../0/1/**",
    "0/1/**/*.js",
    "0/../0/1/**/*.js",
  ]) {
    describe(`Exclude directory contents with ${pattern}`, () => {
      runCli(cwd, [glob, `!${directory}/${pattern}`, "-l"]).test({
        status: 1,
        stdout: "0/level-1.js\nlevel-0.js",
        stderr: "",
        write: [],
      });
    });
  }

  describe("Preserve a trailing slash in the exclusion pattern", () => {
    runCli(cwd, [glob, `!${directory}/0/../0/1/`, "-l"]).test({
      status: 1,
      stdout: "0/1/2/level-3.js\n0/1/level-2.js\n0/level-1.js\nlevel-0.js",
      stderr: "",
      write: [],
    });
  });

  describe("Exclude an absolute file containing `.`", () => {
    runCli(cwd, [
      `${directory}/./**/*.js`,
      `!${directory}/0/./level-1.js`,
      "-l",
    ]).test({
      status: 1,
      stdout: "0/1/2/level-3.js\n0/1/level-2.js\nlevel-0.js",
      stderr: "",
      write: [],
    });
  });

  describe("Exclude an explicitly specified absolute file containing `..`", () => {
    const file = `${directory}/0/../level-0.js`;
    runCli(cwd, [file, `!${file}`, "-l"]).test({
      status: 2,
      stdout: "",
      stderr: `[error] Explicitly specified file was ignored due to negative glob patterns: "${file}".`,
      write: [],
    });
  });

  describe("Exclude files with braces after `..`", () => {
    runCli(cwd, [
      glob,
      `!${directory}/0/../{0/level-1.js,level-0.js}`,
      "-l",
    ]).test({
      status: 1,
      stdout: "0/1/2/level-3.js\n0/1/level-2.js",
      stderr: "",
      write: [],
    });
  });

  for (const pattern of [
    "0/../0/*/../level-1.js",
    "0/../{0/1,0}/../../level-0.js",
    "{0/1,0}/../../level-0.js",
  ]) {
    describe(`Preserve dynamic segments in ${pattern}`, () => {
      runCli(cwd, [glob, `!${directory}/${pattern}`, "-l"]).test({
        status: 1,
        stdout: "0/1/2/level-3.js\n0/1/level-2.js\n0/level-1.js\nlevel-0.js",
        stderr: "",
        write: [],
      });
    });
  }

  if (path.sep === "\\") {
    const driveRoot = path.parse(directory).root.replaceAll("\\", "/");
    for (const pattern of [
      `${driveRoot}./level-[0].js`,
      `${driveRoot}sub/../level-[0].js`,
    ]) {
      describe(`Do not resolve drive-root glob ${pattern} against cwd`, () => {
        runCli(cwd, [pattern, "-l"]).test({
          status: 2,
          stdout: "",
          stderr: `[error] No files matching the pattern were found: "${pattern}".`,
          write: [],
        });
      });
    }
  }
});

describe("fixtures-3: Absolute glob with a relative exclusion", () => {
  const cwd = "cli/patterns-glob/fixtures-3";
  const directory = fileURLToPath(new URL(`../${cwd}`, import.meta.url));
  runCli(cwd, [`${directory}/dir/../**/*.js`, "!**/outside.js", "-l"]).test({
    status: 1,
    stdout: "dir/inside.js",
    stderr: "",
    write: [],
  });
});

describe("fixtures-4: Relative glob patterns containing `..`", () => {
  runCli("cli/patterns-glob/fixtures-4", [
    "../fixtures-4/**/*.js",
    "!../fixtures-4/0/level-1.js",
    "-l",
  ]).test({
    status: 1,
    stdout: "0/1/2/level-3.js\n0/1/level-2.js\nlevel-0.js",
    stderr: "",
    write: [],
  });
});

describe("should not ignore file paths contains object prototype keys", () => {
  runCli("cli/patterns-glob/fixtures-5", [
    "./constructor/should-be-formatted.js",
    "-l",
  ]).test({ status: 1 });
});

import path from "node:path";

describe("checks stdin with --check", () => {
  runCli("cli/with-shebang", ["--check", "--parser", "babel"], {
    input: "0",
  }).test({
    status: 1,
  });
});

describe("checks stdin with -c (alias for --check)", () => {
  runCli("cli/with-shebang", ["-c", "--parser", "babel"], {
    input: "0",
  }).test({
    status: 1,
  });
});

describe("checks stdin with --check and --stdin-filepath on unformatted input", () => {
  runCli("cli/write", ["--check", "--stdin-filepath", "index.js"], {
    input: "0",
  }).test({
    stdout: "Checking formatting...",
    stderr:
      "[warn] index.js\n[warn] Code style issues found in the above file. Run Prettier with --write to fix.",
    status: 1,
    write: [],
  });
});

describe("checks stdin with -c and --stdin-filepath on unformatted input", () => {
  runCli("cli/write", ["-c", "--stdin-filepath", "index.js"], {
    input: "0",
  }).test({
    stdout: "Checking formatting...",
    stderr:
      "[warn] index.js\n[warn] Code style issues found in the above file. Run Prettier with --write to fix.",
    status: 1,
    write: [],
  });
});

describe("checks stdin with --check and --stdin-filepath on formatted input", () => {
  runCli("cli/write", ["--check", "--stdin-filepath", "index.js"], {
    input: "0;\n",
  }).test({
    stdout:
      "Checking formatting...\nAll matched files use Prettier code style!",
    stderr: "",
    status: 0,
    write: [],
  });
});

describe("checks stdin with --check on formatted input without --stdin-filepath", () => {
  runCli("cli/with-shebang", ["--check", "--parser", "babel"], {
    input: "0;\n",
  }).test({
    stdout:
      "Checking formatting...\nAll matched files use Prettier code style!",
    stderr: "",
    status: 0,
    write: [],
  });
});

describe("checks stdin with --check and relative --stdin-filepath", () => {
  runCli("cli/write", ["--check", "--stdin-filepath", "./dir/index.js"], {
    input: "0",
  }).test({
    stdout: "Checking formatting...",
    stderr:
      "[warn] dir/index.js\n[warn] Code style issues found in the above file. Run Prettier with --write to fix.",
    status: 1,
    write: [],
  });

  runCli(
    "cli/write",
    ["--check", "--stdin-filepath", path.join("dir", "index.js")],
    {
      input: "0",
    },
  ).test({
    stdout: "Checking formatting...",
    stderr:
      "[warn] dir/index.js\n[warn] Code style issues found in the above file. Run Prettier with --write to fix.",
    status: 1,
    write: [],
  });
});

describe("checks stdin with --check and --stdin-filepath on syntax error", () => {
  runCli("cli/write", ["--check", "--stdin-filepath", "invalid.js"], {
    input: "const =;",
  }).test({
    stdout:
      "Checking formatting...\nError occurred when checking code style in the above file.",
    status: 2,
    write: [],
  });
});

describe("checks stdin with --check and --stdin-filepath on ignored file", () => {
  runCli(
    "cli/stdin-ignore",
    ["--check", "--stdin-filepath", "ignore/example.js"],
    {
      input: "hello_world( );",
    },
  ).test({
    stdout:
      "Checking formatting...\nAll matched files use Prettier code style!",
    stderr: "",
    status: 0,
    write: [],
  });
});

describe("checks stdin with --check, --ignore-unknown, and --stdin-filepath", () => {
  runCli(
    "cli/infer-parser/",
    ["--check", "--ignore-unknown", "--stdin-filepath", "foo"],
    {
      input: "foo",
    },
  ).test({
    stdout:
      "Checking formatting...\nAll matched files use Prettier code style!",
    stderr: "",
    status: 0,
    write: [],
  });
});

describe("checks stdin with --check, --stdin-filepath, and --log-level warn", () => {
  runCli(
    "cli/write",
    ["--check", "--stdin-filepath", "index.js", "--log-level", "warn"],
    {
      input: "0",
    },
  ).test({
    stdout: "",
    stderr:
      "[warn] index.js\n[warn] Code style issues found in the above file. Run Prettier with --write to fix.",
    status: 1,
    write: [],
  });
});

describe("checks stdin with --check, --stdin-filepath, and --log-level silent", () => {
  runCli(
    "cli/write",
    ["--check", "--stdin-filepath", "index.js", "--log-level", "silent"],
    {
      input: "0",
    },
  ).test({
    stdout: "",
    stderr: "",
    status: 1,
    write: [],
  });
});

describe("checks stdin with --check, --write, and --stdin-filepath", () => {
  runCli("cli/write", ["--check", "--write", "--stdin-filepath", "index.js"], {
    input: "0",
  }).test({
    stdout: "Checking formatting...",
    stderr:
      "[warn] index.js\n[warn] Code style issues found in the above file. Run Prettier with --write to fix.",
    status: 1,
    write: [],
  });
});

describe("checks stdin with --check, --stdin-filepath, and --debug-repeat", () => {
  runCli(
    "cli/performance-flags",
    ["--check", "--stdin-filepath", "fixture.js", "--debug-repeat", "2"],
    {
      input: "foo(    bar    )",
    },
  ).test({
    stdout: "'--debug-repeat' option found, skipped print code to screen.",
    stderr(message) {
      expect(
        message.includes(
          "'--debug-repeat' found, running formatWithCursor 2 times",
        ),
      ).toBe(true);
    },
    status: 0,
    write: [],
  });
});

describe("--checks works in CI just as in a non-TTY mode", () => {
  const result0 = runCli(
    "cli/write",
    ["--check", "formatted.js", "unformatted.js"],
    {
      stdoutIsTTY: true,
      ci: true,
    },
  ).test({
    status: 1,
  });

  const result1 = runCli(
    "cli/write",
    ["--check", "formatted.js", "unformatted.js"],
    {
      stdoutIsTTY: false,
    },
  ).test({
    status: 1,
  });

  test("Should have same stdout", async () => {
    expect(await result0.stdout).toBe(await result1.stdout);
  });
});

describe("--checks should print the number of files that need formatting", () => {
  runCli("cli/write", ["--check", "unformatted.js", "unformatted2.js"], {
    input: "0",
  }).test({
    status: 1,
  });
});

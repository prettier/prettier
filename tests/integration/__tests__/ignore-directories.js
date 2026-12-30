import fs from "node:fs/promises";
import path from "node:path";
import { temporaryDirectoryTask } from "tempy";

// On Windows and as root, chmod cannot reliably deny directory access.
if (process.platform !== "win32" && process.getuid() !== 0) {
  test("does not read ignored directories when expanding file patterns", async () => {
    await temporaryDirectoryTask(async (cwd) => {
      const directory = path.join(cwd, "data");
      await fs.writeFile(path.join(cwd, ".prettierignore"), "data/\n");
      await fs.writeFile(path.join(cwd, "index.js"), "a( )");
      await fs.mkdir(directory, { mode: 0 });

      try {
        for (const pattern of [".", "**/*.js"]) {
          const { status, stderr, stdout } = await runCli(cwd, [
            pattern,
            "--list-different",
          ]);
          expect(stderr).toBe("");
          expect(status).toBe(1);
          expect(stdout).toBe("index.js");
        }

        const ignored = await runCli(cwd, ["data/**/*.js", "--check"]);
        expect(ignored.stderr).toBe("");
        expect(ignored.status).toBe(0);

        await fs.writeFile(
          path.join(cwd, ".prettierignore"),
          "data/*\n!data/keep.js\n",
        );
        const partial = await runCli(cwd, ["data/**/*.js", "--check"]);
        expect(partial.stderr).toContain("EACCES");

        const result = await runCli(cwd, [
          ".",
          "--check",
          "--ignore-path",
          ".gitignore",
        ]);
        expect(result.status).toBe(2);
        expect(result.stderr).toContain("EACCES");
      } finally {
        await fs.chmod(directory, 0o700);
      }
    });
  });
}

test("keeps files re-included by a negated pattern", async () => {
  await temporaryDirectoryTask(async (cwd) => {
    await fs.mkdir(path.join(cwd, "dist"));
    await fs.writeFile(
      path.join(cwd, ".prettierignore"),
      "dist/*\n!dist/keep.js\n",
    );
    await fs.writeFile(path.join(cwd, "dist/keep.js"), "a( )");
    await fs.writeFile(path.join(cwd, "dist/skip.js"), "b( )");
    const { status, stdout, stderr } = await runCli(cwd, [
      ".",
      "--list-different",
    ]);
    expect(stderr).toBe("");
    expect(status).toBe(1);
    expect(stdout).toBe("dist/keep.js");
  });
});

test("skips an ignored directory even when it contains only node_modules", async () => {
  await temporaryDirectoryTask(async (cwd) => {
    await fs.mkdir(path.join(cwd, "build/node_modules"), { recursive: true });
    await fs.writeFile(path.join(cwd, ".gitignore"), "build\n");
    const { status, stderr } = await runCli(cwd, ["build", "--write"]);
    expect(stderr).toBe("");
    expect(status).toBe(0);
  });
});

test("still reports an unmatched glob when there are ignored directories", async () => {
  const { status, stderr } = await runCli("cli/ignore-absolute-path", [
    "ignored/*.js",
    "**/*.missing",
    "--list-different",
  ]);
  expect(status).toBe(2);
  expect(stderr).toBe(
    '[error] No files matching the pattern were found: "**/*.missing".',
  );
});

import fs from "node:fs";
import path from "node:path";
import url from "node:url";
import { temporaryDirectoryTask } from "tempy";
import prettier from "../../config/prettier-entry.js";

const upper = "components/Logs/table.vue";
const lower = "components/logs/table.vue";

for (const ignoreFile of [".prettierignore", ".gitignore"]) {
  for (const [pattern, ignoredWhenCaseInsensitive] of [
    ["logs/", true],
    ["*.vue\n!**/Logs/table.vue", false],
  ]) {
    test(`${ignoreFile} matches ${JSON.stringify(pattern)}`, () =>
      temporaryDirectoryTask(async (directory) => {
        fs.writeFileSync(path.join(directory, ignoreFile), pattern);

        function writeFile(file) {
          const filePath = path.join(directory, file);
          fs.mkdirSync(path.dirname(filePath), { recursive: true });
          fs.writeFileSync(filePath, "<template><div    /></template>");
        }

        writeFile(upper);
        const caseInsensitive = fs.existsSync(path.join(directory, lower));
        if (!caseInsensitive) {
          writeFile(lower);
        }

        const matchCase = ignoreFile === ".prettierignore" && !caseInsensitive;
        const expected = [];
        for (const file of [upper, lower]) {
          const { status, stdout } = await runCli(directory, [
            "--file-info",
            file,
          ]);
          const ignored = matchCase
            ? file === lower
            : ignoredWhenCaseInsensitive;
          expect(status).toBe(0);
          expect(JSON.parse(stdout)).toStrictEqual({
            ignored,
            inferredParser: ignored ? null : "vue",
          });
          if (!ignored && (file === upper || !caseInsensitive)) {
            expected.push(file);
          }
        }

        const list = await runCli(directory, ["--list-different", "."]);
        expect(list.status).toBe(expected.length > 0 ? 1 : 0);
        expect(list.stdout.split("\n").filter(Boolean).sort()).toStrictEqual(
          expected,
        );

        const check = await runCli(directory, ["--check", "."]);
        expect(check.status).toBe(list.status);
        for (const file of [upper, lower]) {
          expect(check.stderr.includes(file)).toBe(expected.includes(file));
        }
      }));
  }
}

test("custom ignore files and the built-in node_modules rule", () =>
  temporaryDirectoryTask(async (directory) => {
    const ignorePath = url.pathToFileURL(
      path.join(directory, ".prettierignore"),
    );
    fs.writeFileSync(ignorePath, "logs/\n!NODE_MODULES/");

    const otherFile = new URL(".PRETTIERIGNORE", ignorePath);
    const caseInsensitive = fs.existsSync(otherFile);
    if (!caseInsensitive) {
      // Both spellings can refer to the same inode even on a case-sensitive file system.
      fs.linkSync(ignorePath, otherFile);
    }

    const isIgnored = async (file, rules, withNodeModules = false) => {
      const { ignored } = await prettier.getFileInfo(
        new URL(file, ignorePath),
        {
          ignorePath: rules,
          withNodeModules,
          resolveConfig: false,
        },
      );
      return ignored;
    };

    expect(await isIgnored(upper, ignorePath)).toBe(caseInsensitive);
    expect(await isIgnored(lower, ignorePath)).toBe(true);
    expect(await isIgnored(upper, otherFile)).toBe(true);
    expect(await isIgnored("NODE_MODULES/file.js", ignorePath)).toBe(true);
    expect(await isIgnored("NODE_MODULES/file.js", ignorePath, true)).toBe(
      false,
    );

    const custom = new URL(".customignore", ignorePath);
    fs.writeFileSync(custom, "logs/");
    expect(await isIgnored(upper, [ignorePath, custom])).toBe(true);
  }));

// On POSIX, the file system follows a symlink before resolving "..".
if (path.sep === "/") {
  test("ignore paths with .. after a directory symlink", () =>
    temporaryDirectoryTask(async (directory) => {
      fs.mkdirSync(path.join(directory, "real/child"), { recursive: true });
      fs.symlinkSync("real/child", path.join(directory, "via"));
      const rules = path.join(directory, "real/.prettierignore");
      fs.writeFileSync(rules, "logs/");
      const caseInsensitive = fs.existsSync(
        path.join(directory, "real/.PRETTIERIGNORE"),
      );

      // If "via/.." is collapsed, the probe should give the opposite result.
      if (!caseInsensitive) {
        fs.linkSync(rules, path.join(directory, ".PRETTIERIGNORE"));
      }
      for (const file of [upper, lower]) {
        const { status, stdout } = await runCli(directory, [
          "--ignore-path",
          "via/../.prettierignore",
          "--file-info",
          `real/${file}`,
        ]);
        expect(status).toBe(0);
        expect(JSON.parse(stdout).ignored).toBe(
          caseInsensitive || file === lower,
        );
      }
    }));

  test("a .prettierignore symlink to another source keeps case-insensitive matching", () =>
    temporaryDirectoryTask(async (directory) => {
      fs.writeFileSync(path.join(directory, ".gitignore"), "logs/");
      const ignorePath = path.join(directory, ".prettierignore");
      fs.symlinkSync(".gitignore", ignorePath);
      const { ignored } = await prettier.getFileInfo(
        path.join(directory, upper),
        {
          ignorePath,
        },
      );
      expect(ignored).toBe(true);
    }));
}

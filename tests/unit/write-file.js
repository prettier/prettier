import writeFileWithRetry from "../../src/cli/utilities/write-file.js";

function createError(code) {
  const error = new Error(`${code} error`);
  error.code = code;
  return error;
}

describe("writeFileWithRetry", () => {
  test.each(["UNKNOWN", "EBUSY"])(
    "retries transient %s errors on win32 until success",
    async (code) => {
      let attempts = 0;
      const delays = [];
      let clock = 0;

      await writeFileWithRetry("file.js", "const a = 1;\n", {
        platform: "win32",
        now: () => clock,
        sleep(ms) {
          delays.push(ms);
          clock += ms;
          return Promise.resolve();
        },
        write() {
          attempts += 1;
          if (attempts < 3) {
            return Promise.reject(createError(code));
          }
          return Promise.resolve();
        },
      });

      expect(attempts).toBe(3);
      expect(delays).toStrictEqual([20, 40]);
    },
  );

  test("rethrows after bounded retry duration is exceeded", async () => {
    let attempts = 0;
    const delays = [];
    let clock = 0;

    await expect(
      writeFileWithRetry("file.js", "const a = 1;\n", {
        platform: "win32",
        initialDelayMs: 20,
        maxDelayMs: 50,
        maxElapsedMs: 100,
        now: () => clock,
        sleep(ms) {
          delays.push(ms);
          clock += ms;
          return Promise.resolve();
        },
        write() {
          attempts += 1;
          return Promise.reject(createError("UNKNOWN"));
        },
      }),
    ).rejects.toMatchObject({ code: "UNKNOWN" });

    expect(attempts).toBe(4);
    expect(delays).toStrictEqual([20, 40, 40]);
    expect(clock).toBe(100);
  });

  test.each(["ENOENT", "EPERM"])(
    "does not retry non-transient %s errors on win32",
    async (code) => {
      let attempts = 0;
      const delays = [];

      await expect(
        writeFileWithRetry("file.js", "const a = 1;\n", {
          platform: "win32",
          sleep(ms) {
            delays.push(ms);
            return Promise.resolve();
          },
          write() {
            attempts += 1;
            return Promise.reject(createError(code));
          },
        }),
      ).rejects.toMatchObject({ code });

      expect(attempts).toBe(1);
      expect(delays).toStrictEqual([]);
    },
  );

  test.each([null, new Error("boom")])(
    "does not retry errors without a code on win32 (%p)",
    async (thrown) => {
      let attempts = 0;

      await expect(
        writeFileWithRetry("file.js", "const a = 1;\n", {
          platform: "win32",
          write() {
            attempts += 1;
            return Promise.reject(thrown);
          },
        }),
      ).rejects.toBe(thrown);

      expect(attempts).toBe(1);
    },
  );

  test("retries with default monotonic timer and sleep on win32", async () => {
    let attempts = 0;

    await writeFileWithRetry("file.js", "const a = 1;\n", {
      platform: "win32",
      write() {
        attempts += 1;
        if (attempts === 1) {
          return Promise.reject(createError("UNKNOWN"));
        }
        return Promise.resolve();
      },
    });

    expect(attempts).toBe(2);
  });

  test("does not retry on non-win32 platforms", async () => {
    let attempts = 0;
    const delays = [];

    await expect(
      writeFileWithRetry("file.js", "const a = 1;\n", {
        platform: "linux",
        sleep(ms) {
          delays.push(ms);
          return Promise.resolve();
        },
        write() {
          attempts += 1;
          return Promise.reject(createError("UNKNOWN"));
        },
      }),
    ).rejects.toMatchObject({ code: "UNKNOWN" });

    expect(attempts).toBe(1);
    expect(delays).toStrictEqual([]);
  });
});

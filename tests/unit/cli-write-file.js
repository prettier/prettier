import writeFile from "../../src/cli/utilities/write-file.js";

function createError(code, syscall = "open") {
  const error = new Error(code);
  error.code = code;
  error.syscall = syscall;
  return error;
}

test("does not retry on non-Windows platforms", async () => {
  const error = createError("UNKNOWN");
  let calls = 0;
  const write = async () => {
    calls++;
    throw error;
  };

  await expect(
    writeFile("file.js", "data", { platform: "linux", write }),
  ).rejects.toBe(error);
  expect(calls).toBe(1);
});

test("retries transient Windows write errors until success", async () => {
  const errors = [
    createError("UNKNOWN"),
    createError("EPERM"),
    createError("EBUSY"),
  ];
  let calls = 0;
  const write = async () => {
    calls++;
    if (errors.length > 0) {
      throw errors.shift();
    }
  };

  await writeFile("file.js", "data", {
    platform: "win32",
    write,
    timeout: 1000,
    interval: 1,
  });

  expect(calls).toBe(4);
});

test("stops retrying after timeout", async () => {
  const error = createError("UNKNOWN");
  let calls = 0;
  const write = async () => {
    calls++;
    throw error;
  };

  await expect(
    writeFile("file.js", "data", {
      platform: "win32",
      write,
      timeout: 20,
      interval: 5,
    }),
  ).rejects.toBe(error);
  expect(calls).toBeGreaterThan(1);
});

test("does not retry unrelated errors", async () => {
  const error = createError("ENOENT");
  let calls = 0;
  const write = async () => {
    calls++;
    throw error;
  };

  await expect(
    writeFile("file.js", "data", {
      platform: "win32",
      write,
      timeout: 1000,
      interval: 1,
    }),
  ).rejects.toBe(error);
  expect(calls).toBe(1);
});

test("does not retry UNKNOWN errors from non-open syscalls", async () => {
  const error = createError("UNKNOWN", "write");
  let calls = 0;
  const write = async () => {
    calls++;
    throw error;
  };

  await expect(
    writeFile("file.js", "data", {
      platform: "win32",
      write,
      timeout: 1000,
      interval: 1,
    }),
  ).rejects.toBe(error);
  expect(calls).toBe(1);
});

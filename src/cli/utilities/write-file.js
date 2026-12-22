import fs from "node:fs/promises";

// Match the retry behavior of `atomically`, which the experimental CLI uses.
// On Windows, writing to a file with an open memory-mapped view fails with
// `UNKNOWN` (`ERROR_USER_MAPPED_FILE`) from `open()`.
const RETRY_TIMEOUT = 7500;
const RETRY_INTERVAL = 200;
const RETRIABLE_ERROR_CODES = new Set(["UNKNOWN", "EPERM", "EBUSY"]);

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const isRetriableWriteError = (error) =>
  error instanceof Error &&
  RETRIABLE_ERROR_CODES.has(error.code) &&
  (error.code !== "UNKNOWN" || error.syscall === "open");

async function writeFile(
  file,
  data,
  {
    platform = process.platform,
    write = (file, data) => fs.writeFile(file, data),
    timeout = RETRY_TIMEOUT,
    interval = RETRY_INTERVAL,
  } = {},
) {
  const deadline = Date.now() + timeout;

  while (true) {
    try {
      await write(file, data);
      return;
    } catch (error) {
      if (
        platform !== "win32" ||
        !isRetriableWriteError(error) ||
        Date.now() >= deadline
      ) {
        throw error;
      }
    }

    await sleep(interval);
  }
}

export default writeFile;

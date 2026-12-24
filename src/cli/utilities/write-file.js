import fs from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { setTimeout as delay } from "node:timers/promises";

// EPERM is intentionally excluded because libuv maps ERROR_ACCESS_DENIED to EPERM,
// which fails permanently on read-only or ACL-denied files.
// UNKNOWN is libuv's catch-all on Windows (including ERROR_USER_MAPPED_FILE), so keep the budget bounded.
const RETRYABLE_WIN32_CODES = new Set(["UNKNOWN", "EBUSY"]);
const INITIAL_DELAY_MS = 20;
const MAX_DELAY_MS = 250;
const MAX_ELAPSED_MS = 2000;

/**
 * Write a formatted file, retrying transient Windows file-lock and
 * memory-mapped view errors (ERROR_USER_MAPPED_FILE reports as UNKNOWN).
 *
 * @param {string} file
 * @param {string} data
 * @param {{
 *   write?: typeof fs.writeFile,
 *   sleep?: (ms: number) => Promise<void>,
 *   now?: () => number,
 *   platform?: string,
 *   initialDelayMs?: number,
 *   maxDelayMs?: number,
 *   maxElapsedMs?: number,
 * }} [options]
 */
async function writeFileWithRetry(file, data, options = {}) {
  const {
    write = fs.writeFile,
    sleep = delay,
    now = () => performance.now(),
    platform = process.platform,
    initialDelayMs = INITIAL_DELAY_MS,
    maxDelayMs = MAX_DELAY_MS,
    maxElapsedMs = MAX_ELAPSED_MS,
  } = options;

  const start = now();
  let waitMs = initialDelayMs;

  while (true) {
    try {
      await write(file, data);
      return;
    } catch (error) {
      const elapsed = now() - start;
      if (
        platform !== "win32" ||
        !RETRYABLE_WIN32_CODES.has(error?.code) ||
        elapsed >= maxElapsedMs
      ) {
        throw error;
      }

      const remaining = maxElapsedMs - elapsed;
      const nextDelay = Math.min(waitMs, remaining);
      await sleep(nextDelay);
      waitMs = Math.min(waitMs * 2, maxDelayMs);
    }
  }
}

export default writeFileWithRetry;

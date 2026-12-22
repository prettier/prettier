import { performance } from "node:perf_hooks";
import { isCI } from "ci-info";
// @ts-expect-error
import { __internal as sharedWithCli } from "../index.js";
import clearStreamText from "./utilities/clear-stream-text.js";
import writeFile from "./utilities/write-file.js";

const mockable = sharedWithCli.utilities.createMockable({
  clearStreamText,
  getTimestamp: performance.now.bind(performance),
  isCI: () => isCI,
  isStreamTTY: (stream) => stream.isTTY,
  writeFormattedFile: writeFile,
});

export default mockable.mocked;
export { mockable };

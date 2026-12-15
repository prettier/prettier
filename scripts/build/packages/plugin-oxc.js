import assert from "node:assert/strict";
import path from "node:path";
import oxcParserWasmPackageJson from "@oxc-parser/binding-wasm32-wasip1/package.json" with { type: "json" };
import { outdent } from "outdent";
import oxcParserPackageJson from "oxc-parser/package.json" with { type: "json" };
import { DIST_DIR, PACKAGES_DIRECTORY } from "../../utilities/index.js";
import { createJavascriptModuleBuilder } from "../builders/javascript-module.js";
import { getPackageFile } from "../utilities.js";
import {
  createPackageMetaFilesConfig,
  createTypesConfig,
} from "./config-helpers.js";

assert.equal(oxcParserPackageJson.version, oxcParserWasmPackageJson.version);

const packageConfig = {
  packageName: "@prettier/plugin-oxc",
  sourceDirectory: path.join(PACKAGES_DIRECTORY, "plugin-oxc"),
  distDirectory: path.join(DIST_DIR, "plugin-oxc"),
  modules: [],
};

const mainModule = {
  name: "Entries",
  files: [
    {
      input: "index.js",
      output: "index.mjs",
      build: createJavascriptModuleBuilder({
        format: "esm",
        platform: "node",
        external: ["oxc-parser"],
        addDefaultExport: true,
      }),
    },
    {
      input: "index.js",
      output: "index.browser.mjs",
      build: createJavascriptModuleBuilder({
        format: "esm",
        platform: "universal",
        addDefaultExport: true,
        replaceModule: [
          {
            module: getPackageFile("oxc-parser/src-js/wasm.js"),
            path: getPackageFile(
              "@oxc-parser/binding-wasm32-wasip1/browser-bundle.js",
            ),
          },
          {
            module: getPackageFile(
              "@oxc-parser/binding-wasm32-wasip1/browser-bundle.js",
            ),
            process(text) {
              const wasmUrlPattern =
                /const __wasmUrl = new URL\((?<quote>["'])(?<wasmUrl>.\/[a-z0-9.-]+\.wasm)\k<quote>, import\.meta\.url\)\.href;?(?=\n)/;
              const { wasmUrl } = text.match(wasmUrlPattern).groups;

              text = text.replace(wasmUrlPattern, "");
              text = text.replace(
                "const __wasmFile = await __wasmResponse.arrayBuffer()",
                `import __wasmFile from ${JSON.stringify(wasmUrl)} with {type: "bytes"}`,
              );
              text = text.replace(
                "const __wasmResponse =",
                "const __wasmResponse = {ok: 1} ||",
              );

              text = text.replace("await __rollbackWasiInitialization()", "[]");

              // text = text.replace(
              //   "await instantiateNapiModule(",
              //   "instantiateNapiModuleSync(",
              // );

              text = text.replaceAll(
                /new URL\((?<url>".*?"), import\.meta\.url\)/g,
                "{/* $<url> */}",
              );

              // Remove useless `visitorKeys`
              const moduleStartMark =
                "\n//#region src-js/generated/visit/keys.js\n";
              const moduleEndMark = "\n//#endregion\n";
              const moduleStart = text.indexOf(moduleStartMark);
              if (moduleStart === -1) {
                throw new Error("Unexpected source");
              }
              const moduleEnd = text.indexOf(
                moduleEndMark,
                moduleStart + moduleStartMark.length,
              );
              if (moduleEnd === -1) {
                throw new Error("Unexpected source");
              }

              text = outdent`
                ${text.slice(0, moduleStart + moduleStartMark.length)}
                var keys_default;
                ${text.slice(moduleEnd)}
              `;

              text = text.replace(
                "const rawTransferSupported = __napiModule.exports.rawTransferSupported;",
                "const rawTransferSupported = () => false;",
              );

              text = `var require;\n${text}`;

              return text;
            },
          },
        ],
      }),
      playground: true,
    },
    ...createTypesConfig({ input: "index.js", isPlugin: true }),
  ],
};

packageConfig.modules.push(
  mainModule,
  createPackageMetaFilesConfig({
    "package.json"(packageJson, { projectPackageJson }) {
      return {
        ...packageJson,
        dependencies: {
          "oxc-parser": projectPackageJson.dependencies["oxc-parser"],
        },
      };
    },
  }),
);

export default packageConfig;

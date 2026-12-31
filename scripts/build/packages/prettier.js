import { createRequire } from "node:module";
import path from "node:path";
import url from "node:url";
import { outdent } from "outdent";
import {
  DIST_DIR,
  PRODUCTION_MINIMAL_NODE_JS_VERSION,
  PROJECT_ROOT,
} from "../../utilities/index.js";
import { createJavascriptModuleBuilder } from "../builders/javascript-module.js";
import esmifyTypescriptEslint from "../hacks/esmify-typescript-eslint.js";
import modifyTypescriptModule from "../hacks/modify-typescript-module.js";
import { getPackageFile } from "../utilities.js";
import {
  createNodejsFileConfig,
  createPackageMetaFilesConfig,
  createTypesConfig,
  createUniversalFileConfig,
} from "./config-helpers.js";
import { generatePackageJson } from "./prettier-package-json.js";

const require = createRequire(import.meta.url);
const resolveEsmModulePath = (specifier) =>
  url.fileURLToPath(import.meta.resolve(specifier));

const extensions = {
  esm: ".mjs",
  umd: ".js",
  cjs: ".cjs",
};

const packageConfig = {
  packageName: "prettier",
  sourceDirectory: PROJECT_ROOT,
  distDirectory: path.join(DIST_DIR, "prettier"),
  modules: [],
};

const mainModule = {
  name: "Main",
  files: [
    createNodejsFileConfig({
      input: "src/index.js",
      replaceModule: [
        // We don't need semver since we don't use `options.version`
        {
          module: require.resolve("editorconfig-without-wasm"),
          process(text) {
            text = text.replace("isLessThan(version, '0.10.0')", "false");
            return text;
          },
        },
        {
          module: require.resolve("n-readlines"),
          process(text) {
            text = text.replace(
              "const fs = require('fs')",
              'import fs from "node:fs"',
            );
            text = text.replace("module.exports = ", "export default ");

            return text;
          },
        },
        // `parse-json` use another copy of `@babel/code-frame`
        {
          module: require.resolve("@babel/code-frame", {
            paths: [require.resolve("parse-json")],
          }),
          path: require.resolve("@babel/code-frame"),
        },
        // `parse-json` uses old version of `@babel/code-frame`
        // Remove this when `parse-json` supports @babel/code-frame v8
        {
          module: resolveEsmModulePath("parse-json"),
          process(text) {
            text = text.replace(
              "return {line: Number(line), column: Number(column)}",
              "return {line: Number(line), column: Number(column) - 1}",
            );
            text = text.replace(
              "return indexToPosition(string, Number(index), {oneBased: true});",
              "return indexToPosition(string, Number(index), {oneBasedLine: true});",
            );
            return text;
          },
        },
        {
          module: resolveEsmModulePath("@babel/code-frame"),
          process(text) {
            text = text.replace(
              "from 'node:util'",
              `from ${JSON.stringify(path.join(import.meta.dirname, "../shims/node-util.js"))}`,
            );
            return text;
          },
        },
      ],
      addDefaultExport: true,
      reuseDocModule: true,
      format: "esm",
    }),
    createNodejsFileConfig("src/index.cjs"),
    createUniversalFileConfig({
      input: "src/standalone.js",
      umdVariableName: "prettier",
      replaceModule: [
        // Smaller size
        {
          module: getPackageFile("picocolors/picocolors.browser.js"),
          path: path.join(import.meta.dirname, "../shims/colors.js"),
        },
      ],
    }),
  ].flat(),
};
for (const file of mainModule.files) {
  if (file.output === "standalone.mjs") {
    file.playground = true;
  }
}

const cliModule = {
  name: "CLI",
  files: [
    {
      input: "bin/prettier.cjs",
      outputBaseName: "bin/prettier",
      target: ["node0.10"],
      replaceModule: [
        {
          module: path.join(PROJECT_ROOT, "bin/prettier.cjs"),
          process(text) {
            text = text.replace(
              'require("../package.json").engines.node.replace(">=", "")',
              JSON.stringify(PRODUCTION_MINIMAL_NODE_JS_VERSION),
            );
            text = text.replace(
              "../src/cli/index.js",
              "../internal/legacy-cli.mjs",
            );
            text = text.replace(
              "../src/experimental-cli/index.js",
              "../internal/experimental-cli.mjs",
            );
            return text;
          },
        },
      ],
    },
    {
      input: "src/cli/index.js",
      outputBaseName: "internal/legacy-cli",
      external: ["tinybench"],
      // TODO: Remove this when we drop support for Node.js v16
      replaceModule: [
        {
          module: resolveEsmModulePath("@cacheable/memory"),
          process: (text) =>
            outdent`
              const structuredClone =
                globalThis.structuredClone ??
                ((value) => JSON.parse(JSON.stringify(value)));

              ${text}
            `,
        },
      ],
    },
    ...[
      {
        input: "src/experimental-cli/index.js",
        outputBaseName: "internal/experimental-cli",
        replaceModule: [
          {
            module: getPackageFile("@prettier/cli/dist/prettier_serial.js"),
            external: "./experimental-cli-worker.mjs",
          },
          {
            module: getPackageFile("@prettier/cli/dist/prettier_parallel.js"),
            find: 'new URL("./prettier_serial.js", import.meta.url)',
            replacement:
              'new URL("./experimental-cli-worker.mjs", import.meta.url)',
          },
          {
            module: getPackageFile("json5/dist/index.mjs"),
            find: "export default lib;",
            replacement: "export default { parse };",
          },
          {
            module: getPackageFile("js-yaml/dist/js-yaml.mjs"),
            process(text) {
              text = text.replaceAll(
                /export \{ .* \};/g,
                "export { JSON_SCHEMA, load };",
              );
              return text;
            },
          },
          {
            module: getPackageFile("smol-toml"),
            path: getPackageFile("smol-toml/dist/parse.js"),
          },
        ],
      },
      {
        input: "src/experimental-cli/worker.js",
        outputBaseName: "internal/experimental-cli-worker",
      },
    ].map(({ input, outputBaseName, replaceModule = [] }) => ({
      input,
      outputBaseName,
      replaceModule: [
        ...replaceModule,
        {
          module: getPackageFile("@prettier/cli/dist/constants.js"),
          path: path.join(
            PROJECT_ROOT,
            "src/experimental-cli/constants.evaluate.js",
          ),
        },
        ...["package.json", "index.mjs"].map((file) => ({
          module: getPackageFile(`prettier/${file}`),
          external: `../${file}`,
        })),
      ],
    })),
  ].flatMap((file) => createNodejsFileConfig(file)),
};

const docModule = {
  name: "Doc",
  files: [
    createUniversalFileConfig({
      input: "src/document/public.js",
      outputBaseName: "doc",
      umdVariableName: "doc",
      minify: false,
    }),
  ].flat(),
};

const pluginFiles = [
  "src/plugins/estree.js",
  {
    input: "src/plugins/babel.js",
    replaceModule: [
      {
        // We don't use value of JSXText
        module: require.resolve("@babel/parser"),
        process: (text) =>
          text.replaceAll(
            /const entity\s?=\s?entities\[desc\];/g,
            "const entity = undefined;",
          ),
      },
    ],
  },
  {
    input: "src/plugins/flow.js",
    define: {
      "process.env.FLOW_OXC_PARSER_WASM_PATH": "",
    },
    replaceModule: [
      {
        module: getPackageFile("flow-parser/dist/oxc-based/src/wasmLoader.js"),
        process(text) {
          text = text.replace("require('fs')", "{}");
          text = text.replace("require('path')", "{}");
          return text;
        },
      },
      {
        module: getPackageFile("flow-parser/dist/FlowParser.js"),
        process(text) {
          text = outdent`
            const Buffer = globalThis.Buffer ?? require("buffer/").Buffer;

            ${text}
          `;
          return text;
        },
      },
      {
        module: getPackageFile("flow-parser/dist/FlowParserWASM.js"),
        process(text) {
          text = outdent`
            const Buffer = globalThis.Buffer ?? require("buffer/").Buffer;

            ${text}
          `;
          text = text.replaceAll("process.argv", "[]");
          text = text.replaceAll('require("fs")', "undefined");
          text = text.replaceAll('require("path")', "undefined");
          text = text.replaceAll(
            'require("crypto")',
            `require(${JSON.stringify(path.join(import.meta.dirname, "../shims/crypto-random-fill-sync.cjs"))})`,
          );

          return text;
        },
      },
    ],
  },
  {
    input: "src/plugins/typescript.js",
    replaceModule: [
      {
        module: require.resolve("typescript"),
        process: modifyTypescriptModule,
      },
      {
        module: getPackageFile("@typescript-eslint/typescript-estree"),
        path: getPackageFile(
          "@typescript-eslint/typescript-estree/dist/parser.js",
        ),
      },
      {
        module: getPackageFile(
          "@typescript-eslint/typescript-estree/dist/parser.js",
        ),
        process(text) {
          text = text.replace(
            "function useSingleRunProgramForProjectService(",
            outdent`
              const useSingleRunProgramForProjectService = (() => undefined)
                || function useSingleRunProgramForProjectService(
            `,
          );
          text = text.replace('require("./nativeParserRegistry")', "undefined");

          return text;
        },
      },

      {
        module: getPackageFile(
          "@typescript-eslint/typescript-estree/dist/create-program/getScriptKind.js",
        ),
        process: (text) =>
          text.replace(
            'require("node:path")',
            '{extname: file => "." + file.split(".").pop()}',
          ),
      },
      {
        module: getPackageFile(
          "@typescript-eslint/typescript-estree/dist/create-program/treatExtraFilesAsModules.js",
        ),
        text: outdent`
          export const treatExtraFilesAsModulesInProjectService = service => service;
        `,
      },
      {
        module: getPackageFile(
          "@typescript-eslint/typescript-estree/dist/parseSettings/candidateTSConfigRootDirs.js",
        ),
        process(text) {
          return text.replace(
            "process.cwd()",
            JSON.stringify("/prettier-security-dirname-placeholder"),
          );
        },
      },
      {
        module: getPackageFile(
          "@typescript-eslint/typescript-estree/dist/parseSettings/createParseSettings.js",
        ),
        process(text) {
          text = text.replace(
            "parseSettings.projects = ",
            "parseSettings.projects = true ? new Map() : ",
          );
          text = text.replace(
            'require("node:path")',
            '{extname: file => "." + file.split(".").pop()}',
          );
          text = text.replace(
            'require("@typescript-eslint/project-service")',
            "{}",
          );
          text = text.replace(
            "const tsconfigRootDir =",
            "const tsconfigRootDir = undefined && ",
          );
          text = text.replace(
            " = resolveBackend(tsestreeOptions)",
            ' = {backend: "classic"}',
          );

          return text;
        },
      },
      {
        module: "*",
        process: esmifyTypescriptEslint,
      },
      {
        module: "*",
        process(text, file) {
          if (/require\(["'](?:typescript|ts-api-utils)["']\)/.test(text)) {
            throw new Error(`Unexpected \`require("typescript")\` in ${file}.`);
          }

          return text;
        },
      },
      ...[
        {
          file: "@typescript-eslint/typescript-estree/dist/parseSettings/inferSingleRun.js",
          text: "export const inferSingleRun = () => false;",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/parseSettings/ExpiringCache.js",
          text: outdent`
            export const DEFAULT_TSCONFIG_CACHE_DURATION_SECONDS = undefined;
            export const ExpiringCache = class {};
          `,
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/parseSettings/getProjectConfigFiles.js",
          text: outdent`
            export const resolveProjectList = () => [];
            export const getProjectConfigFiles = () => [];
          `,
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/parseSettings/resolveProjectList.js",
          text: "export const resolveProjectList = () => [];",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/parseSettings/warnAboutTSVersion.js",
          text: "export const handleUnsupportedTSVersion = () => {};",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/version-check.js",
          text: "export const typescriptVersionIsAtLeast = new Proxy({}, {get: () => true})",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/jsx/xhtml-entities.js",
          text: "export const xhtmlEntities = {};",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/simple-traverse.js",
          text: "export const simpleTraverse = () => {};",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/create-program/shared.js",
          text: outdent`
            export const ensureAbsolutePath = path => path;
            export const getCanonicalFileName = path => path;
            export const getAstFromProgram = program => program;
          `,
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/create-program/createIsolatedProgram.js",
          text: "export const createIsolatedProgram = () => {};",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/create-program/useProvidedPrograms.js",
          text: outdent`
            export const useProvidedPrograms = () => {};
            export const createProgramFromConfigFile = () => {};
          `,
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/create-program/validateDefaultProjectForFilesGlob.js",
          text: "export const validateDefaultProjectForFilesGlob = () => {};",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/create-program/getWatchProgramsForProjects.js",
          text: "export const getWatchProgramsForProjects = () => {};",
        },
        "@typescript-eslint/typescript-estree/dist/create-program/describeFilePath.js",
        {
          file: "@typescript-eslint/typescript-estree/dist/create-program/createProjectProgram.js",
          text: "export const createProjectProgram = () => {};",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/useProgramFromProjectService.js",
          text: "export const useProgramFromProjectService = () => {};",
        },
        {
          file: "@typescript-eslint/typescript-estree/dist/semantic-or-syntactic-errors.js",
          text: "export const getFirstSemanticOrSyntacticError = () => {};",
        },
      ].map((options) => {
        options = typeof options === "string" ? { file: options } : options;
        return {
          module: getPackageFile(options.file),
          text: options.text || "export {};",
        };
      }),

      // Only needed if `range`/`loc` in parse options is `false`
      {
        module: getPackageFile("debug/src/browser.js"),
        path: path.join(import.meta.dirname, "../shims/debug.js"),
      },
      {
        module: require.resolve("ts-api-utils"),
        process() {
          throw new Error(
            "Please replace the CJS version of 'ts-api-utils' with ESM version.",
          );
        },
      },
      {
        module: getPackageFile(
          "@typescript-eslint/types/dist/generated/ast-spec.js",
          "@typescript-eslint/typescript-estree",
        ),
        text: outdent`
          const TYPE_STORE = new Proxy({}, {get: (_, type) => type});
          export { TYPE_STORE as AST_TOKEN_TYPES, TYPE_STORE as AST_NODE_TYPES};
        `,
      },
      // Use named import from `typescript`
      {
        module: getPackageFile("ts-api-utils/lib/index.js"),
        process(text) {
          const typescriptVariables = text
            .matchAll(/import (?<variable>\w+) from ["']typescript["']/g)
            .map((match) => match.groups.variable)
            .toArray();

          // Remove `'property' in typescript` check
          text = text.replaceAll(
            new RegExp(
              String.raw`".*?" in (?:${typescriptVariables.join("|")})(?=\W)`,
              "g",
            ),
            "true",
          );

          text = text.replaceAll(
            /(?<=import )(?=\w+ from ["']typescript["'])/g,
            "* as ",
          );

          return text;
        },
      },
    ],
  },
  {
    input: "src/plugins/acorn.js",
    replaceModule: [
      {
        module: getPackageFile("espree/lib/espree.js"),
        process(text) {
          // We don't use tokens
          text = text.replace(
            'import TokenTranslator from "./token-translator.js";',
            "",
          );
          text = text.replaceAll("options.tokens === true", "false");
          return text;
        },
      },
      {
        // We don't use value of JSXText
        module: getPackageFile("acorn-jsx/xhtml.js"),
        text: "module.exports = {};",
      },
      {
        module: getPackageFile("acorn-jsx/index.js"),
        find: 'require("acorn")',
        replacement: "undefined",
      },
    ],
  },
  {
    input: "src/plugins/meriyah.js",
    replaceModule: [
      {
        module: resolveEsmModulePath("meriyah"),
        process(text) {
          // `structuredClone` is used to clone node
          text = outdent`
            const structuredClone =
              globalThis.structuredClone ??
              ((node) => ({ ...node, range: [...node.range] }));

            ${text}
          `;

          // We don't use value of JSXText
          text = text.replace(
            "const decodeMap = ",
            "const decodeMap = undefined &&",
          );
          text = text.replace(
            "const entities = ",
            "const entities = undefined &&",
          );
          text = text.replaceAll(
            "parser.tokenValue = decodeHTMLStrict(",
            "parser.tokenValue = (",
          );

          return text;
        },
      },
    ],
  },
  {
    input: "src/plugins/angular.js",
    replaceModule: [
      {
        module: resolveEsmModulePath("@angular/compiler"),
        process(text) {
          text = text.replace(
            "const phases = [",
            "const phases = undefined && [",
          );
          text = text.replace("publishFacade(_global)", "");
          text = text.replace(
            "const serializerVisitor = new GetMsgSerializerVisitor()",
            "",
          );
          text = text.replace(
            "const compatibilityMode = CompatibilityMode.TemplateDefinitionBuilder",
            "",
          );
          text = text.replace(
            "const domSchema = new DomElementSchemaRegistry()",
            "",
          );
          text = text.replace(
            "const elementRegistry = new DomElementSchemaRegistry()",
            "",
          );
          text = text.replace(
            "const serializerVisitor$1 = new _SerializerVisitor()",
            "",
          );
          text = text.replace(
            "const NON_BINDABLE_VISITOR = new NonBindableVisitor()",
            "",
          );
          text = text.replace(
            "const NULL_EXPR = new LiteralExpr(null, null, null)",
            "",
          );
          text = text.replace(
            "const TYPED_NULL_EXPR = new LiteralExpr(null, INFERRED_TYPE, null)",
            "",
          );
          text = text.replace("const _visitor = new _Visitor$2()", "");
          text = text.replaceAll(
            /const (.*?) = new BuiltinType\(BuiltinTypeName\..*?\);/g,
            "const $1 = undefined;",
          );
          text = text.replaceAll(/var output_ast =.*?;\n/gs, "var output_ast");

          text = text.replace(
            "const serializer = new IcuSerializerVisitor();",
            "",
          );
          text = text.replace(
            "const _TAG_DEFINITION = new XmlTagDefinition();",
            "",
          );

          text = text.replaceAll(
            /function transformExpressionsInExpression\(.*?\n.*?\n\}\n/gs,
            "function transformExpressionsInExpression(){}",
          );

          text = text.replaceAll(
            /const deferTriggerToR3TriggerInstructionsMap = new Map\(\[\n.*?\n\]\);\n/gs,
            "const deferTriggerToR3TriggerInstructionsMap = undefined;",
          );

          text = text.replaceAll(
            /const BINARY_OPERATORS = new Map\(\[\n.*?\n\]\);\n/gs,
            "const BINARY_OPERATORS = undefined;",
          );

          text = text.replaceAll(
            /const PIPE_BINDINGS = \[\n.*?\n\];\n/gs,
            "const PIPE_BINDINGS = undefined;",
          );

          text = text.replaceAll(
            /const TEXT_INTERPOLATE_CONFIG = \{\n.*?\n\};\n/gs,
            "const TEXT_INTERPOLATE_CONFIG = undefined;",
          );

          text = text.replaceAll(
            /const CHAINABLE = new Set\(\[\n.*?\n\]\);\n/gs,
            "const CHAINABLE = undefined;",
          );

          text = text.replaceAll(
            /const PROPERTY_INTERPOLATE_CONFIG = \{\n.*?\n\};\n/gs,
            "const PROPERTY_INTERPOLATE_CONFIG = undefined;",
          );
          text = text.replaceAll(
            /const STYLE_PROP_INTERPOLATE_CONFIG = \{\n.*?\n\};\n/gs,
            "const STYLE_PROP_INTERPOLATE_CONFIG = undefined;",
          );

          text = text.replaceAll(
            /const ATTRIBUTE_INTERPOLATE_CONFIG = \{\n.*?\n\};\n/gs,
            "const ATTRIBUTE_INTERPOLATE_CONFIG = undefined;",
          );
          text = text.replaceAll(
            /const STYLE_MAP_INTERPOLATE_CONFIG = \{\n.*?\n\};\n/gs,
            "const STYLE_MAP_INTERPOLATE_CONFIG = undefined;",
          );
          text = text.replaceAll(
            /const CLASS_MAP_INTERPOLATE_CONFIG = \{\n.*?\n\};\n/gs,
            "const CLASS_MAP_INTERPOLATE_CONFIG = undefined;",
          );
          text = text.replaceAll(
            /const PURE_FUNCTION_CONFIG = \{\n.*?\n\};\n/gs,
            "const PURE_FUNCTION_CONFIG = undefined;",
          );
          text = text.replaceAll(
            "const NAMED_ENTITIES =",
            "const NAMED_ENTITIES = new Map();",
          );

          return text;
        },
      },
    ],
  },
  {
    input: "src/plugins/postcss.js",
    replaceModule: [
      {
        module: getPackageFile("postcss/lib/previous-map.js"),
        text: "",
      },
      {
        module: getPackageFile("postcss/lib/map-generator.js"),
        text: "",
      },
      {
        module: getPackageFile("postcss/lib/fromJSON.js"),
        text: "",
      },
      {
        module: getPackageFile("postcss/lib/stringify.js"),
        text: "",
      },
      {
        module: getPackageFile("postcss/lib/stringifier.js"),
        text: "",
      },
      {
        module: getPackageFile("postcss/lib/input.js"),
        process(text) {
          text = text.replace("require('url')", "{}");
          text = text.replace("require('path')", "{}");
          return text;
        },
      },
      // `postcss-values-parser` uses constructor.name, it will be changed by bundler
      // https://github.com/shellscape/postcss-values-parser/blob/c00f858ab8c86ce9f06fdb702e8f26376f467248/lib/parser.js#L499
      {
        module: getPackageFile("postcss-values-parser/lib/parser.js"),
        find: "node.constructor.name === 'Word'",
        replacement: "node.type === 'word'",
      },
      // Prevent `node:util`, `node:utl`, and `node:path` shim
      {
        module: getPackageFile("postcss-values-parser/lib/tokenize.js"),
        process: (text) =>
          text
            .replace("require('util')", "{}")
            .replace(
              "let message = util.format('Unclosed %s at line: %d, column: %d, token: %d', what, line, pos - offset, pos);",
              "let message = `Unclosed ${what} at line: ${line}, column: ${pos - offset}, token: ${pos}`;",
            )
            .replace(
              "let message = util.format('Syntax error at line: %d, column: %d, token: %d', line, pos - offset, pos);",
              "let message = `Syntax error at line: ${line}, column: ${pos - offset}, token: ${pos}`;",
            ),
      },
    ],
  },
  {
    input: "src/plugins/graphql.js",
    replaceModule: [
      {
        module: resolveEsmModulePath("graphql/language/ast"),
        process(text) {
          text = text.replace(
            "new Set(Object.keys(QueryDocumentKeys))",
            "/* #__PURE__ */ new Set(/* #__PURE__ */ Object.keys(QueryDocumentKeys))",
          );
          return text;
        },
      },
    ],
  },
  {
    input: "src/plugins/markdown.js",
    replaceModule: [
      {
        module: getPackageFile("decode-named-character-reference/index.dom.js"),
        path: getPackageFile("decode-named-character-reference"),
      },
      {
        module: getPackageFile("parse-entities/decode-entity.browser.js"),
        path: getPackageFile("parse-entities/decode-entity.js"),
      },
      // We only use `math` syntax, not `mathHtml` (which imports `katex`)
      {
        module: getPackageFile("micromark-extension-math"),
        path: getPackageFile("micromark-extension-math/lib/syntax.js"),
      },
    ],
  },
  {
    input: "src/plugins/glimmer.js",
    replaceModule: [
      {
        module: getPackageFile("@glimmer/syntax"),
        process(text) {
          // `syntax` passed to plugins, our plugin don't need access to the options
          text = text.replace("\nconst syntax = ", "\nconst syntax = {} || ");

          text = text.replaceAll(
            /(?<=\s)class \S+ extends[(\s]+node\(.*?\).*?\{(?:\n.*?\n)?\}(?=\n)/gs,
            "",
          );
          text = text.replaceAll("\nvar api = ", "\nvar api = {} || ");

          text = text.replaceAll(
            "\nvar publicBuilder = ",
            "\nvar publicBuilder = {} || ",
          );

          text = text.replace(
            "\nconst HTML_RESOLUTION = ",
            "\nconst HTML_RESOLUTION = {} || ",
          );

          text = text.replace(
            "\nvar html5_named_char_refs_default = ",
            "\nvar html5_named_char_refs_default = {} || ",
          );

          text = text.replace(
            /(?<=\n)export .*?;/,
            "export { preprocess, getVoidTags, visitorKeys };",
          );

          return text;
        },
      },
    ],
  },
  "src/plugins/html.js",
  {
    input: "src/plugins/yaml.js",
    replaceModule: [
      {
        module: getPackageFile("yaml/browser/dist/schema/yaml-1.1/binary.js"),
        process(text) {
          // We don't care about content of `binary`
          text = text.replace(
            "onError('This environment does not support reading binary tags; either Buffer or atob is required');",
            "",
          );
          return text;
        },
      },
      // `Error#cause` for Node.js v14
      {
        module: getPackageFile("yaml-unist-parser/dist/yaml-syntax-error.mjs"),
        process(text) {
          text = text.replace(
            "this.code = error.code;",
            "this.cause ??= error; this.code = error.code;",
          );
          return text;
        },
      },
    ],
  },
];

function createPluginModule(file) {
  if (typeof file === "string") {
    file = { input: file };
  }

  const { input, ...buildOptions } = file;
  const { pluginName } = input.match(
    /\/plugins\/(?<pluginName>.*?)\.js$/,
  ).groups;

  const umdVariableName = `prettierPlugins.${pluginName}`;

  const files = [
    {
      format: "esm",
      file: `${pluginName}${extensions.esm}`,
    },
    {
      format: "umd",
      file: `${pluginName}${extensions.umd}`,
      umdVariableName,
    },
  ].map((output) => ({
    input,
    output: `plugins/${output.file}`,
    build: createJavascriptModuleBuilder({
      platform: "universal",
      addDefaultExport: output.format === "esm",
      ...buildOptions,
      format: output.format,
      umdVariableName: output.umdVariableName,
    }),
    playground: output.format === "esm",
  }));

  return {
    name: `Plugin[${pluginName}]`,
    files: [
      ...files,
      ...createTypesConfig({
        input,
        outputBaseName: `plugins/${pluginName}`,
        isPlugin: true,
      }),
    ],
  };
}

const pluginModules = pluginFiles.map((file) => createPluginModule(file));

packageConfig.modules.push(
  mainModule,
  cliModule,
  docModule,
  ...pluginModules,
  createPackageMetaFilesConfig({
    "package.json": generatePackageJson,
    packageDisplayName: "Prettier",
  }),
);

export default packageConfig;

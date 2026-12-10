/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS loader for local recording tools. */
// The recording/fixture scripts run the same TypeScript pipeline as the browser.
const ts = require("typescript");
const fs = require("node:fs");
require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  module._compile(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    filename,
  );
};
module.exports = require("../lib/clean/pipeline.ts");

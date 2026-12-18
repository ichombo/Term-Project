const fs = require("node:fs");
const path = require("node:path");
const pug = require("pug");
const { readSchema } = require("../db/schema-files");

const root = path.join(__dirname, "..");
const views = path.join(root, "views");
const templates = fs.readdirSync(views, { recursive: true, withFileTypes: true })
  .filter((file) => file.isFile() && file.name.endsWith(".pug"))
  .map((file) => path.relative(views, path.join(file.parentPath, file.name)))
  .filter((file) => file !== "layout.pug" && file !== "admin/layout.pug" && !file.startsWith(`partials${path.sep}`))
  .sort()
  .map((file) => {
    const render = pug.compileFileClient(path.join(views, file), {
      name: "render", compileDebug: false, inlineRuntimeFunctions: false,
    });
    const name = file.slice(0, -4).split(path.sep).join("/");
    return `${JSON.stringify(name)}: (() => { ${render}\nreturn render; })()`;
  });

// Express templates and migration files are bundled as code outside the public asset directory.
const output = path.join(root, "build", "vercel-assets.cjs");
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, `const pug = require("pug").runtime;\nmodule.exports.database = ${JSON.stringify(readSchema())};\nmodule.exports.views = {\n${templates.join(",\n")}\n};\n`);

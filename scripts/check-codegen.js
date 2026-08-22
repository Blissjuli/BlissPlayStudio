// Dev-time sanity check: generate every template's game code and
// syntax-check the produced JavaScript + write HTML artifacts.
// Run via: npm run check:codegen
const { TEMPLATES } = require("../.tmpbuild/templates");
const { generateCode } = require("../.tmpbuild/codegen");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const outDir = path.join(__dirname, "..", ".tmpgames");
fs.mkdirSync(outDir, { recursive: true });

let failed = 0;
for (const t of TEMPLATES) {
  const doc = t.build();
  const bundle = generateCode(doc);
  const htmlPath = path.join(outDir, `${t.id}.html`);
  const jsPath = path.join(outDir, `${t.id}.js`);
  fs.writeFileSync(htmlPath, bundle.fullDocument);
  const m = bundle.fullDocument.match(/<script>([\s\S]*)<\/script>/);
  if (!m) {
    console.error(`✗ ${t.id}: no <script> found`);
    failed++;
    continue;
  }
  fs.writeFileSync(jsPath, m[1]);
  try {
    execSync(`node --check "${jsPath}"`, { stdio: "pipe" });
    const objCount = doc.objects.length;
    console.log(`✓ ${t.id.padEnd(14)} ${objCount} objects · ${(m[1].length / 1024).toFixed(1)} kB JS · valid syntax`);
  } catch (e) {
    console.error(`✗ ${t.id}: JS SYNTAX ERROR`);
    console.error(e.stderr.toString().slice(0, 800));
    failed++;
  }
}
process.exit(failed ? 1 : 0);

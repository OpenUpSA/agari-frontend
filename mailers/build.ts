#!/usr/bin/env bun
import { readdir, mkdir } from "fs/promises";
import { join, extname, basename } from "path";
import mjml2html from "mjml";

const srcDir = "./mjml";
const outDir = "./html";

await mkdir(outDir, { recursive: true });

for (const entry of await readdir(srcDir, { withFileTypes: true })) {
  if (entry.isFile() && extname(entry.name) === ".mjml") {
    const mjml = await Bun.file(join(srcDir, entry.name)).text();
    const { html, errors } = mjml2html(mjml, { validationLevel: "strict" });
    if (errors.length) {
      console.error(`MJML errors in ${entry.name}:`, errors);
      continue;
    }
    await Bun.write(join(outDir, `${basename(entry.name, ".mjml")}.html`), html);
    console.log(`✔ ${entry.name} → html/${basename(entry.name, ".mjml")}.html`);
  }
}

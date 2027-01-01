#!/usr/bin/env node

// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Fails if any package that ships in the application (production dependency tree) is not under a
// free/open-source licence. Keeps Oftly eligible for FOSS application stores such as F-Droid.
//
// Usage: node scripts/check-licenses.js   (also run by `npm run check` and CI)
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

// SPDX identifiers accepted as free/open source (OSI- or FSF-approved or open data licences).
const ALLOWED = new Set([
  "MIT",
  "MIT-0",
  "ISC",
  "0BSD",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "MPL-2.0",
  "BlueOak-1.0.0",
  "Unlicense",
  "CC0-1.0",
  "CC-BY-3.0",
  "CC-BY-4.0",
  "Python-2.0",
  "Zlib",
  "WTFPL",
  "LGPL-2.1",
  "LGPL-2.1-or-later",
  "LGPL-3.0",
  "LGPL-3.0-or-later",
  "GPL-2.0",
  "GPL-2.0-or-later",
  "GPL-3.0",
  "GPL-3.0-or-later",
]);

function licenseOf(pkg) {
  const l = pkg.license ?? pkg.licenses;
  if (!l) return null;
  if (typeof l === "string") return l;
  if (Array.isArray(l)) return l.map(x => (typeof x === "string" ? x : x.type)).join(" OR ");
  return l.type ?? null;
}

// Minimal SPDX expression check: "(A OR B)" passes if any alternative passes;
// "A AND B" passes only if every part passes.
function isAllowed(expr) {
  const clean = expr.replace(/[()]/g, " ").trim();
  return clean
    .split(/\s+OR\s+/i)
    .some(alt => alt.split(/\s+AND\s+/i).every(id => ALLOWED.has(id.trim().replace(/\+$/, ""))));
}

let dirs;
try {
  dirs = execFileSync("npm", ["ls", "--omit=dev", "--all", "--parseable"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    shell: process.platform === "win32",
  });
} catch (e) {
  dirs = e.stdout || ""; // npm ls exits non-zero for peer warnings but still prints the tree
}

const root = path.resolve(__dirname, "..");
const problems = [];
const seen = new Set();
for (const dir of dirs.split(/\r?\n/).filter(Boolean)) {
  if (path.resolve(dir) === root) continue;
  const file = path.join(dir, "package.json");
  if (!fs.existsSync(file)) continue;
  const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
  const id = `${pkg.name}@${pkg.version}`;
  if (seen.has(id)) continue;
  seen.add(id);
  const license = licenseOf(pkg);
  if (!license || !isAllowed(license)) problems.push(`${id}: ${license ?? "no licence declared"}`);
}

if (problems.length) {
  console.error("Packages without an accepted free/open-source licence:");
  for (const p of problems) console.error(`  - ${p}`);
  console.error("\nReplace the dependency. If the licence is FOSS, add its SPDX id to scripts/check-licenses.js.");
  process.exit(1);
}
console.log(`Licence check passed: ${seen.size} production packages, all free/open source.`);

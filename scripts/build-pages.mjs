#!/usr/bin/env node
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const base = process.env.PAGES_BASE || "/Medstore-in/";
const out = "dist-pages";

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const role of ["customer", "shop", "admin"]) {
  execSync("npm run build", {
    stdio: "inherit",
    env: { ...process.env, VITE_APP_ROLE: role, VITE_BASE_PATH: `${base}${role}/` },
  });
  const target = join(out, role);
  mkdirSync(target, { recursive: true });
  cpSync("dist", target, { recursive: true });
  cpSync(join(target, "index.html"), join(target, "404.html"));
  writeFileSync(join(target, ".nojekyll"), "");
}

const rootHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Dawai Dukan Helper</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body{font-family:system-ui,sans-serif;background:#edf6f0;color:#0d3b34;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
      .card{background:#fff;border-radius:24px;padding:32px;max-width:520px;width:100%;box-shadow:0 24px 60px rgba(13,59,52,.12)}
      h1{margin:0 0 8px;font-size:24px}
      p{margin:0 0 24px;color:#4b6b64}
      a{display:block;padding:18px 20px;margin-bottom:12px;border-radius:16px;background:#0d7a63;color:#fff;text-decoration:none;font-size:18px;font-weight:600}
      a.secondary{background:#e6f4ee;color:#0d5c4b}
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Dawai Dukan Helper</h1>
      <p>Frontend demo · sample data only. Choose an app:</p>
      <a href="${base}customer/">Customer app</a>
      <a href="${base}shop/" class="secondary">Shop owner app</a>
      <a href="${base}admin/" class="secondary">Super admin app</a>
    </main>
  </body>
</html>
`;
writeFileSync(join(out, "index.html"), rootHtml);
writeFileSync(join(out, ".nojekyll"), "");
cpSync(join(out, "index.html"), join(out, "404.html"));

console.log("Pages build ready in", out);

const first = readFileSync(join(out, "customer", "index.html"), "utf8");
if (!first.includes(`${base}customer/`)) {
  throw new Error("Customer build is missing the expected base path");
}

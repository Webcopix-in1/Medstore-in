import { execSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const role = process.argv[2];
if (!["customer", "shop", "admin"].includes(role)) throw new Error("role required");
const owner = "Webcopix-in1";
const repo = `dawai-dukan-${role}`;
const remote = execSync("git remote get-url origin", { encoding: "utf8" }).trim();
const token = remote.replace(/^https:\/\/x-access-token:([^@]+)@.*$/, "$1");
const work = `/tmp/live-${role}`;

function api(path, method = "GET") {
  const out = execSync(
    `curl -s -X ${method} -H "Authorization: Bearer ${token}" -H "Accept: application/vnd.github+json" "https://api.github.com${path}"`,
    { encoding: "utf8" },
  );
  return JSON.parse(out);
}

if (!api(`/repos/${owner}/${repo}`).full_name) {
  execSync(
    `curl -s -X POST -H "Authorization: Bearer ${token}" -H "Accept: application/vnd.github+json" -H "Content-Type: application/json" ` +
      `-d '{"name":"${repo}","private":false,"auto_init":false}' https://api.github.com/user/repos`,
  );
  console.log("created", repo);
}

console.log("building", role);
execSync("npm run build", {
  stdio: "inherit",
  env: { ...process.env, VITE_APP_ROLE: role, VITE_BASE_PATH: `/${repo}/` },
});

rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
cpSync("dist", work, { recursive: true });
cpSync(join(work, "index.html"), join(work, "404.html"));
execSync("touch .nojekyll", { cwd: work });
execSync("git init -q -b gh-pages", { cwd: work });
execSync("git add -A", { cwd: work });
execSync('git -c user.name="Ideavo AI" -c user.email="bot@ideavo.ai" commit -qm "deploy: ' + role + ' demo build"', { cwd: work });
execSync(`git push -q --force https://x-access-token:${token}@github.com/${owner}/${repo}.git gh-pages`, { cwd: work });
console.log("pushed", repo);

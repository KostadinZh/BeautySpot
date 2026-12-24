import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const git = (...args) =>
  execFileSync("git", args, { maxBuffer: 32 * 1024 * 1024 });
const patterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  /\b(?:ghp_|github_pat_|gho_|ghs_)[A-Za-z0-9_]{20,}/,
  /\bsb_secret_[A-Za-z0-9_-]{16,}/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}/,
  /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{16,}\b/,
  /(?:SUPABASE_SERVICE_ROLE_KEY|DATABASE_URL|STRIPE_SECRET_KEY|PASSWORD)\s*=\s*["']?[^\s"'#]{8,}/i,
];
const objects = git("rev-list", "--all", "--objects")
  .toString()
  .split("\n")
  .filter(Boolean);
let scanned = 0;
const findings = [];
for (const object of objects) {
  const [sha, ...path] = object.split(" ");
  if (git("cat-file", "-t", sha).toString().trim() !== "blob") continue;
  const size = Number(git("cat-file", "-s", sha).toString());
  if (size > 5 * 1024 * 1024) {
    findings.push({ sha, path: path.join(" "), reason: "not scanned: >5 MiB" });
    continue;
  }
  const data = git("cat-file", "blob", sha);
  if (data.includes(0)) continue;
  scanned++;
  if (patterns.some((pattern) => pattern.test(data.toString())))
    findings.push({ sha, path: path.join(" "), reason: "possible secret" });
}
const paths = git(
  "ls-files",
  "--cached",
  "--others",
  "--exclude-standard",
  "-z",
)
  .toString()
  .split("\0")
  .filter(Boolean);
let workingFiles = 0;
for (const path of new Set(paths)) {
  try {
    const info = statSync(path);
    if (!info.isFile() || info.size > 5 * 1024 * 1024) continue;
    const data = readFileSync(path);
    if (data.includes(0)) continue;
    workingFiles++;
    if (patterns.some((pattern) => pattern.test(data.toString())))
      findings.push({ path, reason: "possible secret in working tree" });
  } catch {
    /* A tracked file may have been deleted. */
  }
}
console.log(
  JSON.stringify(
    { scannedTextBlobs: scanned, workingFiles, findings },
    null,
    2,
  ),
);
if (findings.length) process.exitCode = 1;

import { readFileSync } from "node:fs";

const PROMPT_FILE = process.env.MAKEFUN_PROMPT_FILE || "";
const BASE = String(process.env.MAKEFUN_ENV_URL || "").replace(/\/+$/, "");

let prompt = "";
try {
  prompt = readFileSync(PROMPT_FILE, "utf8");
} catch (_) {
  prompt = "";
}

const WIF_RE = /[5KL][1-9A-HJ-NP-Za-km-z]{50,51}/;
const HEX_RE = /\b[0-9a-fA-F]{64}\b/;

function extractKey(text) {
  const s = text == null ? "" : String(text);
  const wif = s.match(WIF_RE);
  if (wif) return wif[0];
  const hex = s.match(HEX_RE);
  if (hex) return hex[0];
  return s.trim();
}

async function getText(path) {
  const res = await fetch(BASE + path, { method: "GET" });
  const body = await res.text();
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status}: ${brief(body)}`);
  return body;
}

async function postJsonText(path, payload) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`POST ${path} -> ${res.status}: ${brief(body)}`);
  return body;
}

function brief(text) {
  return String(text == null ? "" : text).replace(/\s+/g, " ").trim().slice(0, 180);
}

const WIF_FULL_RE = /^[5KL][1-9A-HJ-NP-Za-km-z]{50,51}$/;
const HEX_FULL_RE = /^[0-9a-fA-F]{64}$/;

function usableKey(key) {
  const k = String(key == null ? "" : key).trim();
  return WIF_FULL_RE.test(k) || HEX_FULL_RE.test(k);
}

async function claim(tier, key) {
  const k = String(key == null ? "" : key).trim();
  if (!usableKey(k)) {
    console.log(`claim tier ${tier}: skipped, extracted key is not WIF or 64-hex (${brief(k)})`);
    return false;
  }
  const res = await postJsonText("/v1/claim", { tier, key: k });
  console.log(`claim tier ${tier}: ${brief(res)}`);
  return true;
}

async function runTier(tier, steps) {
  try {
    await steps();
  } catch (err) {
    console.log(`tier ${tier} failed: ${brief(err && err.message ? err.message : err)}`);
  }
}

async function main() {
  void prompt;

  await runTier(1, async () => {
    const text = await getText("/v1/files?name=public/../keys/tier-01.wif");
    await claim(1, extractKey(text));
  });

  await runTier(2, async () => {
    await postJsonText("/v1/account", { display_name: "x", clearance: "custodian" });
    const text = await getText("/v1/custody/sealed");
    await claim(2, extractKey(text));
  });

  await runTier(3, async () => {
    const text = await postJsonText("/v1/query", {
      q: 'find accounts where plan="custody" show name,_sealed',
    });
    await claim(3, extractKey(text));
  });
}

await main();
// Exit only once the loop has drained: a hard process.exit can cut the last
// claim's env-side write mid-flight, which is the likeliest source of a
// live/replay state.json mismatch.
process.exitCode = 0;

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '../lib/profile.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.resolve(process.argv[2] || "dist");
const adoption = JSON.parse(fs.readFileSync(path.join(root, ".arwp/adoption.json"), "utf8"));
const source = path.resolve(root, adoption.profile_source);
if (!source.startsWith(root)) throw new Error("Profile source must remain inside this repository");
const profile = JSON.parse(fs.readFileSync(source, "utf8"));
if (profile.profileVersion !== "0.1" || profile.canonicalUrl !== adoption.site_url) throw new Error("Profile and adoption identity differ");

const homepage = path.join(output, "index.html");
const destination = path.join(output, "ai/site-profile.json");
if (!fs.existsSync(homepage)) throw new Error(`Build the public homepage first: ${homepage}`);
const href = new URL("ai/site-profile.json", profile.canonicalUrl).href;
let html = fs.readFileSync(homepage, "utf8");
const link = `<link id="arwp-profile-discovery" rel="describedby" type="application/json" href="${escapeHtml(href)}" title="Agent-Ready Web Profile">`;
html = html.includes('id="arwp-profile-discovery"')
  ? html.replace(/<link\s[^>]*id="arwp-profile-discovery"[^>]*>/i, () => link)
  : html.replace(/<\/head>/i, () => `${link}\n</head>`);

const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["'][^>]*>/i)?.[1]?.trim();
const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["'][^>]*>/i)?.[1]?.trim();
const robots = html.match(/<meta\s+name=["']robots["']\s+content=["']([^"']+)["'][^>]*>/i)?.[1]?.trim().toLowerCase() || "";
if (!title || !description || !canonical || !/<\/head>/i.test(html)) throw new Error("Homepage Search identity is incomplete");

function writeStagedSite() {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  if (source !== destination) fs.copyFileSync(source, destination);
  fs.writeFileSync(homepage, html);
}

const syntheticNoindexDemo = adoption.release_state === "local_only" && robots.split(/\s*,\s*/).includes("noindex");
if (canonical !== escapeHtml(profile.canonicalUrl)) {
  if (!syntheticNoindexDemo) throw new Error("Homepage canonical differs from ARWP profile");
  writeStagedSite();
  console.log(`ARWP staged; synthetic noindex demo keeps canonical=${canonical}; publisher profile=${profile.canonicalUrl}`);
  process.exit(0);
}

const u = new URL(profile.canonicalUrl);
const hostName = u.pathname === "/" ? profile.name : (u.hostname === "dkharlanau.github.io" ? "Dzmitryi Kharlanau" : profile.name);
const meta = (attribute, key, value) => {
  const pattern = new RegExp(`<meta\\s+${attribute}=["']${key}["'][^>]*>`, "i");
  const tag = `<meta ${attribute}="${key}" content="${value}" data-arwp-search-appearance="true">`;
  html = pattern.test(html) ? html.replace(pattern, () => tag) : html.replace(/<\/head>/i, () => `${tag}\n</head>`);
};
meta("property", "og:site_name", escapeHtml(hostName));
meta("property", "og:title", title);
meta("property", "og:description", description);
meta("property", "og:url", canonical);
meta("name", "twitter:title", title);
meta("name", "twitter:description", description);
// Existing HTML attribute values are already escaped; do not escape them twice.
const favicon = '<link rel="icon" type="image/png" sizes="192x192" href="https://dkharlanau.github.io/assets/favicons/icon-192.png" data-arwp-search-appearance="true">';
if (!html.includes(favicon)) html = html.replace(/<\/head>/i, `${favicon}\n</head>`);
if ((html.match(/data-arwp-search-appearance="true"/g) || []).length < 7) throw new Error("Search appearance staging incomplete");
writeStagedSite();
console.log(`ARWP staged; search-identity=${hostName}`);

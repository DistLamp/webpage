// Génère dist/ : les fichiers du site + config.js (config Firebase).
// Valeurs lues dans .env en local, dans les variables d'environnement sur Netlify.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

process.chdir(import.meta.dirname ?? new URL(".", import.meta.url).pathname);

const env = {};
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}

const keys = {
  apiKey: "FIREBASE_API_KEY",
  authDomain: "FIREBASE_AUTH_DOMAIN",
  databaseURL: "FIREBASE_DATABASE_URL",
  projectId: "FIREBASE_PROJECT_ID",
  storageBucket: "FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "FIREBASE_MESSAGING_SENDER_ID",
  appId: "FIREBASE_APP_ID",
};

const config = {};
const missing = [];
for (const [key, name] of Object.entries(keys)) {
  config[key] = process.env[name] || env[name];
  if (!config[key]) missing.push(name);
}
if (missing.length) {
  console.error(`Missing variables: ${missing.join(", ")}`);
  process.exit(1);
}

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
const files = ["index.html", "style.css", "script.js", "logo.svg", "install-qr.svg", "favicon.ico", "space-grotesk.woff2", "space-grotesk-license.txt"];
for (const f of files) cpSync(f, `dist/${f}`);
writeFileSync("dist/config.js", `export const firebaseConfig = ${JSON.stringify(config, null, 2)};\n`);
console.log("dist/ generated");

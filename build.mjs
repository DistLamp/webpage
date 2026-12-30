// Génère dist/ : index.html, style.css, app.js + config.js (config Firebase).
// Valeurs lues dans .env en local, dans les variables d'environnement sur Netlify.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

process.chdir(import.meta.dirname ?? new URL(".", import.meta.url).pathname);

const env = {};
if (existsSync(".env")) {
  for (const ligne of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = ligne.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}

const cles = {
  apiKey: "FIREBASE_API_KEY",
  authDomain: "FIREBASE_AUTH_DOMAIN",
  databaseURL: "FIREBASE_DATABASE_URL",
  projectId: "FIREBASE_PROJECT_ID",
  storageBucket: "FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "FIREBASE_MESSAGING_SENDER_ID",
  appId: "FIREBASE_APP_ID",
};

const config = {};
const manquantes = [];
for (const [cle, nom] of Object.entries(cles)) {
  config[cle] = process.env[nom] || env[nom];
  if (!config[cle]) manquantes.push(nom);
}
if (manquantes.length) {
  console.error(`Variables manquantes : ${manquantes.join(", ")}`);
  process.exit(1);
}

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const f of ["index.html", "style.css", "app.js"]) cpSync(f, `dist/${f}`);
writeFileSync("dist/config.js", `export const firebaseConfig = ${JSON.stringify(config, null, 2)};\n`);
console.log("dist/ généré");

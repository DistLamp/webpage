import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";
import { firebaseConfig } from "./config.js"; // généré par build.mjs

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const lampRef = ref(getDatabase(app), "lamp");

const byId = (id) => document.getElementById(id);
const lampSwitch = byId("lamp-switch");

byId("year").textContent = new Date().getFullYear();

const BAD_CREDENTIALS = "E-mail ou mot de passe incorrect.";
const MESSAGES = {
  "auth/invalid-credential": BAD_CREDENTIALS,
  "auth/wrong-password": BAD_CREDENTIALS,
  "auth/user-not-found": BAD_CREDENTIALS,
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/user-disabled": "Ce compte est désactivé.",
  "auth/too-many-requests": "Trop de tentatives. Réessaie plus tard.",
  "auth/network-request-failed": "Pas de connexion réseau.",
  "auth/operation-not-allowed": "La connexion par e-mail n'est pas activée dans Firebase.",
};

function showError(e) {
  console.error(e);
  const denied = /permission.denied/i.test(`${e.code} ${e.message}`);
  byId("error").textContent = denied
    ? "Accès refusé : ce compte n'est pas autorisé à commander la lampe."
    : MESSAGES[e.code] ?? `Erreur : ${e.message}`;
}
const clearError = () => { byId("error").textContent = ""; };

byId("login").onsubmit = async (evt) => {
  evt.preventDefault();
  clearError();
  byId("sign-in").disabled = true;
  try {
    await signInWithEmailAndPassword(auth, byId("email").value.trim(), byId("password").value);
  } catch (e) {
    showError(e);
  } finally {
    byId("password").value = "";
    byId("sign-in").disabled = false;
  }
};

byId("sign-out").onclick = () => signOut(auth).catch(showError);

lampSwitch.onchange = () => {
  clearError();
  set(lampRef, lampSwitch.checked).catch(showError);
};

// On n'écoute la base que lorsqu'un utilisateur est connecté
let stopListening = null;

onAuthStateChanged(auth, (user) => {
  stopListening?.();
  stopListening = null;
  clearError();

  byId("loading").hidden = true;
  byId("login").hidden = Boolean(user);
  byId("controls").hidden = !user;
  lampSwitch.disabled = true; // jusqu'à la première valeur reçue
  byId("status").textContent = "Connexion…";
  if (!user) return;

  // Affiche l'état actuel en temps réel
  stopListening = onValue(lampRef, (snap) => {
    const isOn = snap.val() === true;
    lampSwitch.checked = isOn;
    lampSwitch.disabled = false;
    byId("status").textContent = isOn ? "État : allumée" : "État : éteinte";
  }, (e) => {
    lampSwitch.disabled = true;
    byId("status").textContent = "État : inconnu";
    showError(e);
  });
});

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";
import { firebaseConfig } from "./config.js"; // généré par build.mjs

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const lampe = ref(getDatabase(app), "lampe");

const $ = (id) => document.getElementById(id);
const interrupteur = $("interrupteur");

const IDENTIFIANTS = "E-mail ou mot de passe incorrect.";
const MESSAGES = {
  "auth/invalid-credential": IDENTIFIANTS,
  "auth/wrong-password": IDENTIFIANTS,
  "auth/user-not-found": IDENTIFIANTS,
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/user-disabled": "Ce compte est désactivé.",
  "auth/too-many-requests": "Trop de tentatives. Réessaie plus tard.",
  "auth/network-request-failed": "Pas de connexion réseau.",
  "auth/operation-not-allowed": "La connexion par e-mail n'est pas activée dans Firebase.",
};

function afficherErreur(e) {
  console.error(e);
  const refus = /permission.denied/i.test(`${e.code} ${e.message}`);
  $("erreur").textContent = refus
    ? "Accès refusé : ce compte n'est pas autorisé à commander la lampe."
    : MESSAGES[e.code] ?? `Erreur : ${e.message}`;
}
const effacerErreur = () => { $("erreur").textContent = ""; };

$("connexion").onsubmit = async (evt) => {
  evt.preventDefault();
  effacerErreur();
  $("seconnecter").disabled = true;
  try {
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("motdepasse").value);
  } catch (e) {
    afficherErreur(e);
  } finally {
    $("motdepasse").value = "";
    $("seconnecter").disabled = false;
  }
};

$("deconnexion").onclick = () => signOut(auth).catch(afficherErreur);

interrupteur.onchange = () => {
  effacerErreur();
  set(lampe, interrupteur.checked).catch(afficherErreur);
};

// On n'écoute la base que lorsqu'un utilisateur est connecté
let arreterEcoute = null;

onAuthStateChanged(auth, (utilisateur) => {
  arreterEcoute?.();
  arreterEcoute = null;
  effacerErreur();

  $("chargement").hidden = true;
  $("connexion").hidden = Boolean(utilisateur);
  $("commande").hidden = !utilisateur;
  interrupteur.disabled = true; // jusqu'à la première valeur reçue
  $("etat").textContent = "Connexion…";
  if (!utilisateur) return;

  // Affiche l'état actuel en temps réel
  arreterEcoute = onValue(lampe, (snap) => {
    const allumee = snap.val() === true;
    interrupteur.checked = allumee;
    interrupteur.disabled = false;
    $("etat").textContent = allumee ? "État : allumée" : "État : éteinte";
  }, (e) => {
    interrupteur.disabled = true;
    $("etat").textContent = "État : inconnu";
    afficherErreur(e);
  });
});

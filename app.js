import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";
import { firebaseConfig } from "./config.js"; // généré par build.mjs

const app = initializeApp(firebaseConfig);
const lampe = ref(getDatabase(app), "lampe");

const etat = document.getElementById("etat");
const erreur = (e) => { etat.textContent = `Erreur : ${e.message}`; };

const interrupteur = document.getElementById("interrupteur");
interrupteur.onchange = () => set(lampe, interrupteur.checked).catch(erreur);

// Affiche l'état actuel en temps réel (l'interrupteur est inactif jusqu'à la première valeur reçue)
onValue(lampe, (snap) => {
  const allumee = snap.val() === true;
  interrupteur.checked = allumee;
  interrupteur.disabled = false;
  etat.textContent = allumee ? "État : allumée" : "État : éteinte";
}, erreur);

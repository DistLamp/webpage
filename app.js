import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";
import { firebaseConfig } from "./config.js"; // généré par build.mjs

const app = initializeApp(firebaseConfig);
const lampe = ref(getDatabase(app), "lampe");

const etat = document.getElementById("etat");
const erreur = (e) => { etat.textContent = `Erreur : ${e.message}`; };

document.getElementById("on").onclick  = () => set(lampe, true).catch(erreur);
document.getElementById("off").onclick = () => set(lampe, false).catch(erreur);

// Affiche l'état actuel en temps réel
onValue(lampe, (snap) => {
  etat.textContent = snap.val() ? "État : allumée" : "État : éteinte";
}, erreur);

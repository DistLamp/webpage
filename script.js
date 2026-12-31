import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getDatabase, ref, get, set, update, onValue, runTransaction } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";
import { firebaseConfig } from "./config.js"; // généré par build.mjs

const app = initializeApp(firebaseConfig);
// Sans getAuth, qui charge aussi la connexion par fenêtre Google, inutile ici
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
auth.languageCode = "fr"; // langue de l'e-mail de réinitialisation
const db = getDatabase(app);

const byId = (id) => document.getElementById(id);

byId("year").textContent = new Date().getFullYear();

// --- Messages

const BAD_CREDENTIALS = "E-mail ou mot de passe incorrect.";
const NO_NETWORK = "Pas de connexion réseau.";
const NO_INTERNET = "Pas de connexion Internet.";
const UNKNOWN_CODE = "Code inconnu ou déjà utilisé.";
const WEAK_PASSWORD = "Le mot de passe ne respecte pas toutes les règles.";
const MESSAGES = {
  "auth/invalid-credential": BAD_CREDENTIALS,
  "auth/wrong-password": BAD_CREDENTIALS,
  "auth/user-not-found": BAD_CREDENTIALS,
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/email-already-in-use": "Un compte existe déjà avec cet e-mail.",
  "auth/weak-password": WEAK_PASSWORD,
  "auth/password-does-not-meet-requirements": WEAK_PASSWORD,
  "auth/user-disabled": "Ce compte est désactivé.",
  "auth/too-many-requests": "Trop de tentatives. Réessayez plus tard.",
  "auth/network-request-failed": NO_NETWORK,
  "auth/operation-not-allowed": "La connexion par e-mail n'est pas activée dans Firebase.",
};

const isDenied = (e) => /permission.denied/i.test(`${e.code} ${e.message}`);

function errorText(e) {
  if (e.userMessage) return e.userMessage;
  if (isDenied(e)) return "Accès refusé par la base.";
  if (/offline/i.test(e.message)) return NO_NETWORK;
  return MESSAGES[e.code] ?? `Erreur : ${e.message}`;
}

const userError = (userMessage) => Object.assign(new Error(userMessage), { userMessage });

function clearMessages() {
  byId("notice").textContent = "";
  byId("error").textContent = "";
}

function showNotice(text) {
  clearMessages();
  byId("notice").textContent = text;
}

function showError(e) {
  if (!e.userMessage) console.error(e);
  clearMessages();
  byId("error").textContent = errorText(e);
}

// --- Écrans et formulaires

const VIEWS = ["loading", "login", "signup", "reset", "dashboard"];

function showView(name) {
  for (const view of VIEWS) byId(view).hidden = view !== name;
  byId("install-login").hidden = name !== "login";
  byId("sign-out").hidden = name !== "dashboard";
  document.querySelector("main").classList.toggle("is-top", name === "dashboard");
}

for (const button of document.querySelectorAll("[data-view]")) {
  button.onclick = () => {
    const target = button.dataset.view;
    // On garde l'e-mail déjà saisi d'un formulaire à l'autre
    const email = byId(`${target}-email`);
    email.value = byId(`${button.form.id}-email`).value;
    clearMessages();
    hidePasswords();
    showView(target);
    email.focus();
  };
}

for (const section of document.querySelectorAll(".install")) {
  section.append(byId("install-template").content.cloneNode(true));
}

// Ajoute à chaque mot de passe un bouton pour l'afficher ou le masquer
const passwordToggles = [...document.querySelectorAll("input[type=password]")].map((input) => {
  const button = byId("reveal-template").content.firstElementChild.cloneNode(true);
  const field = document.createElement("div");
  field.className = "password-field";
  input.replaceWith(field);
  field.append(input, button);

  const setVisible = (isVisible) => {
    input.type = isVisible ? "text" : "password";
    button.classList.toggle("is-visible", isVisible);
    button.setAttribute("aria-label", isVisible ? "Masquer le mot de passe" : "Afficher le mot de passe");
  };
  button.onclick = () => setVisible(input.type === "password");
  setVisible(false);
  return setVisible;
});
const hidePasswords = () => passwordToggles.forEach((setVisible) => setVisible(false));

function onSubmit(formId, action) {
  const form = byId(formId);
  const button = form.querySelector("[type=submit]");
  form.onsubmit = async (evt) => {
    evt.preventDefault();
    clearMessages();
    hidePasswords();
    button.disabled = true;
    try {
      await action(form);
    } catch (e) {
      showError(e);
    } finally {
      button.disabled = false;
    }
  };
}

// --- Compte

onSubmit("login", async () => {
  const password = byId("login-password").value;
  byId("login-password").value = "";
  await signInWithEmailAndPassword(auth, byId("login-email").value.trim(), password);
});

// Mêmes règles que dans la console Firebase, qui les impose de son côté.
// Caractères spéciaux : la liste acceptée par Firebase (ni « + », ni « = », ni espace).
const PASSWORD_RULES = {
  length: /^.{10,}$/s,
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  digit: /[0-9]/,
  special: /[\^$*.[\]{}()?"!@#%&/\\,><':;|_~`-]/,
};

/** Coche les règles respectées et renvoie `true` si elles le sont toutes. */
function checkPassword() {
  const password = byId("signup-password").value;
  let isValid = true;
  for (const [name, pattern] of Object.entries(PASSWORD_RULES)) {
    const isMet = pattern.test(password);
    document.querySelector(`[data-rule=${name}]`).classList.toggle("is-met", isMet);
    isValid &&= isMet;
  }
  return isValid;
}

byId("signup-password").oninput = checkPassword;
byId("signup").onreset = () => setTimeout(checkPassword); // une fois les champs vidés

onSubmit("signup", async () => {
  const password = byId("signup-password").value;
  if (!checkPassword()) throw userError(WEAK_PASSWORD);
  if (password !== byId("signup-confirm").value) throw userError("Les deux mots de passe sont différents.");
  await createUserWithEmailAndPassword(auth, byId("signup-email").value.trim(), password);
});

onSubmit("reset", async () => {
  try {
    await sendPasswordResetEmail(auth, byId("reset-email").value.trim());
  } catch (e) {
    // Même message que le compte existe ou non, pour ne pas révéler qui est inscrit
    if (e.code !== "auth/user-not-found") throw e;
  }
  showNotice("Si un compte existe avec cet e-mail, un lien vient d'être envoyé. Pensez à regarder dans les indésirables.");
});

byId("sign-out").onclick = async () => {
  // Annule les commandes en attente tant qu'on a le droit d'écrire, sans bloquer si le réseau est coupé
  const maxWait = new Promise((resolve) => setTimeout(resolve, 1000));
  await Promise.race([phoneList?.cancelCommands(), maxWait]);
  signOut(auth).catch(showError);
};

// --- Ajout d'un téléphone

const addToggle = byId("add-toggle");

/** Déplie ou replie le formulaire. Sans téléphone ou sur grand écran, le CSS le laisse toujours visible. */
function setAddOpen(isOpen) {
  byId("add-phone").classList.toggle("is-collapsed", !isOpen);
  addToggle.setAttribute("aria-expanded", isOpen);
  addToggle.textContent = isOpen ? "Fermer" : "+ Ajouter un téléphone";
}

addToggle.onclick = () => {
  const isOpen = addToggle.getAttribute("aria-expanded") !== "true";
  setAddOpen(isOpen);
  if (isOpen) byId("phone-code").focus();
};
setAddOpen(false);

onSubmit("add-phone", async (form) => {
  const { uid } = auth.currentUser;
  const code = byId("phone-code").value.toUpperCase().replace(/[\s-]/g, "");
  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
    throw userError("Code invalide : il contient 8 lettres et chiffres, par exemple K7QF-3MXP.");
  }
  const name = byId("phone-name").value.trim().slice(0, 40) || "Téléphone";

  const phoneId = (await get(ref(db, `codes/${code}`))).val();
  if (phoneId === null) throw userError(UNKNOWN_CODE);

  // Une seule écriture groupée : les règles vérifient l'ensemble
  try {
    await update(ref(db), {
      [`phones/${phoneId}/members/${uid}`]: code,
      [`users/${uid}/phones/${phoneId}/name`]: name,
      [`codes/${code}`]: null,
    });
  } catch (e) {
    // Le code a pu être utilisé par quelqu'un d'autre entre la lecture et l'écriture
    throw isDenied(e) ? userError(UNKNOWN_CODE) : e;
  }
  form.reset();
  setAddOpen(false);
  showNotice(`« ${name} » est ajouté.`);
});

// --- Confirmation du retrait

const removeDialog = byId("remove-dialog");

// Le formulaire remplit toute la modale : un clic sur <dialog> lui-même vient donc du fond
removeDialog.onclick = (evt) => {
  if (evt.target === removeDialog) removeDialog.close();
};

/** Ouvre la modale et renvoie `true` si l'utilisateur confirme. */
function confirmRemoval(name) {
  byId("remove-name").textContent = name;
  removeDialog.returnValue = ""; // Échap et un clic sur le fond valent annulation
  removeDialog.showModal();
  return new Promise((resolve) => {
    removeDialog.onclose = () => resolve(removeDialog.returnValue === "confirm");
  });
}

// --- Liste des téléphones

const COMMAND_TIMEOUT = 5000; // délai laissé au téléphone pour confirmer, en millisecondes

const OFFLINE_HINT = "Le téléphone est peut-être en veille. Réessayez dans quelques minutes ou ouvrez DistLamp dessus.";

let isConnected = false; // connexion de la page elle-même à Firebase

function createPhone(uid, phoneId) {
  const item = byId("phone-template").content.firstElementChild.cloneNode(true);
  const lampSwitch = item.querySelector(".lamp-switch");
  const status = item.querySelector(".phone-status");
  const hint = item.querySelector(".phone-hint");
  const phonePath = `phones/${phoneId}`;

  // Seul un nouveau téléphone apparaît en douceur : les autres sont replacés à chaque tri de la liste
  item.classList.add("is-new");
  item.onanimationend = () => item.classList.remove("is-new");

  let name = "";
  let isMember; // undefined tant que la base n'a pas répondu, comme les trois valeurs suivantes
  let isOn; // état demandé
  let isApplied; // état réel de la lampe, confirmé par le téléphone
  let isOnline;
  let hasFailed = false;
  let command = null; // commande en attente de confirmation : { value, timer }
  let failedValue = null; // dernière commande sans confirmation : true (allumer), false (éteindre) ou null
  let stopState = null;

  function render() {
    const isReady = isMember && !hasFailed && [isOn, isApplied, isOnline].every((value) => value !== undefined);
    item.classList.toggle("is-online", Boolean(isReady && isOnline));
    item.classList.toggle("is-on", Boolean(isReady && isOnline && isApplied && !command));
    item.classList.toggle("is-pending", command !== null);
    lampSwitch.hidden = isMember === false;
    lampSwitch.checked = command ? command.value : isApplied === true;
    lampSwitch.disabled = !isReady || !isOnline || command !== null;
    hint.textContent = "";
    status.classList.remove("is-error");
    if (isMember === false) status.textContent = "Accès retiré";
    else if (hasFailed) status.textContent = "État inconnu";
    else if (!isReady) status.textContent = "Connexion…";
    else if (command) status.textContent = command.value ? "Allumage…" : "Extinction…";
    else if (!isOnline) {
      status.textContent = "Hors ligne";
      hint.textContent = OFFLINE_HINT;
    } else if (failedValue !== null) {
      status.classList.add("is-error");
      status.textContent = `La lampe n'a pas pu être ${failedValue ? "allumée" : "éteinte"}`;
      // Android réserve le flash à la caméra : il ne peut alors pas être allumé
      hint.textContent = failedValue
        ? "Le téléphone est peut-être injoignable ou sa caméra est utilisée."
        : "Le téléphone est peut-être injoignable.";
    } else status.textContent = isApplied ? "Allumée" : "Éteinte";
    hint.hidden = hint.textContent === "";
  }

  function endCommand() {
    clearTimeout(command?.timer);
    command = null;
  }

  /** Abandonne la commande en attente, pour qu'elle ne s'exécute pas plus tard par surprise. */
  function cancelCommand() {
    if (!command) return undefined;
    const { value } = command;
    const actual = isApplied === true;
    endCommand();
    // Ne touche à rien si un autre compte a envoyé une commande entre-temps
    return runTransaction(ref(db, `${phonePath}/on`), (current) => (current === value ? actual : undefined))
      .catch((e) => console.error(e));
  }

  function sendCommand(value) {
    failedValue = null;
    command = {
      value,
      timer: setTimeout(() => {
        cancelCommand();
        if (isConnected) failedValue = value;
        else showError(userError(NO_INTERNET));
        render();
      }, COMMAND_TIMEOUT),
    };
    const sent = command;
    render();
    set(ref(db, `${phonePath}/on`), value).catch((e) => {
      if (command === sent) endCommand();
      showError(e);
      render();
    });
  }

  function stopListeningState() {
    stopState?.();
    stopState = null;
    endCommand();
    failedValue = null;
    isOn = undefined;
    isApplied = undefined;
    isOnline = undefined;
    hasFailed = false;
  }

  function listenState() {
    const onFailure = (e) => {
      console.error(e);
      hasFailed = true;
      render();
    };
    const stops = [
      onValue(ref(db, `${phonePath}/on`), (snap) => {
        isOn = snap.val() === true;
        // Un autre compte a demandé l'inverse : sa commande remplace la nôtre
        if (command && isOn !== command.value) endCommand();
        render();
      }, onFailure),
      onValue(ref(db, `${phonePath}/applied`), (snap) => {
        isApplied = snap.val() === true;
        failedValue = null;
        if (command && isApplied === command.value) endCommand();
        render();
      }, onFailure),
      onValue(ref(db, `${phonePath}/online`), (snap) => {
        isOnline = snap.val() === true;
        failedValue = null;
        render();
      }, onFailure),
    ];
    stopState = () => stops.forEach((stop) => stop());
  }

  // L'accès d'abord : sans lui, la lecture de l'état est refusée
  const stopMember = onValue(ref(db, `${phonePath}/members/${uid}`), (snap) => {
    isMember = snap.val() !== null;
    if (!isMember || hasFailed) stopListeningState();
    if (isMember && !stopState) listenState();
    render();
  }, (e) => {
    console.error(e);
    hasFailed = true;
    render();
  });

  lampSwitch.onchange = () => {
    clearMessages();
    const value = lampSwitch.checked;
    // Hors connexion, le SDK garderait la commande et l'enverrait plus tard
    if (!isConnected) showError(userError(NO_INTERNET));
    else if (value !== isApplied || value !== isOn) return sendCommand(value);
    render();
  };

  item.querySelector(".phone-remove").onclick = async () => {
    if (!(await confirmRemoval(name))) return;
    clearMessages();
    cancelCommand();
    try {
      await update(ref(db), {
        [`${phonePath}/members/${uid}`]: null,
        [`users/${uid}/phones/${phoneId}`]: null,
      });
    } catch (e) {
      showError(e);
    }
  };

  render();
  return {
    item,
    get name() { return name; },
    setName(value) {
      name = value;
      item.querySelector(".phone-name").textContent = name;
      lampSwitch.setAttribute("aria-label", `Lampe de ${name}`);
      item.querySelector(".phone-remove").setAttribute("aria-label", `Retirer ${name}`);
    },
    cancelCommand,
    stop() {
      stopMember();
      stopListeningState();
    },
  };
}

/** Affiche les téléphones du compte en temps réel. */
function listenPhones(uid) {
  const list = byId("phones");
  const empty = byId("phones-empty");
  const phones = new Map();

  /** Adapte la page au nombre de téléphones : encart d'installation complet sans téléphone, simple lien ensuite, rien tant que la liste est inconnue. */
  const showPhoneCount = (phoneCount) => {
    byId("install-first").hidden = phoneCount !== 0;
    byId("install-more").hidden = !phoneCount;
    byId("dashboard").classList.toggle("has-phones", phoneCount > 0);
  };

  const stopConnected = onValue(ref(db, ".info/connected"), (snap) => { isConnected = snap.val() === true; });
  const stopList = onValue(ref(db, `users/${uid}/phones`), (snap) => {
    const saved = snap.val() ?? {};

    for (const [phoneId, phone] of phones) {
      if (phoneId in saved) continue;
      phone.stop();
      phone.item.remove();
      phones.delete(phoneId);
    }
    for (const [phoneId, { name }] of Object.entries(saved)) {
      if (!phones.has(phoneId)) phones.set(phoneId, createPhone(uid, phoneId));
      phones.get(phoneId).setName(name);
    }

    const items = [...phones.values()].sort((a, b) => a.name.localeCompare(b.name, "fr")).map((phone) => phone.item);
    if (items.some((item, i) => list.children[i] !== item)) list.replaceChildren(...items);
    empty.textContent = "Aucun téléphone pour l'instant. Ajoutez-en un avec le code affiché dans l'application.";
    empty.hidden = items.length > 0;
    showPhoneCount(items.length);
  }, (e) => {
    empty.textContent = "Impossible de charger vos téléphones.";
    empty.hidden = false;
    showError(e);
  });

  return {
    cancelCommands() {
      return Promise.all([...phones.values()].map((phone) => phone.cancelCommand()));
    },
    stop() {
      stopConnected();
      stopList();
      for (const phone of phones.values()) phone.stop();
      list.replaceChildren();
      empty.textContent = "Chargement…";
      empty.hidden = false;
      showPhoneCount(undefined);
      setAddOpen(false);
    },
  };
}

// --- Session : on n'écoute la base que lorsqu'un utilisateur est connecté

let phoneList = null;

onAuthStateChanged(auth, (user) => {
  phoneList?.stop();
  phoneList = null;
  removeDialog.close();
  clearMessages();
  for (const form of document.forms) form.reset();
  showView(user ? "dashboard" : "login");
  if (user) phoneList = listenPhones(user.uid);
});

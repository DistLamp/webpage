# Télécommande DistLamp

Page web qui allume et éteint à distance la lampe torche d'un téléphone Android équipé de l'application DistLamp.

En ligne : https://distlampweb.netlify.app/

## Fonctionnement

```
Page web ── écrit lamp = true / false ──> Firebase Realtime Database ──> App Android ──> Lampe torche
```

Il faut se connecter avec un e-mail et un mot de passe pour voir et commander la lampe. Le navigateur conserve la session jusqu'à la déconnexion.

La page affiche aussi en temps réel la valeur de `lamp` enregistrée dans Firebase.

## Lancer en local

Prérequis : Node.js et un projet Firebase avec une Realtime Database, Authentication et une application Web.

1. Copier le modèle de configuration :

   ```sh
   cp .env.example .env
   ```

2. Remplir `.env` avec les valeurs de `firebaseConfig` (console Firebase > Paramètres du projet > Vos applications).

3. Générer le site et le servir :

   ```sh
   node build.mjs && npx serve dist
   ```

Ouvrir `index.html` directement ne fonctionne pas : la page a besoin du fichier `config.js` généré et d'un serveur web.

## Compte de connexion

La page ne permet pas de créer un compte. Dans la console Firebase, rubrique **Authentication** :

1. Activer le mode de connexion **Adresse e-mail/Mot de passe**.
2. Créer le compte dans l'onglet **Utilisateurs**.

Ne jamais écrire l'e-mail, le mot de passe ou l'UID du compte dans ce dépôt.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Structure de la page |
| `style.css` | Styles |
| `script.js` | Connexion au compte, lecture et écriture dans Firebase |
| `logo.svg` | Logo affiché en haut de la page |
| `favicon.ico` | Icône de l'onglet (16, 32 et 48 px) |
| `build.mjs` | Génère `dist/`, dont `config.js` à partir des variables |
| `netlify.toml` | Configuration du build Netlify |
| `.env.example` | Modèle du fichier `.env` |

`.env` et `dist/` ne sont pas versionnés. Tout nouveau fichier du site doit être ajouté à la liste des fichiers copiés dans `build.mjs`.

## Déploiement sur Netlify

1. Ajouter les variables du `.env` dans **Project configuration > Environment variables**.
2. Relier le site au dépôt GitHub : Netlify lance `node build.mjs` et publie `dist/`.

Sans dépôt relié, générer `dist/` en local et déposer ce dossier sur Netlify.

## Sécurité

La configuration Firebase est absente du dépôt, mais reste visible dans le navigateur : c'est normal pour une application Web Firebase. La protection repose sur les **règles de la Realtime Database**.

Le formulaire de connexion ne protège pas la base à lui seul : en mode test, toute personne qui connaît son adresse peut commander la lampe. Il faut publier des règles qui réservent le nœud `lamp` aux comptes autorisés ; elles sont décrites dans le README de l'application Android.

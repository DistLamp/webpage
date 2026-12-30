# Télécommande DistLamp

Page web qui allume et éteint à distance la lampe torche d'un téléphone Android équipé de l'application DistLamp.

En ligne : https://distlampweb.netlify.app/

## Fonctionnement

```
Page web ── écrit lampe = true / false ──> Firebase Realtime Database ──> App Android ──> Lampe
```

La page affiche aussi en temps réel la valeur de `lampe` enregistrée dans Firebase. Pour l'instant, le téléphone ne réagit que si l'application est ouverte à l'écran.

## Lancer en local

Prérequis : Node.js et un projet Firebase avec une Realtime Database et une application Web.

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

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Structure de la page |
| `style.css` | Styles |
| `app.js` | Connexion à Firebase et interrupteur |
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

En mode test, toute personne qui connaît l'adresse de la base peut commander la lampe. Avant de partager la page, il faut ajouter une authentification et restreindre les règles.

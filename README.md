# Télécommande DistLamp

Page web qui allume et éteint à distance la lampe torche de téléphones Android équipés de l'application DistLamp.

En ligne : https://distlampweb.netlify.app/

## Fonctionnement

```
Page web ── écrit phones/{phoneId}/on ──> Firebase Realtime Database ──> App Android ──> Lampe torche
```

- **Compte :** inscription par e-mail et mot de passe, connexion, mot de passe oublié. Le navigateur conserve la session jusqu'à la déconnexion.
- **Installation de l'application :** la page propose de télécharger l'APK, avec un bouton sur téléphone et un QR code sur ordinateur. L'encart apparaît sous la connexion et tant que le compte n'a aucun téléphone ; ensuite, il ne reste qu'un lien.
- **Ajout d'un téléphone :** saisir le code affiché dans l'application, avec un nom facultatif. Sur petit écran, le formulaire est replié derrière un bouton dès que le compte a un téléphone. Un code ne sert qu'une fois ; plusieurs comptes peuvent commander le même téléphone.
- **Commande :** chaque téléphone a son interrupteur, désactivé quand le téléphone est hors ligne. Une icône s'éclaire quand la lampe est allumée.
- **Retrait :** depuis la page, ou depuis le téléphone, qui apparaît alors avec la mention « Accès retiré ».

## Temps réel

La page garde une connexion **WebSocket** chiffrée ouverte avec Firebase. Le SDK Firebase s'en occupe, et peut se rabattre sur des requêtes HTTP si le WebSocket est bloqué.

1. L'interrupteur écrit la valeur `on` du téléphone.
2. Firebase vérifie les règles de la base.
3. Firebase envoie aussitôt la valeur au téléphone, qui allume ou éteint sa lampe.
4. Le téléphone confirme en écrivant l'état réel dans `applied`, que la page affiche.

Sans confirmation au bout de 5 secondes, la page indique que la lampe n'a pas pu être allumée ou éteinte, et annule la commande, pour que la lampe ne s'allume pas plus tard par surprise. Le téléphone est alors injoignable, ou sa caméra est utilisée : Android lui réserve le flash. Si la page est fermée pendant ces 5 secondes, la commande n'est pas annulée.

La page et le téléphone ne se parlent jamais directement : ils n'ont pas besoin d'être sur le même réseau.

**Présence :** Firebase passe `online` à `false` quand la connexion du téléphone se coupe. Après une perte brutale du réseau, le téléphone peut rester affiché en ligne un moment.

## Données utilisées

| Chemin | Contenu | Usage par la page |
|---|---|---|
| `codes/{code}` | `phoneId` du téléphone | Lecture, puis suppression à l'ajout |
| `phones/{phoneId}/on` | État demandé pour la lampe | Lecture et écriture |
| `phones/{phoneId}/applied` | État réel de la lampe, confirmé par le téléphone | Lecture |
| `phones/{phoneId}/online` | Téléphone connecté ou non | Lecture |
| `phones/{phoneId}/members/{uid}` | Code utilisé pour l'ajout ; sa présence donne l'accès | Lecture et écriture |
| `users/{uid}/phones/{phoneId}/name` | Nom donné au téléphone | Lecture et écriture |

Un ajout est écrit à deux endroits :

- `members` donne le droit de commander le téléphone ;
- `users` sert à afficher la liste des téléphones du compte.

« Retirer », sur la page, efface les deux. « Retirer tous les accès », dans l'application, n'efface que `members` : le téléphone reste alors dans la liste, avec la mention « Accès retiré ».

L'ajout et le retrait se font chacun en une seule écriture groupée, car les règles de la base vérifient l'ensemble.

Un exemple complet de l'arborescence se trouve dans le [README de l'application Android](https://github.com/DistLamp/AndroidApp).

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

## Réglages Firebase

Dans la console Firebase, rubrique **Authentication**, activer le mode de connexion **Adresse e-mail/Mot de passe**. Dans **Paramètres > Règles relatives aux mots de passe**, imposer 10 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial. La page affiche les mêmes règles (`PASSWORD_RULES` dans `script.js`), mais seul Firebase peut les garantir.

Les autres réglages et les règles de la base sont décrits dans le README de l'application Android.

Ne jamais écrire d'e-mail, de mot de passe ou d'UID dans ce dépôt.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Structure de la page |
| `style.css` | Styles |
| `script.js` | Comptes, ajout et commande des téléphones dans Firebase |
| `logo.svg` | Logo affiché en haut de la page |
| `install-qr.svg` | QR code de téléchargement de l'application |
| `favicon.ico` | Icône de l'onglet (16, 32 et 48 px) |
| `space-grotesk.woff2` | Police du logo, réduite aux caractères latins |
| `space-grotesk-license.txt` | Licence de la police (SIL Open Font License), à garder avec elle |
| `build.mjs` | Génère `dist/`, dont `config.js` à partir des variables |
| `netlify.toml` | Build Netlify et en-têtes de sécurité |
| `.env.example` | Modèle du fichier `.env` |

`.env` et `dist/` ne sont pas versionnés. Tout nouveau fichier du site doit être ajouté à la liste des fichiers copiés dans `build.mjs`.

## Téléchargement de l'application

Les liens et le QR code visent une adresse fixe, qui mène toujours à la dernière version publiée :

```
https://github.com/DistLamp/AndroidApp/releases/latest/download/DistLamp.apk
```

Rien n'est à changer ici à chaque version, à condition que la Release contienne un fichier nommé exactement `DistLamp.apk` et ne soit pas marquée « pre-release ».

Si l'adresse change un jour, modifier les deux liens dans `index.html` et régénérer le QR code avec [segno](https://pypi.org/project/segno/) :

```sh
segno --error=m --border=4 --light=white --no-size --output=install-qr.svg "ADRESSE_APK"
```

## Déploiement sur Netlify

1. Ajouter les variables du `.env` dans **Project configuration > Environment variables**.
2. Relier le site au dépôt GitHub : Netlify lance `node build.mjs` et publie `dist/`.

Sans dépôt relié, générer `dist/` en local et déposer ce dossier sur Netlify.

## Sécurité

La configuration Firebase est absente du dépôt, mais reste visible dans le navigateur : c'est normal pour une application Web Firebase. La protection repose sur les **règles de la Realtime Database**.

La connexion ne protège pas la base à elle seule : en mode test, toute personne qui connaît son adresse peut tout lire et tout modifier. Il faut donc publier les règles fournies avec l'application Android avant d'ouvrir la page à d'autres personnes.

`netlify.toml` ajoute des en-têtes de sécurité : la page ne peut pas être affichée dans un autre site, et le navigateur limite les adresses d'où elle charge des scripts et celles qu'elle contacte. Pour utiliser un nouveau service externe, il faut l'ajouter à `Content-Security-Policy`.

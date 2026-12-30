# DistLamp remote

Web page that remotely turns on and off the flashlight of an Android phone running the DistLamp app.

Live: https://distlampweb.netlify.app/

## How it works

```
Web page ── writes lamp = true / false ──> Firebase Realtime Database ──> Android app ──> Flashlight
```

You must sign in with an email and password to see and control the lamp. The browser keeps the session until you sign out.

The page also shows the `lamp` value stored in Firebase in real time.

## Run locally

Requirements: Node.js and a Firebase project with a Realtime Database, Authentication and a Web app.

1. Copy the configuration template:

   ```sh
   cp .env.example .env
   ```

2. Fill in `.env` with the values from `firebaseConfig` (Firebase console > Project settings > Your apps).

3. Build the site and serve it:

   ```sh
   node build.mjs && npx serve dist
   ```

Opening `index.html` directly does not work: the page needs the generated `config.js` file and a web server.

## Sign-in account

The page does not allow creating an account. In the Firebase console, under **Authentication**:

1. Enable the **Email/Password** sign-in method.
2. Create the account in the **Users** tab.

Never write the account's email, password or UID in this repository.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `style.css` | Styles |
| `script.js` | Sign-in, reading from and writing to Firebase |
| `logo.svg` | Logo shown at the top of the page |
| `favicon.ico` | Browser tab icon (16, 32 and 48 px) |
| `build.mjs` | Generates `dist/`, including `config.js` from the variables |
| `netlify.toml` | Netlify build configuration |
| `.env.example` | Template for the `.env` file |

`.env` and `dist/` are not versioned. Any new site file must be added to the list of copied files in `build.mjs`.

## Deploying to Netlify

1. Add the variables from `.env` under **Project configuration > Environment variables**.
2. Link the site to the GitHub repository: Netlify runs `node build.mjs` and publishes `dist/`.

Without a linked repository, generate `dist/` locally and upload that folder to Netlify.

## Security

The Firebase configuration is not in the repository, but it remains visible in the browser: this is normal for a Firebase Web app. Protection relies on the **Realtime Database rules**.

The sign-in form does not protect the database on its own: in test mode, anyone who knows its address can control the lamp. Publish rules that restrict the `lamp` node to authorized accounts; they are described in the Android app's README.

# CineFrame

Analyse JPG, PNG and WebP frames up to 10 MB. The browser measures dominant colours, brightness, contrast and the distribution of shadows, midtones and highlights. Choose a camera shot label if you know it, and use the framing guides to study the composition.

## Run locally

With Node.js 22.12 or newer, install dependencies and start the server.

```sh
npm install
npm run dev
```

The pinned dependency versions are available through `bun install --frozen-lockfile`. Open [CineFrame on port 3000](http://localhost:3000). Analyse a curated still or upload a frame. History and HTML or JSON exports work in the same browser without an API key, model, sign-in or database. Clearing site data removes the browser archive.

## Production

```sh
npm run build
npm start
```

Set `PORT` in the environment or in a local `.env` file to change the server port.

## Optional account archive

Google sign-in and cross-device reports require a Firebase project with Google authentication enabled and a PostgreSQL database. Use the Firebase project configuration in `firebase-applet-config.json`, authorize the app's hostname in Firebase Authentication, and set the SQL variables from `.env.example` in `.env`.

For a new database, apply the schema using the admin credentials from `.env.example`.

```sh
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

# Teacher

A capture-to-teach tool: concepts, facts, quotes, art/poetry/music
references, questions, and opinions go in via a structured capture form;
the four Browse folders (Lessons, Presentations, Discussion Prompts,
Reference Notes) organize what comes out. Lessons get built up in a
drag-and-drop outline builder; Presentations are a freeform canvas meant
for a live dinner-table session; Discuss holds session-dated chat threads.

This app reads nothing from and writes nothing back into the separate
Knowledge Base Project or Contemplative Thinking Engine (both Claude.ai
Projects) -- it only stores a free-text `source` citation/pointer when
material originated there.

## Running locally

```
npm install
npm run dev
```

## Data & sync

Data lives in a shared Firestore collection, synced live between every
signed-in device. Access is locked down with Google sign-in: only the two
email addresses listed in `firestore.rules` can read or write.

## Installing as an app

Once deployed (see below), open the site in your phone's browser and use
"Add to Home Screen" (iOS Safari share menu, or Chrome's install prompt on
Android) to install it like a native app.

## One-time cloud setup (free, ~5 minutes)

This app doesn't have its own Firebase project -- the account was out of
project quota, so it **shares budget-ledger's project**
(`household-ledger-c37a7`) instead. That's safe: this app owns the
`items`/`threads` collections, budget-ledger owns `ledger/*`, and
[firestore.rules](firestore.rules) validates both (that file is kept
byte-for-byte identical between this repo and budget-ledger's -- if you ever
edit one, copy the change to the other). `src/firebase.js` already points at
the shared project, so most of the original per-app setup isn't needed here:

1. **Authorize this app's domain**: in the Firebase Console for
   `household-ledger-c37a7` -> Authentication -> Settings -> Authorized
   domains -> add `<your-username>.github.io` if it isn't already there
   (budget-ledger's setup likely already added it, since it's the same
   GitHub Pages username -- check before adding a duplicate).
2. **Deploy the merged rules** -- from either this repo or budget-ledger's
   (they're identical, so it doesn't matter which):
   ```
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project household-ledger-c37a7
   ```
   (or paste [firestore.rules](firestore.rules)'s contents into Firebase
   Console -> Firestore Database -> Rules -> Publish.)
3. Commit and push. Once the site redeploys, open it, sign in with Google on
   both your and your wife's phone, and you should see the same live data.

If you later free up Firebase project quota and want this app split onto
its own project instead: create a new project, follow the same
Firestore/Google-sign-in/authorized-domain steps budget-ledger's own README
walks through, swap `src/firebase.js`'s config block back to that new
project's values, and deploy *this repo's* `firestore.rules` there (drop the
budget-ledger sections from it first, since that project won't have a
`ledger` collection).

If either of you ever needs to change which accounts are allowed, edit the
email list in `firestore.rules` (in both repos) and redeploy (step 2).

## Local development against a fake project (no real Firebase needed)

`.env.local` already sets `VITE_USE_FIREBASE_EMULATOR=true`, so `npm run dev`
talks to a local emulator instead of your real project. Requires a Java
runtime installed once.

```
npm run emulators   # starts local Auth + Firestore emulators
npm run dev          # in another terminal
npm run test:rules   # scripted checks of firestore.rules
```

## Deploying to GitHub Pages (free)

1. Create a new GitHub repo named `teacher` (or update `base` in
   `vite.config.js` and `start_url`/`scope` in the manifest to match your
   repo name).
2. Push this project to the `main` branch of that repo.
3. In the repo settings -> Pages, set the source to "GitHub Actions".
4. The included workflow (`.github/workflows/deploy.yml`) will build and
   deploy automatically on every push to `main`.
5. Your app will be live at `https://<your-username>.github.io/teacher/`.

## What's next (not built yet)

AI-assist (e.g. drafting a lesson outline from source material) is
deliberately deferred -- there's no Cloud Functions scaffold in this repo
yet. When it's wanted, it should follow a server-side-key,
draft-into-preview-then-accept pattern (never auto-writing), designed fresh
once there's an actual drafting workflow to hang it on.

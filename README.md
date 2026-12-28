# French Verbs Drill

Timed French conjugation practice with accounts. Each user signs in and sees their own
tests, scores, graphs and verbs to review.

- 323 verbs (regular, reflexive, irregular and spelling-change), 5 tenses
- One-tap sign in with Google (email and password also available)
- Progress saved per user (Firebase)
- Timed drill with no question limit; a correct answer moves straight on
- One-tap practice of missed verbs
- Layout follows common UX laws (lawsofux.com); bottom tabs on phones
- Static site, hosted on GitHub Pages

## Setup (done for the live site)

1. Open https://console.firebase.google.com and create a project (Spark plan is free).
2. In the project, add a **Web app**. Copy `apiKey`, `authDomain`, `projectId` and `appId`
   into `js/firebase-config.js`, then commit and push.
3. **Authentication > Sign-in method:** enable **Email/Password** and **Google**.
4. **Firestore Database > Create database** (production mode). Open **Rules**, paste the
   contents of `firestore.rules`, and publish.
5. **Authentication > Settings > Authorized domains:** add `devanshpatel5388.github.io`.
6. On GitHub: **Settings > Pages > Deploy from a branch > `main` / root**.

The site is then at https://devanshpatel5388.github.io/FrenchVerbsDrill/

## Good to know

- Anyone who has the link can create an account.
- Passwords are handled by Firebase. The app never stores or shows them.
- The login protects each user's saved progress. The verb list and code are public in this repo.
- The best French voice is **Google français**, available in Chrome on a computer.

## Run locally

    python3 -m http.server 8000

Then open http://localhost:8000.

## Files

| File | What it does |
| --- | --- |
| `js/verbs.js` | Regular verb list and conjugation rules |
| `js/irregular.js` | Irregular and stem-changing forms |
| `js/app.js` | Practice, dashboard, verb list, account screens |
| `js/auth.js` | Sign-in gate and saving to Firebase |
| `js/firebase-config.js` | Your Firebase settings |
| `firestore.rules` | Who can read and write what |

## Credits

Irregular and stem-changing verb forms come from the [LEFFF](http://pauillac.inria.fr/~sagot/index.html#lefff)
lexicon (LGPL-LR licence), by way of the `french-verbs-lefff` package.

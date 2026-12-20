# Visit survey

A mobile-first survey that runs as a static site (GitHub Pages) and stores answers in Cloud Firestore.

- **Popup questions**: answers can trigger follow-up questions in a bottom sheet. Follow-ups can nest.
- **Prefilled for returning visitors**: each visitor is signed in anonymously, and their saved answers load next time.
- **Autosave**: answers are saved as drafts while the person fills the survey in.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app. You rarely need to edit these. |
| `config.js` | Firebase config, survey ID and **the questions**. |
| `firestore.rules` | Security rules to publish in Firebase. |

## Set up Firebase

1. Create a project at <https://console.firebase.google.com>.
2. **Build > Firestore Database** > Create database (production mode).
3. **Build > Authentication** > Get started > Sign-in method > enable **Anonymous**.
4. **Authentication > Settings > Authorized domains** > add `YOUR-USERNAME.github.io`.
5. **Project settings > Your apps** > add a Web app and copy its config into `config.js`.
6. **Firestore > Rules** > paste `firestore.rules` and publish.
7. Optional: in Google Cloud Console > APIs & Services > Credentials, restrict the API key to your site's HTTP referrer.

## Run locally

ES modules need a web server, so opening the file directly won't work.

```bash
python3 -m http.server 8000
# then open http://localhost:8000 (add localhost to Authorized domains if needed)
```

Until `config.js` has real Firebase values the page runs in demo mode: popups work, nothing is saved.

## Publish on GitHub

```bash
git init
git add .
git commit -m "Add visit survey"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/visit-survey.git
git push -u origin main
```

Then on GitHub: **Settings > Pages > Deploy from a branch > main / (root)**. Your survey will be at `https://YOUR-USERNAME.github.io/visit-survey/`.

## Edit the questions

Question types are `rating`, `choice`, `multi` and `text`. A follow-up opens as a popup when its `when` function returns true for the parent's answer:

```js
{
  id: "overall", type: "rating", required: true, prompt: "How was your visit?",
  followUps: [
    { id: "why", when: v => v <= 2, type: "text", prompt: "What went wrong?" }
  ]
}
```

- `when` receives a number for ratings, a string for choice, an array for multi and a string for text.
- Every `id` must be unique across the whole survey, follow-ups included.
- When you change the questions in a way that breaks old answers, change `SURVEY_ID` to start a clean set.
- If a visitor changes a parent answer so a follow-up no longer applies, that follow-up answer is removed.

## Data model

`surveys/{SURVEY_ID}/responses/{uid}`

```json
{
  "answers": { "overall": 2, "overall_issues": ["Staff"], "recommend": "No" },
  "status": "submitted",
  "submitCount": 1,
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>",
  "submittedAt": "<timestamp>"
}
```

View responses in the Firebase console, or export them with `gcloud firestore export`. Visitors can only read and write their own document; you read everything through the console or the Admin SDK.

## Good to know

- Prefilling works per browser: anonymous sign-in ties answers to that device. For prefill across devices, swap `signInAnonymously` for email-link or Google sign-in in `app.js`.
- A visitor who edits answers after submitting keeps `status: "submitted"`; edits autosave and `submitCount` goes up when they press **Update answers**.
- Clearing browser data creates a new anonymous user, which counts as a new respondent.

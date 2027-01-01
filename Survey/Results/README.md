# Results

A mobile results page for the survey. It reads every response from Firestore and draws a chart for each question, using the same `config.js` as the survey, so the charts always match your questions. There is no sign-in.

## Folder layout

Put this `Results` folder inside your `Survey` folder in the repository:

```
PickleMe-v03/
  icons/     games/...
  Survey/
    index.html, app.js, config.js, style.css, ...
    Results/   index.html, results.js, results.css
```

`Results` loads `../config.js` and `../style.css` from the survey folder. Game icon paths in `config.js` (such as `../icons/games/Pools.png`) are resolved against the survey folder, so they keep working without changes.

The results page will be at `https://YOUR-USERNAME.github.io/PickleMe-v03/Survey/Results/`.

## Setup

1. Replace your Firestore rules with the contents of `firestore.rules` (in the survey folder) and click **Publish**. This is the only change needed. It lets the page read responses without signing in. Writing is still limited to each visitor's own response.
2. Push the `Results` folder to GitHub and open the page.

## What you see

| Question type | Chart |
| --- | --- |
| Choice, multiple choice | Horizontal bars with count and percent. The leading option is dark. |
| Rating | Average, plus a column for each score |
| Game blocks (matrix) | One stacked Yes / No bar per game, with its icon |
| Text | Each comment as a card |

- Follow-up questions appear indented under their parent, each with its own answer count.
- **Submitted only** (default) ignores unfinished drafts. **Include in progress** adds them.
- The chips at the top jump to each page of the survey.
- The page updates live as new responses arrive.

## Privacy

Because there is no sign-in, **anyone who knows your Firebase project ID can read all responses**, including comments. The project ID is visible in `config.js` on a public repository. The survey collects no names or emails, so answers are anonymous, but a comment could still contain a name. If that matters, make the repository private, or ask for a version with a sign-in.

## Notes

- Your own test responses count. Delete them in the Firestore console (surveys > year-in-review-2026 > responses) before sharing results.
- The page has a `noindex` tag, so search engines are asked not to list it.
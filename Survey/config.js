// 1. Paste your Firebase web-app config here (Project settings > Your apps).
//    These values are not secrets; Firestore security rules protect the data.
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};

// Change this when you publish a new version of the survey, so old
// responses stay separate: surveys/{SURVEY_ID}/responses/{uid}
export const SURVEY_ID = "visit-feedback-v1";

// 2. Edit the pages and their questions. Each page has a title and a list of questions.
//    type: "rating" | "choice" | "multi" | "text"
//    followUps: shown in a popup when `when(answer)` returns true.
//    Follow-ups can have their own followUps.
// Each page has its own heading. Pages show one at a time with Back / Next buttons;
// the Next button becomes Submit on the last page.
export const pages = [
  {
    title: "DUPR recording",
    intro: "Outside of moving to 3 courts, probably our biggest change was we started recording each week's results in DUPR.",
    questions: [
          {
            // A block of rows. Each row = icon + small header + paragraph, answered in the Yes / No columns.
            // The answer is saved as an object: { "game-1": "Yes", "game-2": "No", ... }
            id: "dupr",
            type: "choice",
            required: true,
            prompt: "Should we continue recording matches for DUPR?",
            options: ["Yes", "No"],
            followUps: [
                  {
                    id: "dupr-frequency",
                    when: v => v === "Yes",
                    type: "choice",
                    prompt: "How often should we record matches for DUPR ratings?",
                    options: ["Weekly", "Every 2 weeks", "Once a month"]
                  },
                  {
                    id: "dupr-no",
                    when: v => v === "No",
                    type: "choice",
                    prompt: "Would your answer change if DUPR was just done periodically, i.e. NOT weekly?",
                    options: ["Yes", "No"],
                    followUps: [
                      {
                        id: "dupr-yes",
                        when: v => v === "Yes",
                        type: "choice",
                        prompt: "How often should we record matches for DUPR ratings?",
                        options: ["Weekly", "Every 2 weeks", "Once a month"]
                      }
                    ]
                  }
                ]
          }
        ]
  },
  {
    title: "The games",
    intro: "Be honest. A “No” is useful to me.",
    questions: [
          {
            // A block of rows. Each row = icon + small header + paragraph, answered in the Yes / No columns.
            // The answer is saved as an object: { "game-1": "Yes", "game-2": "No", ... }
            id: "games",
            type: "matrix",
            required: true,
            prompt: "Would you want to play these again?",
            rowLabel: "Game",
            columns: ["Yes", "No"],
            rows: [
              {
                id: "Keep-It-Fair",
                icon: "../icons/games/Keep-It-Fair.png",
                title: "Game One",
                text: "Replace this with a short paragraph describing the game, how it plays and when we played it.",
                // Optional popup for this row only. Shown when the answer matches.
                followUps: [
                  {
                    id: "game-1_why",
                    when: v => v === "No",
                    type: "text",
                    prompt: "Game One: what didn’t work for you?",
                    placeholder: "Be honest, that’s the point"
                  }
                ]
              },
              { 
                id: "Pools", 
                icon: "../icons/games/Pools.png", 
                title: "Game Two", 
                text: "Description of the second game." 
              },
              { 
                id: "Ladder-Scramble", 
                icon: "../icons/games/Ladder-Scramble.png", 
                title: "Game Three", 
                text: "Description of the third game." 
              },
              { 
                id: "Balance-Me-Out", 
                icon: "../icons/games/Balance-Me-Out.png", 
                title: "Game Four", 
                text: "Description of the fourth game." 
              },
              { 
                id: "Rotating-Partners", 
                icon: "../icons/games/Rotating-Partners.png", 
                title: "Game Five", 
                text: "Description of the fifth game." 
              }
            ]
          }
    ]
  },
  {
    title: "The group",
    questions: [
          {
            id: "year",
            type: "rating",
            required: true,
            prompt: "Overall, how was our 2026?",
            max: 5,
            lowLabel: "Poor",
            highLabel: "Great",
            followUps: [
              {
                id: "year_issues",
                when: v => v <= 2,
                type: "text",
                prompt: "What should we have done differently?",
                placeholder: "Don’t hold back"
              }
            ]
          }
    ]
  },
  {
    title: "Looking ahead",
    questions: [
          {
            id: "next",
            type: "text",
            prompt: "What should we change or try in 2027?",
            placeholder: "Optional"
          }
    ]
  }
];

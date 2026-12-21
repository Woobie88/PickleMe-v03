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
export const SURVEY_ID = "year-in-review-2026";

// 2. Edit the pages and their questions. Each page has a title and a list of questions.
//    type: "rating" | "choice" | "multi" | "text" | "matrix"
//    followUps: shown in a popup when `when(answer)` returns true.
//    Follow-ups can have their own followUps.
//    Every `id` must be unique across the whole survey and contain NO SPACES.
// Pages show one at a time with Back / Next buttons;
// the Next button becomes Submit on the last page.
export const pages = [
  {
    title: "DUPR recording",
    intro: "Outside of moving to 3 courts, probably our biggest change was we started recording each week’s results in DUPR.",
    questions: [
      {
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
    title: "The games we played",
    intro: "Throughout the year we played the following games.",
    questions: [
      {
        // A block of rows. Each row = icon + small header + paragraph, answered in the Yes / No columns.
        // The answer is saved as an object: { "Keep-It-Fair": "Yes", "Pools": "No", ... }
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
            title: "Rotations",
            text: "Focus was on rotating partners and opponents.",
            // Optional popups for this row only. Shown when the answer matches.
            followUps: [
              {
                id: "keep-it-fair-yes",
                when: v => v === "Yes",
                type: "choice",
                prompt: "Rotations: should DUPR be incorporated to ensure partnerships and match ups are balanced?",
                options: ["Yes, balance matches", "No, just rotate"]
              },
              {
                id: "keep-it-fair-no",
                when: v => v === "No",
                type: "choice",
                prompt: "Rotations: would you play it if the matches were balanced by DUPR?",
                options: ["Yes, I’d play it then", "No, still not for me"]
              }
            ]
          },
          {
            id: "ladder-scramble",
            icon: "../icons/games/Ladder-Scramble.png",
            title: "Ladder-Scramble",
            text: "Players were divided into 3 groups based on DUPR. After 5 rounds, 2 were promoted and 2 relegated."
          },
          {
            id: "pools",
            icon: "../icons/games/Pools.png",
            title: "Pools",
            text: "Players were allocated to a group based on a draft. After 5 rounds, the top 5 were allocated to court 1, etc."
          },
          {
            id: "balance-me-out",
            icon: "../icons/games/Balance-Me-Out.png",
            title: "Gender Based",
            text: "Works when we have a ratio by gender of 3:2. In each 5 round block, 3 matches would be male / male and female / female, while 2 rounds would be mixed."
          },
          {
            id: "teams",
            icon: "../icons/games/Teams.png",
            title: "Teams",
            text: "Players are drafted into a team, whereby you partner ONLY players in your team against other teams, i.e. Team A players vs Team B & Team C."
          }
        ]
      }
    ]
  },
  {
    title: "Doubles Pro",
    intro: "Probably the game that elicited the most feedback through the year was Doubles Pro, where you were allocated a single partner",
    questions: [
      {
        id: "doubles-pro",
        type: "choice",
        required: true,
        prompt: "Should we keep it in the rotation?",
        options: ["Yes", "No"],
        followUps: [
          {
            id: "doubles-pro-no",
            when: v => v === "No",
            type: "multi",
            prompt: "Would your answer change if (select multiple)",
            options: ["A Partner redraw occured after 5 rounds", "Matches were not recorded for DUPR", "Never, I hate it"]
          },
          {
            id: "doubles-pro-yes",
            when: v => v === "Yes",
            type: "choice",
            prompt: "Should there be a partner redraw after 5 rounds?",
            options: ["Yes", "No"],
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